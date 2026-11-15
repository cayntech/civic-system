const mongoose = require('mongoose');
const { createHash } = require('crypto');
const { existsSync, writeFileSync } = require('fs');
const path = require('path');
const envPath = path.join(__dirname, '..', '.env');
if (existsSync(envPath)) process.loadEnvFile(envPath);

const SMS_SEED = 'dashboard-sms-sample-v1';
const FEEDBACK_SEED = 'dashboard-feedback-v1';
const OFFSET = 3 * 60 * 60 * 1000;
const countsFor = total => [0, 1, 2].map(index => Math.floor(total / 3) + (index < total % 3 ? 1 : 0));
const fraction = key => createHash('sha256').update(key).digest().readUInt32BE(0) / 0x100000000;
function windowFor(month, now) {
  const start = Date.UTC(2026, 8 + month, 1) - OFFSET;
  const end = Math.min(Date.UTC(2026, 9 + month, 1) - OFFSET, now.getTime());
  if (end - start < 180000) throw new Error('September through November 2026 must be in the past or current month.');
  return { start, end };
}

function buildDatePlan(logs, feedback, now) {
  const windows = [0, 1, 2].map(month => windowFor(month, now));
  const quotas = countsFor(logs.length);
  const byId = new Map(logs.map(log => [String(log._id), log]));
  const assigned = new Map();
  const feedbackMonths = new Map();
  feedback.forEach((row, index) => {
    const key = String(row.sourceDeliveryLog);
    const month = index % 3;
    const source = byId.get(key);
    if (!source || source.deliveryStatus !== 'delivered') throw new Error('Feedback must reference a seeded delivered SMS.');
    if (String(source.recipient) !== String(row.recipient) || String(source.smsMessage) !== String(row.smsMessage)) {
      throw new Error('Feedback and delivery references do not match.');
    }
    if (assigned.has(key) && assigned.get(key) !== month) throw new Error('Conflicting feedback dates for one SMS.');
    if (!assigned.has(key)) { assigned.set(key, month); quotas[month]--; }
    feedbackMonths.set(String(row._id), month);
  });
  if (quotas.some(count => count < 0)) throw new Error('Too many linked feedback records for an even spread.');
  let month = 0;
  for (const log of logs) {
    if (assigned.has(String(log._id))) continue;
    while (!quotas[month]) month++;
    assigned.set(String(log._id), month);
    quotas[month]--;
  }
  const smsDates = new Map();
  const sms = logs.map(log => {
    const { start, end } = windows[assigned.get(String(log._id))];
    const sentAt = new Date(start + Math.floor((end - start - 120000) * fraction(`sms:${log._id}`)));
    const dates = { sentAt, createdAt: sentAt, updatedAt: now };
    if (log.deliveryStatus === 'delivered') dates.deliveredAt = new Date(sentAt.getTime() + 5000);
    smsDates.set(String(log._id), dates);
    return { _id: log._id, dates };
  });
  const responses = feedback.map(row => {
    const { end } = windows[feedbackMonths.get(String(row._id))];
    const earliest = smsDates.get(String(row.sourceDeliveryLog)).deliveredAt.getTime() + 60000;
    const receivedAt = new Date(earliest + Math.floor((end - earliest) * fraction(`feedback:${row._id}`)));
    return { _id: row._id, dates: { receivedAt, createdAt: receivedAt, updatedAt: now } };
  });
  return { sms, feedback: responses };
}

async function updateDates() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/SOMRevision', { serverSelectionTimeoutMS: 10000 });
  try {
    const db = mongoose.connection.db;
    const smsCollection = db.collection('sms_delivery_logs');
    const feedbackCollection = db.collection('feedback_responses');
    const logs = await smsCollection.find({ seedSource: SMS_SEED }).sort({ _id: 1 }).toArray();
    const feedback = await feedbackCollection.find({ seedSource: FEEDBACK_SEED }).sort({ _id: 1 }).toArray();
    if (logs.length !== 31000 || feedback.length !== 1000) throw new Error('Expected 31,000 seeded SMS logs and 1,000 seeded feedback records. No records changed.');
    const now = new Date();
    const plan = buildDatePlan(logs, feedback, now);
    const backupPath = path.join(__dirname, `dashboard-dates-${now.getTime()}.seed`);
    const dateSnapshot = rows => rows.map(({ _id, sentAt, deliveredAt, receivedAt, createdAt, updatedAt }) =>
      ({ _id, sentAt, deliveredAt, receivedAt, createdAt, updatedAt }));
    writeFileSync(backupPath, mongoose.mongo.BSON.EJSON.stringify({
      sms: dateSnapshot(logs), feedback: dateSnapshot(feedback),
    }), { flag: 'wx' });
    console.log(`Date backup: ${backupPath}`);
    for (const [name, collection, rows, seed] of [
      ['SMS', smsCollection, plan.sms, SMS_SEED], ['Feedback', feedbackCollection, plan.feedback, FEEDBACK_SEED],
    ]) {
      for (let offset = 0; offset < rows.length; offset += 1000) {
        await collection.bulkWrite(rows.slice(offset, offset + 1000).map(({ _id, dates }) => ({
          updateOne: { filter: { _id, seedSource: seed }, update: { $set: dates } },
        })), { ordered: false });
        console.log(`${name}: ${Math.min(offset + 1000, rows.length)}/${rows.length} dates updated`);
      }
    }
    for (const [name, collection, seed, field] of [
      ['SMS', smsCollection, SMS_SEED, 'sentAt'], ['Feedback', feedbackCollection, FEEDBACK_SEED, 'receivedAt'],
    ]) {
      const distribution = await collection.aggregate([
        { $match: { seedSource: seed } },
        { $group: { _id: { $dateToString: { format: '%Y-%m', date: `$${field}`, timezone: 'Africa/Mogadishu' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]).toArray();
      console.log(`${name} monthly totals:`, distribution);
    }
  } finally { await mongoose.disconnect(); }
}
if (require.main === module) updateDates().catch(error => { console.error('Date update failed:', error.message); process.exitCode = 1; });
module.exports = { buildDatePlan, updateDates };
