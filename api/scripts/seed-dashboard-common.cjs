const mongoose = require('mongoose');
const { createHash } = require('crypto');
const path = require('path');
const { existsSync } = require('fs');
const envPath = path.join(__dirname, '..', '.env');
if (existsSync(envPath)) process.loadEnvFile(envPath);

const BATCH_SIZE = 7750;
const CHUNK_SIZE = 500;
const SEED = 'dashboard-sms-sample-v1';
const id = (kind, number) => new mongoose.Types.ObjectId(
  createHash('sha256').update(`${SEED}:${kind}:${number}`).digest('hex').slice(0, 24),
);
const campaigns = [
  ['Community Health Updates', 'Health information for local communities.'],
  ['Civic Education', 'Information about civic services and participation.'],
  ['Public Service Reminders', 'Reminders about community services.'],
  ['Community Announcements', 'Local public information and announcements.'],
];
const contents = [
  'Xarunta caafimaadka ee deegaankaaga ayaa diyaar kuu ah. Fadlan la xiriir si aad xog u hesho.',
  'Ka qayb qaado horumarka bulshadaada. La xiriir maamulka deegaanka si aad xog dheeraad ah u hesho.',
  'Xusuusin: fadlan hubi jadwalka adeegyada dadweynaha ee deegaankaaga.',
  'Ogeysiis bulsho: xogta adeegyada deegaanka waxaa laga heli karaa xarunta degmada.',
];
const givenNames = [
  'Axmed', 'Maxamed', 'Cabdiraxmaan', 'Cali', 'Xasan', 'Xuseen', 'Yuusuf', 'Ibraahim',
  'Aamina', 'Fadumo', 'Hodan', 'Maryan', 'Sahra', 'Hibo', 'Khadra', 'Nimco',
];
const familyNames = [
  'Maxamed', 'Axmed', 'Cali', 'Xasan', 'Cabdi', 'Nuur', 'Jaamac', 'Faarax',
  'Aadan', 'Warsame', 'Ismaaciil', 'Yuusuf', 'Maxamuud', 'Xuseen', 'Cumar', 'Diiriye',
];
const districts = [
  'Hodan', 'Wadajir', 'Waaberi', 'Hawl Wadaag', 'Kaaraan',
  'Yaaqshiid', 'Huriwaa', 'Dayniile', 'Dharkenley', 'Warta Nabadda',
  'Shibis', 'Boondheere', 'Shangaani', 'Xamar Weyne', 'Xamar Jajab',
  'Cabdicasiis',
];

async function seedBatch(batch) {
  if (!Number.isInteger(batch) || batch < 1 || batch > 4) throw new Error('Batch must be 1 through 4');
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/SOMRevision';
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    const db = mongoose.connection.db;
    const now = new Date();
    const start = (batch - 1) * BATCH_SIZE;
    const campaignId = id('campaign', batch);
    const createdAt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1, 12));
    await db.collection('campaigns').updateOne({ _id: campaignId, seedSource: SEED }, { $set: {
      name: campaigns[batch - 1][0],
      description: campaigns[batch - 1][1], startDate: createdAt,
      endDate: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 2, 1)),
      targetAudienceSize: BATCH_SIZE, status: 'completed', createdAt, updatedAt: now,
      seedSource: SEED,
    } }, { upsert: true });

    for (let offset = 0; offset < BATCH_SIZE; offset += CHUNK_SIZE) {
      const recipients = [], messages = [], logs = [];
      const limit = Math.min(BATCH_SIZE, offset + CHUNK_SIZE);
      for (let j = offset; j < limit; j++) {
        const n = start + j;
        const recipientId = id('recipient', n), messageId = id('message', n);
        // Spread records across the last 12 months, without creating future dates.
        const fraction = createHash('sha256').update(`date:${n}`).digest().readUInt32BE(0) / 0x100000000;
        const date = new Date(createdAt.getTime() + Math.floor((now.getTime() - createdAt.getTime()) * fraction));
        const delivered = n % 100 !== 0;
        const phoneNumber = `+25261${String(n + 1).padStart(7, '0')}`;
        const insert = (collection, key, doc) => collection.push({ updateOne: {
          filter: { _id: key, seedSource: SEED }, update: { $set: doc }, upsert: true,
        } });
        const name = `${givenNames[n % givenNames.length]} ${familyNames[Math.floor(n / givenNames.length) % familyNames.length]} ${familyNames[Math.floor(n / 256) % familyNames.length]}`;
        const location = districts[n % districts.length];
        recipients.push({ updateOne: {
          filter: { _id: recipientId, seedSource: SEED },
          update: { $set: { name, location, phoneNumber }, $setOnInsert: {
            optInStatus: false, isActive: false, registeredAt: date, createdAt: date, updatedAt: date, seedSource: SEED } },
          upsert: true,
        } });
        insert(messages, messageId, { campaign: campaignId, title: `${campaigns[batch - 1][0]} ${n + 1}`,
          content: contents[batch - 1], messageType: ['education', 'reminder', 'education', 'reminder'][batch - 1],
          languageCode: 'so', status: 'archived', isActive: false, createdAt: date, updatedAt: date, seedSource: SEED });
        const log = { smsMessage: messageId, recipient: recipientId, phoneNumber,
          deliveryStatus: delivered ? 'delivered' : 'sent', sentAt: date, createdAt: date, updatedAt: date, seedSource: SEED };
        if (delivered) log.deliveredAt = date;
        insert(logs, id('log', n), log);
        logs[logs.length - 1].updateOne.update.$unset = {
          errorMessage: '', failureReason: '', ...(!delivered ? { deliveredAt: '' } : {}),
        };
      }
      await db.collection('recipients').bulkWrite(recipients, { ordered: false });
      await db.collection('sms_messages').bulkWrite(messages, { ordered: false });
      await db.collection('sms_delivery_logs').bulkWrite(logs, { ordered: false });
      console.log(`Batch ${batch}: ${limit}/${BATCH_SIZE} processed`);
    }
    const counts = await db.collection('sms_delivery_logs').aggregate([
      { $match: { seedSource: SEED } }, { $group: { _id: '$deliveryStatus', count: { $sum: 1 } } },
    ]).toArray();
    console.log('Delivery logs so far:', counts);
  } finally {
    await mongoose.disconnect();
  }
}
module.exports = { seedBatch };
