const { seedBatch } = require('./seed-dashboard-common.cjs');
seedBatch(3).catch((error) => { console.error('Seed failed:', error.message); process.exitCode = 1; });
