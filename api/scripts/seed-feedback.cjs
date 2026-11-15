const mongoose = require('mongoose');
const { createHash } = require('crypto');
const { existsSync } = require('fs');
const path = require('path');
const envPath = path.join(__dirname, '..', '.env');
if (existsSync(envPath)) process.loadEnvFile(envPath);

const SEED = 'dashboard-feedback-v1';
const COUNT = 1000;
const topics = [
  { pattern: /Yaa Isdiiwaangelin/i, responses: [
    'INFO',
    'Fadlan ii soo dir faahfaahinta shuruudaha diiwaangelinta codbixiyaha.',
    'Xaggee ayaan ka hubin karaa inaan buuxinayo shuruudaha diiwaangelinta?',
    'Mahadsanidiin. Waxaan rabaa inaan fahmo shuruudaha diiwaangelinta.',
  ] },
  { pattern: /Sidee Isku Diiwaangelin/i, responses: [
    'Sideen ku ogaan karaa xarunta diiwaangelinta ee iigu dhow?',
    'Aqoonsi noocee ah ayaa loo baahan yahay marka la is diiwaangelinayo?',
    'Mahadsanidiin, tilmaamaha diiwaangelintu way ii caddaadeen.',
    'Xaggee ayaan ka heli karaa tilmaamaha rasmiga ah ee diiwaangelinta?',
  ] },
  { pattern: /Jadwalka Doorashada/i, responses: [
    'Halkee ayaan ka heli karaa jadwalka rasmiga ah ee doorashada?',
    'Fadlan ii soo sheeg halka laga hubiyo taariikhda diiwaangelinta.',
    'Mahadsanidiin. Waxaan la socon doonaa ogeysiisyada rasmiga ah.',
    'Sideen ku ogaan karaa haddii jadwalka doorashadu is beddelo?',
  ] },
  { pattern: /Doorka Haweenka/i, responses: [
    'Fadlan ii soo dir macluumaad dheeraad ah oo ku saabsan ka qaybgalka haweenka.',
    'Xaggee ayay haweenku ka heli karaan xogta diiwaangelinta?',
    'Mahadsanidiin. Farriinta ku saabsan doorka haweenku way caddahay.',
    'Ma jiraan kulamo wacyigelin ah oo sharxaya xuquuqda haweenka ee codbixinta?',
  ] },
  { pattern: /Doorka Dhalinyarada/i, responses: [
    'Xaggee ayay dhalinyaradu ka heli karaan macluumaadka diiwaangelinta?',
    'Sidee qof markii ugu horreysay codeynaya ku baran karaa habraaca?',
    'Mahadsanidiin. Waxaan jeclaan lahaa faahfaahin ku saabsan doorka dhalinyarada.',
    'Ma heli karaa hagaha codbixiyaha cusub?',
    'Fadlan sharax tallaabooyinka qofka markii ugu horreysay is diiwaangelinaya.',
    'Halkee laga helaa xogta rasmiga ah ee wacyigelinta dhalinyarada?',
  ] },
  { pattern: /Loo Dhan Yahay/i, responses: [
    'Sidee dadka naafada ah loogu fududeeyaa helitaanka xogta codbixinta?',
    'Mahadsanidiin. Waxaan rabaa faahfaahin ku saabsan doorasho loo dhan yahay.',
    'Ma jiraa macluumaad loo diyaariyey dadka u baahan caawinta akhriska?',
    'Xaggee laga helaa xogta adeegyada taageerada codbixiyeyaasha?',
  ] },
];
const general = [
  'Mahadsanidiin. Waxaan helay farriinta wacyigelinta doorashada.',
  'Fadlan ii sharax xuquuqda iyo waajibaadka codbixiyaha.',
  'Halkee ayaan ka heli karaa macluumaad rasmi ah oo ku saabsan doorashada?',
  'Sideen ku ogaan karaa goobta codbixinta ee aan ka diiwaangashanahay?',
  'Waxaan rabaa faahfaahin ku saabsan sida habraaca codbixintu u shaqeeyo.',
  'Mahadsanidiin, xogtu way ii caddahay.',
];
const flagged = [
  'Haddii magacayga aan laga helin liiska codbixiyeyaasha, xaggee ayaan la xiriiraa?',
  'Sidee loo saxaa khalad ku jira xogta diiwaangelinta codbixiyaha?',
  'Haddii qof loo diido adeegga diiwaangelinta, sidee ayuu cabasho u gudbin karaa?',
  'Haddii xarunta diiwaangelintu aysan lahayn marin ay dadka naafada ahi isticmaalaan, yaa lala xiriiraa?',
  'Sideen u hubiyaa farriin doorasho oo aan ka shakisanahay saxnimadeeda?',
];
const high = [
  'Haddii codbixiye loo hanjabo, xaggee ayuu si ammaan ah uga soo sheegi karaa?',
  'Haddii qof lagu qasbo inuu codkiisa cid gaar ah siiyo, sidee ayuu gargaar u raadsan karaa?',
  'Sidee loo gudbiyaa warbixin degdeg ah haddii rabshad ka dhacdo goobta codbixinta?',
  'Haddii la arko cabsi gelin ka socota goobta diiwaangelinta, yaa lala xiriiraa?',
];

