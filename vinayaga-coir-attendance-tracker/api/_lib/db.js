import mysql from 'mysql2/promise';
import crypto from 'node:crypto';

let pool = null;
let initialized = false;

export function isTiDBConfigured() {
  return Boolean(
    process.env.DATABASE_URL ||
      (process.env.TIDB_HOST && process.env.TIDB_USER && process.env.TIDB_PASSWORD)
  );
}

export function getPool() {
  if (!isTiDBConfigured()) {
    throw new Error('TiDB environment variables are not configured.');
  }
  if (!pool) {
    if (process.env.DATABASE_URL) {
      pool = mysql.createPool({
        uri: process.env.DATABASE_URL,
        ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
        waitForConnections: true,
        connectionLimit: 5,
      });
    } else {
      pool = mysql.createPool({
        host: process.env.TIDB_HOST,
        port: Number(process.env.TIDB_PORT) || 4000,
        user: process.env.TIDB_USER,
        password: process.env.TIDB_PASSWORD,
        database: process.env.TIDB_DATABASE || 'vinayaga_coir',
        ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
        waitForConnections: true,
        connectionLimit: 5,
      });
    }
  }
  return pool;
}

export async function ensureSchema() {
  const db = getPool();
  if (initialized) return db;

  await db.query(`
    CREATE TABLE IF NOT EXISTS workers (
      id VARCHAR(32) PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      role VARCHAR(100) DEFAULT '',
      shift VARCHAR(40) DEFAULT 'General',
      phone VARCHAR(30) DEFAULT '',
      daily_wage DECIMAL(10,2) DEFAULT 0,
      status VARCHAR(20) DEFAULT 'Active',
      joined_date VARCHAR(20) DEFAULT ''
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS attendance (
      date VARCHAR(20) NOT NULL,
      worker_id VARCHAR(32) NOT NULL,
      worker_name VARCHAR(120) NOT NULL,
      shift VARCHAR(40) DEFAULT 'General',
      status VARCHAR(30) NOT NULL,
      check_in VARCHAR(20) DEFAULT '',
      check_out VARCHAR(20) DEFAULT '',
      hours DECIMAL(6,2) DEFAULT 0,
      overtime DECIMAL(6,2) DEFAULT 0,
      notes TEXT,
      updated_at VARCHAR(40) DEFAULT '',
      PRIMARY KEY (date, worker_id)
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS advances (
      id VARCHAR(32) PRIMARY KEY,
      date VARCHAR(20) NOT NULL,
      worker_id VARCHAR(32) NOT NULL,
      worker_name VARCHAR(120) NOT NULL,
      amount DECIMAL(10,2) NOT NULL,
      notes TEXT,
      created_at VARCHAR(40) DEFAULT ''
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS procurements (
      id VARCHAR(32) PRIMARY KEY,
      date VARCHAR(20) NOT NULL,
      supplier_name VARCHAR(150) NOT NULL,
      supplier_phone VARCHAR(40) DEFAULT '',
      place VARCHAR(120) DEFAULT '',
      quantity DECIMAL(12,2) DEFAULT 0,
      unit VARCHAR(30) DEFAULT 'Tons',
      rate DECIMAL(10,2) DEFAULT 0,
      total_amount DECIMAL(12,2) DEFAULT 0,
      paid_amount DECIMAL(12,2) DEFAULT 0,
      balance_amount DECIMAL(12,2) DEFAULT 0,
      notes TEXT,
      created_at VARCHAR(40) DEFAULT ''
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS vehicle_logs (
      id VARCHAR(32) PRIMARY KEY,
      date VARCHAR(20) NOT NULL,
      category VARCHAR(20) NOT NULL,
      vehicle_no VARCHAR(50) NOT NULL,
      liters DECIMAL(10,2) DEFAULT 0,
      service_type VARCHAR(150) DEFAULT '',
      workshop_or_bunk VARCHAR(150) DEFAULT '',
      total_amount DECIMAL(12,2) DEFAULT 0,
      paid_amount DECIMAL(12,2) DEFAULT 0,
      balance_amount DECIMAL(12,2) DEFAULT 0,
      notes TEXT,
      created_at VARCHAR(40) DEFAULT ''
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS exports (
      id VARCHAR(32) PRIMARY KEY,
      date VARCHAR(20) NOT NULL,
      export_type VARCHAR(30) NOT NULL,
      buyer_name VARCHAR(150) NOT NULL,
      buyer_phone VARCHAR(40) DEFAULT '',
      quantity DECIMAL(12,2) DEFAULT 0,
      unit VARCHAR(30) DEFAULT 'Tons',
      rate DECIMAL(10,2) DEFAULT 0,
      total_amount DECIMAL(12,2) DEFAULT 0,
      paid_amount DECIMAL(12,2) DEFAULT 0,
      balance_amount DECIMAL(12,2) DEFAULT 0,
      notes TEXT,
      created_at VARCHAR(40) DEFAULT ''
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS invoices (
      id VARCHAR(32) PRIMARY KEY,
      invoice_no VARCHAR(40) NOT NULL,
      date VARCHAR(20) NOT NULL,
      company_gstin VARCHAR(40) DEFAULT '',
      company_address TEXT,
      buyer_name VARCHAR(150) NOT NULL,
      buyer_phone VARCHAR(40) DEFAULT '',
      buyer_address TEXT,
      buyer_gstin VARCHAR(40) DEFAULT '',
      tax_mode VARCHAR(20) DEFAULT 'cgst_sgst',
      gst_rate DECIMAL(5,2) DEFAULT 5,
      items_json LONGTEXT,
      subtotal DECIMAL(12,2) DEFAULT 0,
      tax_amount DECIMAL(12,2) DEFAULT 0,
      grand_total DECIMAL(12,2) DEFAULT 0,
      notes TEXT,
      created_at VARCHAR(40) DEFAULT ''
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS daily_expenses (
      id VARCHAR(32) PRIMARY KEY,
      date VARCHAR(20) NOT NULL,
      category VARCHAR(60) NOT NULL,
      description VARCHAR(200) DEFAULT '',
      amount DECIMAL(12,2) NOT NULL,
      paid_to VARCHAR(120) DEFAULT '',
      payment_status VARCHAR(20) DEFAULT 'Paid',
      notes TEXT,
      created_at VARCHAR(40) DEFAULT ''
    )
  `);

  // Safe migration for existing daily_expenses tables created before payment_status existed
  try {
    await db.query(
      `ALTER TABLE daily_expenses ADD COLUMN payment_status VARCHAR(20) DEFAULT 'Paid'`
    );
  } catch {
    // Column already exists
  }

  await db.query(`
    CREATE TABLE IF NOT EXISTS stock_logs (
      id VARCHAR(32) PRIMARY KEY,
      date VARCHAR(20) NOT NULL,
      item VARCHAR(30) NOT NULL,
      movement VARCHAR(10) NOT NULL,
      quantity DECIMAL(12,2) NOT NULL,
      unit VARCHAR(30) NOT NULL,
      party_or_source VARCHAR(150) DEFAULT '',
      notes TEXT,
      created_at VARCHAR(40) DEFAULT ''
    )
  `);

  // Seed default workers only if table is completely empty
  const [rows] = await db.query('SELECT COUNT(*) AS cnt FROM workers');
  if (Number(rows[0]?.cnt || 0) === 0) {
    const seed = [
      ['W001', 'Arun Kumar', 'Machine Operator', 'Morning', '9876501001', 750, 'Active', '2025-01-10'],
      ['W002', 'Priya Sharma', 'Quality Inspector', 'General', '9876501002', 800, 'Active', '2025-02-15'],
      ['W003', 'Karthik Raj', 'Line Supervisor', 'Morning', '9876501003', 950, 'Active', '2024-11-01'],
      ['W004', 'Divya Nair', 'Inventory Clerk', 'General', '9876501004', 650, 'Active', '2025-03-20'],
      ['W005', 'Suresh Babu', 'Dispatch Driver', 'Evening', '9876501005', 700, 'Active', '2025-04-05'],
    ];
    await db.query(
      'INSERT IGNORE INTO workers (id, name, role, shift, phone, daily_wage, status, joined_date) VALUES ?',
      [seed]
    );
  }

  initialized = true;
  return db;
}

const AUTH_SECRET = process.env.AUTH_SECRET || 'vinayaga-coir-default-secret-change-me';

export function signToken(username) {
  const payload = Buffer.from(
    JSON.stringify({ u: username, exp: Date.now() + 1000 * 60 * 60 * 24 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyToken(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  if (sig !== expected) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.exp || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

export function requireAuth(req, res) {
  const user = verifyToken(req);
  if (!user) {
    res.status(401).json({ error: 'Unauthorized. Please sign in.' });
    return null;
  }
  return user;
}
