const mongoose = require('mongoose');
const { createHash } = require('crypto');
const path = require('path');
const { existsSync, writeFileSync } = require('fs');
const envPath = path.join(__dirname, '..', '.env');
if (existsSync(envPath)) process.loadEnvFile(envPath);

const BATCH_SIZE = 7750;
const CHUNK_SIZE = 500;
// Retain this private marker and ID namespace to replace the earlier seed logs.
const SEED = 'dashboard-sms-sample-v1';
const generated = { seedSource: SEED };
const original = { seedSource: { $ne: SEED } };
const id = (kind, number) => new mongoose.Types.ObjectId(
  createHash('sha256').update(`${SEED}:${kind}:${number}`).digest('hex').slice(0, 24),
);

async function loadSources(db) {
  const campaigns = await db.collection('campaigns').find(original).sort({ _id: 1 }).toArray();
  const campaignIds = new Set(campaigns.map(row => String(row._id)));
  const messages = await db.collection('sms_messages').find(original).sort({ _id: 1 }).toArray();
  const recipients = await db.collection('recipients').find(original).sort({ _id: 1 }).toArray();
  const groups = await db.collection('recipient_groups').find(original).toArray();
  const targets = await db.collection('message_targets').find(original).toArray();
  const groupMap = new Map(groups.map(group => [String(group._id), group]));
  const sources = [];
  for (const message of messages) {
    if (!campaignIds.has(String(message.campaign))) continue;
    const messageTargets = targets.filter(target => String(target.smsMessage) === String(message._id));
    const eligible = new Map();
    for (const target of messageTargets) {
      const selected = new Set((target.recipients || []).map(String));
      for (const groupId of target.groups || []) {
        for (const recipientId of groupMap.get(String(groupId))?.recipients || []) selected.add(String(recipientId));
      }
      for (const recipient of recipients) {
        if (!recipient.phoneNumber) continue;
        if (target.onlyOptedIn !== false && !recipient.optInStatus) continue;
        if (target.onlyActive !== false && !recipient.isActive) continue;
        if (target.targetAll || selected.has(String(recipient._id)) || (target.locations || []).includes(recipient.location)) {
          eligible.set(String(recipient._id), recipient);
        }
      }
    }
    if (eligible.size) sources.push({ message, recipients: [...eligible.values()] });
  }
  if (!sources.length) throw new Error('No original messages have eligible existing recipients. No records changed.');
  return sources;
}

async function backupGeneratedRecords(db) {
  const backupPath = path.join(__dirname, 'legacy-dashboard-backup.seed');
  if (existsSync(backupPath)) return;
  const backup = {};
  for (const name of ['campaigns', 'sms_messages', 'recipients', 'recipient_groups', 'sms_delivery_logs']) {
    backup[name] = await db.collection(name).find(generated).toArray();
  }
  if (!Object.values(backup).some(rows => rows.length)) return;
  writeFileSync(backupPath, mongoose.mongo.BSON.EJSON.stringify(backup), { flag: 'wx' });
  console.log(`Backup saved: ${backupPath}`);
}

async function cleanupGeneratedRecords(db) {
  const messages = await db.collection('sms_messages').find(generated, { projection: { _id: 1 } }).toArray();
  const recipients = await db.collection('recipients').find(generated, { projection: { _id: 1 } }).toArray();
  const messageIds = messages.map(row => row._id);
  const recipientIds = recipients.map(row => row._id);
  // Wait until every old log has been migrated, including logs outside this batch.
  const remaining = await db.collection('sms_delivery_logs').countDocuments({ $or: [
    { smsMessage: { $in: messageIds } }, { recipient: { $in: recipientIds } },
  ] });
  if (remaining) {
    console.log(`${remaining} delivery logs still reference generated content. Run the remaining batches to finish cleanup.`);
    return;
  }
  for (const name of ['sms_messages', 'recipients', 'recipient_groups', 'campaigns']) {
    const result = await db.collection(name).deleteMany(generated);
    console.log(`Removed ${result.deletedCount} generated records from ${name}.`);
  }
}

async function seedBatch(batch) {
  if (!Number.isInteger(batch) || batch < 1 || batch > 4) throw new Error('Batch must be 1 through 4');
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/SOMRevision';
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    const db = mongoose.connection.db;
    const sources = await loadSources(db);
    const now = new Date();
    // Validate all source dates before making any changes.
    for (const source of sources) {
      for (const record of [source.message, ...source.recipients]) {
        if (record.createdAt && (!Number.isFinite(new Date(record.createdAt).getTime()) || new Date(record.createdAt) > now)) {
          throw new Error('Original content has an invalid or future creation date. No records changed.');
        }
      }
    }
    await backupGeneratedRecords(db);
    const start = (batch - 1) * BATCH_SIZE;
    for (let offset = 0; offset < BATCH_SIZE; offset += CHUNK_SIZE) {
      const logs = [];
      const limit = Math.min(BATCH_SIZE, offset + CHUNK_SIZE);
      for (let j = offset; j < limit; j++) {
        const n = start + j;
        const source = sources[n % sources.length];
        const recipient = source.recipients[Math.floor(n / sources.length) % source.recipients.length];
        const earliest = Math.max(
          new Date(source.message.createdAt || now).getTime(),
          new Date(recipient.createdAt || now).getTime(),
        );
        const fraction = createHash('sha256').update(`date:${n}`).digest().readUInt32BE(0) / 0x100000000;
        const sentAt = new Date(earliest + Math.floor((now.getTime() - earliest) * fraction));
        const delivered = n % 100 !== 0;
        const doc = {
          smsMessage: source.message._id, recipient: recipient._id, phoneNumber: recipient.phoneNumber,
          deliveryStatus: delivered ? 'delivered' : 'sent', sentAt, createdAt: sentAt, updatedAt: now,
          seedSource: SEED, recordedOnly: true,
        };
        if (delivered) doc.deliveredAt = new Date(Math.min(now.getTime(), sentAt.getTime() + 5000));
        logs.push({ updateOne: {
          filter: { _id: id('log', n), seedSource: SEED },
          update: { $set: doc, $unset: { errorMessage: '', failureReason: '', ...(!delivered ? { deliveredAt: '' } : {}) } },
          upsert: true,
        } });
      }
      // Direct database writes only: no application services, triggers, or SMS gateway calls.
      await db.collection('sms_delivery_logs').bulkWrite(logs, { ordered: false });
      console.log(`Batch ${batch}: ${limit}/${BATCH_SIZE} recorded`);
    }
    await cleanupGeneratedRecords(db);
    const counts = await db.collection('sms_delivery_logs').aggregate([
      { $match: generated }, { $group: { _id: '$deliveryStatus', count: { $sum: 1 } } },
    ]).toArray();
    console.log('Recorded delivery logs:', counts);
  } finally {
    await mongoose.disconnect();
  }
}
module.exports = { seedBatch, loadSources };
