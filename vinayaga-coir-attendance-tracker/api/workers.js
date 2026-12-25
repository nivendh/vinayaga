import { ensureSchema, requireAuth } from './_lib/db.js';

function mapWorker(r) {
  return {
    id: r.id,
    name: r.name,
    role: r.role || '',
    shift: r.shift || 'General',
    phone: r.phone || '',
    dailyWage: Number(r.daily_wage) || 0,
    status: r.status === 'Inactive' ? 'Inactive' : 'Active',
    joinedDate: r.joined_date || '',
  };
}

export default async function handler(req, res) {
  if (!requireAuth(req, res)) return;
  const db = await ensureSchema();

  if (req.method === 'GET') {
    const [rows] = await db.query('SELECT * FROM workers ORDER BY id ASC');
    return res.status(200).json({ workers: rows.map(mapWorker) });
  }

  if (req.method === 'POST') {
    const body = req.body || {};
    // Bulk import support
    if (Array.isArray(body.workers)) {
      let added = 0;
      let updated = 0;
      for (const w of body.workers) {
        if (!w.id || !w.name) continue;
        const [existing] = await db.query('SELECT id FROM workers WHERE id = ?', [w.id]);
        if (existing.length > 0) {
          await db.query(
            'UPDATE workers SET name=?, role=?, shift=?, phone=?, daily_wage=?, status=?, joined_date=? WHERE id=?',
            [
              w.name,
              w.role || '',
              w.shift || 'General',
              w.phone || '',
              Number(w.dailyWage) || 0,
              w.status === 'Inactive' ? 'Inactive' : 'Active',
              w.joinedDate || '',
              w.id,
            ]
          );
          updated++;
        } else {
          await db.query(
            'INSERT INTO workers (id, name, role, shift, phone, daily_wage, status, joined_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [
              w.id,
              w.name,
              w.role || '',
              w.shift || 'General',
              w.phone || '',
              Number(w.dailyWage) || 0,
              w.status === 'Inactive' ? 'Inactive' : 'Active',
              w.joinedDate || '',
            ]
          );
          added++;
        }
      }
      return res.status(200).json({ added, updated });
    }

    const name = String(body.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Worker name is required.' });

    const [all] = await db.query('SELECT id FROM workers');
    const maxNum = all.reduce((acc, w) => {
      const m = String(w.id).match(/^W(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    const id = String(body.id || '').trim() || `W${String(maxNum + 1).padStart(3, '0')}`;

    if (all.some((w) => w.id.toLowerCase() === id.toLowerCase())) {
      return res.status(409).json({ error: `Worker ID "${id}" already exists.` });
    }

    const joinedDate = body.joinedDate || new Date().toISOString().slice(0, 10);
    await db.query(
      'INSERT INTO workers (id, name, role, shift, phone, daily_wage, status, joined_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        id,
        name,
        String(body.role || '').trim(),
        String(body.shift || 'General').trim(),
        String(body.phone || '').trim(),
        Number(body.dailyWage) || 0,
        body.status === 'Inactive' ? 'Inactive' : 'Active',
        joinedDate,
      ]
    );
    const [rows] = await db.query('SELECT * FROM workers WHERE id = ?', [id]);
    return res.status(201).json({ worker: mapWorker(rows[0]) });
  }

  if (req.method === 'PUT') {
    const id = String(req.query.id || req.body?.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Worker ID is required.' });
    const body = req.body || {};
    const [rows] = await db.query('SELECT * FROM workers WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Worker not found.' });
    const cur = mapWorker(rows[0]);
    const next = {
      name: body.name !== undefined ? String(body.name).trim() : cur.name,
      role: body.role !== undefined ? String(body.role).trim() : cur.role,
      shift: body.shift !== undefined ? String(body.shift).trim() || 'General' : cur.shift,
      phone: body.phone !== undefined ? String(body.phone).trim() : cur.phone,
      dailyWage: body.dailyWage !== undefined ? Number(body.dailyWage) || 0 : cur.dailyWage,
      status:
        body.status !== undefined
          ? body.status === 'Inactive'
            ? 'Inactive'
            : 'Active'
          : cur.status,
      joinedDate: body.joinedDate !== undefined ? body.joinedDate : cur.joinedDate,
    };
    if (!next.name) return res.status(400).json({ error: 'Worker name is required.' });
    await db.query(
      'UPDATE workers SET name=?, role=?, shift=?, phone=?, daily_wage=?, status=?, joined_date=? WHERE id=?',
      [next.name, next.role, next.shift, next.phone, next.dailyWage, next.status, next.joinedDate, id]
    );
    return res.status(200).json({ worker: { id, ...next } });
  }

  if (req.method === 'DELETE') {
    const id = String(req.query.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Worker ID is required.' });
    await db.query('DELETE FROM workers WHERE id = ?', [id]);
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
}
