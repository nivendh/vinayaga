import { ensureSchema, requireAuth } from './_lib/db.js';

function mapAdvance(r) {
  return {
    id: r.id,
    date: r.date,
    workerId: r.worker_id,
    workerName: r.worker_name,
    amount: Number(r.amount) || 0,
    notes: r.notes || '',
    createdAt: r.created_at || '',
  };
}

export default async function handler(req, res) {
  if (!requireAuth(req, res)) return;
  const db = await ensureSchema();

  if (req.method === 'GET') {
    const [rows] = await db.query('SELECT * FROM advances ORDER BY date DESC, id DESC');
    return res.status(200).json({ advances: rows.map(mapAdvance) });
  }

  if (req.method === 'POST') {
    const { workerId, date, amount, notes } = req.body || {};
    const [workers] = await db.query('SELECT id, name FROM workers WHERE id = ?', [workerId]);
    if (workers.length === 0) return res.status(400).json({ error: 'Valid worker is required.' });
    const amt = Number(amount);
    if (!amt || amt <= 0) return res.status(400).json({ error: 'Amount must be greater than 0.' });

    const [all] = await db.query('SELECT id FROM advances');
    const maxNum = all.reduce((acc, a) => {
      const m = String(a.id).match(/^ADV(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    const id = `ADV${String(maxNum + 1).padStart(3, '0')}`;
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))
      ? date
      : new Date().toISOString().slice(0, 10);
    const createdAt = new Date().toISOString().replace('T', ' ').slice(0, 19);

    await db.query(
      'INSERT INTO advances (id, date, worker_id, worker_name, amount, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, validDate, workers[0].id, workers[0].name, amt, String(notes || '').trim(), createdAt]
    );
    return res.status(201).json({
      advance: {
        id,
        date: validDate,
        workerId: workers[0].id,
        workerName: workers[0].name,
        amount: amt,
        notes: String(notes || '').trim(),
        createdAt,
      },
    });
  }

  if (req.method === 'DELETE') {
    const id = String(req.query.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Advance ID is required.' });
    await db.query('DELETE FROM advances WHERE id = ?', [id]);
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
}