function buildFeedback(source, index, now) {
  const riskLevel = index % 100 < 2 ? 'high' : index % 100 < 10 ? 'flagged' : 'normal';
  const responses = riskLevel === 'high' ? high : riskLevel === 'flagged' ? flagged
    : (topics.find(topic => topic.pattern.test(source.message.content))?.responses || general);
  const responseText = responses[Math.floor(index / 11) % responses.length];
  const deliveredAt = new Date(source.deliveredAt || source.sentAt);
  if (!Number.isFinite(deliveredAt.getTime()) || deliveredAt > now) throw new Error('Invalid delivery date.');
  const earliest = Math.min(now.getTime(), deliveredAt.getTime() + 60000);
  const fraction = createHash('sha256').update(`feedback-date:${index}`).digest().readUInt32BE(0) / 0x100000000;
  const receivedAt = new Date(earliest + Math.floor((now.getTime() - earliest) * fraction));
  return {
    _id: new mongoose.Types.ObjectId(createHash('sha256').update(`${SEED}:${index}`).digest('hex').slice(0, 24)),
    recipient: source.person._id, phoneNumber: source.person.phoneNumber,
    campaign: new mongoose.Types.ObjectId(source.message.campaign), smsMessage: source.message._id,
    responseText, responseType: responseText === 'INFO' ? 'keyword' : 'text', riskLevel,
    receivedAt, createdAt: receivedAt, updatedAt: receivedAt,
    seedSource: SEED, synthetic: true, recordedOnly: true, sourceDeliveryLog: source._id,
  };
}

async function seedFeedback() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/SOMRevision', { serverSelectionTimeoutMS: 10000 });
  try {
    const db = mongoose.connection.db;
    const base = [
      { $match: { seedSource: 'dashboard-sms-sample-v1', deliveryStatus: 'delivered' } },
      { $sort: { _id: 1 } },
      { $lookup: { from: 'sms_messages', localField: 'smsMessage', foreignField: '_id', as: 'message' } },
      { $unwind: '$message' },
      { $lookup: { from: 'recipients', localField: 'recipient', foreignField: '_id', as: 'person' } },
      { $unwind: '$person' },
      { $match: { 'person.phoneNumber': { $type: 'string', $ne: '' } } },
      // Some original messages store campaign IDs as strings; normalize for the join only.
      { $set: { campaignObjectId: { $convert: { input: '$message.campaign', to: 'objectId', onError: null, onNull: null } } } },
      { $lookup: { from: 'campaigns', localField: 'campaignObjectId', foreignField: '_id', as: 'campaignRecord' } },
      { $unwind: '$campaignRecord' },
      { $project: { _id: 1, recipient: 1, deliveredAt: 1, sentAt: 1,
        'message._id': 1, 'message.campaign': 1, 'message.content': 1,
        'person._id': 1, 'person.phoneNumber': 1 } },
    ];
    const sources = await db.collection('sms_delivery_logs').aggregate([
      ...base, { $group: { _id: '$recipient', source: { $first: '$$ROOT' } } },
      { $sort: { _id: 1 } }, { $limit: COUNT }, { $replaceRoot: { newRoot: '$source' } },
    ]).toArray();
    if (sources.length < COUNT) {
      const more = await db.collection('sms_delivery_logs').aggregate([
        { $match: { _id: { $nin: sources.map(row => row._id) } } }, ...base,
        { $limit: COUNT - sources.length },
      ]).toArray();
      sources.push(...more);
    }
    if (sources.length !== COUNT) throw new Error('Need 1,000 delivered logs linked to existing recipients and messages. No records changed.');
    const now = new Date();
    const docs = sources.map((source, index) => buildFeedback(source, index, now));
    const collection = db.collection('feedback_responses');
    for (let offset = 0; offset < docs.length; offset += 250) {
      await collection.bulkWrite(docs.slice(offset, offset + 250).map(({ _id, ...doc }) => ({ updateOne: {
        filter: { _id, seedSource: SEED }, update: { $setOnInsert: doc }, upsert: true,
      } })), { ordered: false });
      console.log(`${Math.min(offset + 250, COUNT)}/${COUNT} feedback records processed`);
    }
    console.log('Recorded feedback:', await collection.aggregate([
      { $match: { seedSource: SEED } }, { $group: { _id: '$riskLevel', count: { $sum: 1 } } },
    ]).toArray());
    console.log('Total feedback:', await collection.countDocuments());
  } finally {
    await mongoose.disconnect();
  }
}
if (require.main === module) seedFeedback().catch(error => { console.error('Feedback seed failed:', error.message); process.exitCode = 1; });
module.exports = { seedFeedback, buildFeedback };
