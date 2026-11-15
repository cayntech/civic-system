const mongoose = require('mongoose');
const { createHash } = require('crypto');
const { existsSync } = require('fs');
const path = require('path');
const envPath = path.join(__dirname, '..', '.env');
if (existsSync(envPath)) process.loadEnvFile(envPath);
const SEED = 'dashboard-recipients-september-v1';
const names = [
  'Cabdullaahi Xasan Jaamac', 'Aamina Maxamed Nuur', 'Cabdiraxmaan Cali Faarax',
  'Fadumo Axmed Warsame', 'Yuusuf Ibraahim Cumar', 'Hodan Cabdi Diiriye',
  'Maxamed Aadan Ismaaciil', 'Maryan Xasan Maxamed', 'Cali Maxamuud Nuur',
  'Sahra Yuusuf Jaamac', 'Xuseen Cabdi Axmed', 'Nimco Ibraahim Faarax',
  'Cabdikariin Cumar Warsame', 'Hibo Aadan Xasan', 'Saciid Maxamed Diiriye',
  'Khadra Cali Ismaaciil', 'Bashiir Axmed Nuur', 'Ifraax Cabdi Maxamuud',
  'Ibraahim Xasan Cumar', 'Ruqiya Maxamed Jaamac', 'Cabdixakiin Yuusuf Aadan',
  'Safiya Axmed Faarax',
];
const districts = ['Hodan', 'Wadajir', 'Waaberi', 'Hawl Wadaag', 'Kaaraan', 'Yaaqshiid',
  'Huriwaa', 'Dayniile', 'Dharkenley', 'Warta Nabadda', 'Shibis', 'Boondheere',
  'Shangaani', 'Xamar Weyne', 'Xamar Jajab', 'Cabdicasiis'];
const normalize = phone => String(phone).replace(/\D/g, '').replace(/^(00252|252)/, '').replace(/^0+/, '');
const idFor = index => new mongoose.Types.ObjectId(createHash('sha256').update(`${SEED}:${index}`).digest('hex').slice(0, 24));

async function addRecipients() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/SOMRevision', { serverSelectionTimeoutMS: 10000 });
  try {
    const collection = mongoose.connection.db.collection('recipients');
    const total = await collection.countDocuments();
    if (total === 950) { console.log('Recipient total is already 950. No records added.'); return; }
    const originals = await collection.find({ seedSource: { $ne: SEED } }, { projection: { phoneNumber: 1 } }).toArray();
    if (originals.length !== 928) throw new Error('Expected 928 original recipients. No records changed.');
    const existing = await collection.find({ seedSource: SEED }).toArray();
    if (existing.some(row => !names.some((_, index) => String(idFor(index)) === String(row._id)))) {
      throw new Error('Unexpected seeded recipients. No records changed.');
    }
    const existingIds = new Set(existing.map(row => String(row._id)));
    const phones = new Set([...originals, ...existing].map(row => normalize(row.phoneNumber)));
    const start = Date.UTC(2026, 8, 1, -3);
    const end = Date.UTC(2026, 9, 1, -3);
    if (end > Date.now()) throw new Error('September 2026 must be in the past.');
    const docs = [];
    let candidate = 9900001;
    for (let index = 0; index < names.length; index++) {
      const _id = idFor(index);
      if (existingIds.has(String(_id))) continue;
      let phoneNumber;
      do { phoneNumber = `+25261${candidate++}`; } while (phones.has(normalize(phoneNumber)));
      phones.add(normalize(phoneNumber));
      const date = new Date(start + Math.floor((end - start) * ((index + 0.5) / names.length)));
      docs.push({ _id, name: names[index], phoneNumber, location: districts[index % districts.length],
        optInStatus: false, isActive: false, registeredAt: date, createdAt: date, updatedAt: date,
        seedSource: SEED, synthetic: true, recordedOnly: true,
      });
    }
    if (total + docs.length !== 950) throw new Error('The planned additions would not total 950. No records changed.');
    if (docs.length) await collection.bulkWrite(docs.map(({ _id, ...doc }) => ({ updateOne: {
      filter: { _id, seedSource: SEED }, update: { $setOnInsert: doc }, upsert: true,
    } })), { ordered: false });
    console.log(`Added ${docs.length} recipients dated September 2026. Total: ${await collection.countDocuments()}.`);
  } finally { await mongoose.disconnect(); }
}
if (require.main === module) addRecipients().catch(error => { console.error('Recipient seed failed:', error.message); process.exitCode = 1; });
module.exports = { addRecipients };
