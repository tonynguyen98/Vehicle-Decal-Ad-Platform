const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '../../data/platform.db');

let db = null;

function saveDb() {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

async function initDb() {
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS campaigns (
      id TEXT PRIMARY KEY,
      advertiser_id TEXT NOT NULL,
      name TEXT NOT NULL,
      budget REAL NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS enrollments (
      id TEXT PRIMARY KEY,
      driver_id TEXT NOT NULL,
      campaign_id TEXT NOT NULL,
      enrolled_at TEXT NOT NULL
    );
  `);

  // Seed users if empty
  const userCount = query('SELECT COUNT(*) as cnt FROM users');
  if (!userCount.length || userCount[0].cnt === 0) {
    const users = [
      ['adv-1', 'Nike Ads', 'advertiser'],
      ['adv-2', 'Coca-Cola', 'advertiser'],
      ['drv-1', 'Alex Rivera', 'driver'],
      ['drv-2', 'Jordan Kim', 'driver'],
      ['drv-3', 'Sam Patel', 'driver'],
      ['admin-1', 'Platform Admin', 'admin'],
    ];
    for (const [id, name, role] of users) {
      db.run('INSERT INTO users (id, name, role) VALUES (?, ?, ?)', [id, name, role]);
    }
    console.log('✓ Seeded test users');
  }

  // Seed campaigns if empty
  const campCount = query('SELECT COUNT(*) as cnt FROM campaigns');
  if (!campCount.length || campCount[0].cnt === 0) {
    const now = new Date().toISOString();
    const camps = [
      ['camp-1', 'adv-1', 'Nike Summer Run', 5000, '2026-05-01', '2026-07-31', 'active'],
      ['camp-2', 'adv-1', 'Nike City Sprint', 3000, '2026-05-15', '2026-06-30', 'active'],
      ['camp-3', 'adv-2', 'Coke Refresh Drive', 8000, '2026-05-01', '2026-08-31', 'active'],
      ['camp-4', 'adv-2', 'Coke Winter Warmup', 2000, '2025-12-01', '2026-01-31', 'completed'],
    ];
    for (const [id, adv, name, budget, start, end, status] of camps) {
      db.run(
        'INSERT INTO campaigns (id, advertiser_id, name, budget, start_date, end_date, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [id, adv, name, budget, start, end, status, now]
      );
    }
    console.log('✓ Seeded test campaigns');
  }

  // Migrations
  try { db.run('ALTER TABLE campaigns ADD COLUMN geofence_lat REAL'); } catch (_) {}
  try { db.run('ALTER TABLE campaigns ADD COLUMN geofence_lng REAL'); } catch (_) {}
  try { db.run('ALTER TABLE campaigns ADD COLUMN geofence_radius REAL DEFAULT 1000'); } catch (_) {}

  saveDb();
  console.log('✓ Database initialized');
}

function getDb() {
  if (!db) throw new Error('DB not initialized');
  return db;
}

function query(sql, params = []) {
  const results = db.exec(sql, params);
  if (!results.length) return [];
  const { columns, values } = results[0];
  return values.map(row => Object.fromEntries(columns.map((col, i) => [col, row[i]])));
}

function run(sql, params = []) {
  db.run(sql, params);
  saveDb();
}

function get(sql, params = []) {
  return query(sql, params)[0] || null;
}

module.exports = { initDb, getDb, query, run, get, saveDb };
