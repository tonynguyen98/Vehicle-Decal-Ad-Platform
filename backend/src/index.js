const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { initDb } = require('./db');

const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const app = express();

app.use(cors({
  origin: 'http://localhost:3000',
  allowedHeaders: ['Content-Type', 'x-user-id'],
  methods: ['GET', 'POST', 'DELETE', 'PUT', 'PATCH', 'OPTIONS'],
}));
app.use(express.json());

app.use('/api/campaigns', require('./routes/campaigns'));
app.use('/api/admin', require('./routes/admin'));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use((req, res) => res.status(404).json({ error: `Not found: ${req.method} ${req.path}` }));
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Internal server error' }); });

const PORT = process.env.PORT || 4000;

initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🚀 Ad Platform API → http://localhost:${PORT}`);
    console.log('\nTest headers:');
    console.log('  x-user-id: adv-1    → Nike Ads (advertiser)');
    console.log('  x-user-id: adv-2    → Coca-Cola (advertiser)');
    console.log('  x-user-id: drv-1    → Alex Rivera (driver)');
    console.log('  x-user-id: drv-2    → Jordan Kim (driver)');
    console.log('  x-user-id: admin-1  → Platform Admin (admin)\n');
  });
}).catch(err => { console.error('Failed to init DB', err); process.exit(1); });
