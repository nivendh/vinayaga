import { ensureSchema, isTiDBConfigured } from './_lib/db.js';

export default async function handler(_req, res) {
  if (!isTiDBConfigured()) {
    return res.status(200).json({
      ok: true,
      dbConnected: false,
      mode: 'localStorage',
      message: 'TiDB env vars not set — using browser storage fallback.',
    });
  }
  try {
    const db = await ensureSchema();
    await db.query('SELECT 1');
    return res.status(200).json({
      ok: true,
      dbConnected: true,
      mode: 'tidb',
      message: 'Connected to TiDB Serverless (5 GB free MySQL).',
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      dbConnected: false,
      error: err.message,
    });
  }
}
