import { ensureSchema, requireAuth } from './_lib/db.js';

function mapAttendance(r) {
  return {
    date: r.date,
    workerId: r.worker_id,
    workerName: r.worker_name,
    shift: r.shift || 'General',
    status: r.status,
    checkIn: r.check_in || '',
    checkOut: r.check_out || '',
    hours: Number(r.hours) || 0,
    overtime: Number(r.overtime) || 0,
    notes: r.notes || '',
    updatedAt: r.updated_at || '',
  };
}

function calcHours(checkIn, checkOut, status) {
  if (status === 'Absent' || status === 'Leave') return { hours: 0, overtime: 0 };
  if (!checkIn || !checkOut) {
    if (status === 'Half Day') return { hours: 4, overtime: 0 };
    if (status === 'Present' || status === 'Late') return { hours: 8, overtime: 0 };
    return { hours: 0, overtime: 0 };
  }
  const [inH, inM] = String(checkIn).split(':').map(Number);
  const [outH, outM] = String(checkOut).split(':').map(Number);
  const diff = outH * 60 + outM - (inH * 60 + inM);
  if (Number.isNaN(diff) || diff <= 0) return { hours: 0, overtime: 0 };
  const hours = Math.round((diff / 60) * 100) / 100;
  const overtime = Math.max(0, Math.round((hours - 8) * 100) / 100);
  return { hours, overtime };
}

export default async function handler(req, res) {
  if (!requireAuth(req, res)) return;
  const db = await ensureSchema();

  if (req.method === 'GET') {
    const date = req.query.date ? String(req.query.date) : '';
    if (date) {
      const [rows] = await db.query('SELECT * FROM attendance WHERE date = ?', [date]);
      return res.status(200).json({ records: rows.map(mapAttendance) });
    }
    const [rows] = await db.query('SELECT * FROM attendance ORDER BY date DESC');
    return res.status(200).json({ records: rows.map(mapAttendance) });
  }

  if (req.method === 'POST') {
    const { date, records } = req.body || {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) {
      return res.status(400).json({ error: 'Valid date (YYYY-MM-DD) is required.' });
    }
    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ error: 'No attendance records provided.' });
    }

    const [workers] = await db.query('SELECT id, name, shift FROM workers');
    const workerMap = new Map(workers.map((w) => [w.id, w]));
    const nowStamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
    let savedCount = 0;

    for (const item of records) {
      const w = workerMap.get(item.workerId);
      if (!w || !item.status) continue;
      const checkIn =
        item.status === 'Absent' || item.status === 'Leave'
          ? ''
          : String(item.checkIn || '').trim();
      const checkOut =
        item.status === 'Absent' || item.status === 'Leave'
          ? ''
          : String(item.checkOut || '').trim();
      const { hours, overtime } = calcHours(checkIn, checkOut, item.status);

      await db.query(
        `REPLACE INTO attendance
         (date, worker_id, worker_name, shift, status, check_in, check_out, hours, overtime, notes, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          date,
          w.id,
          w.name,
          String(item.shift || w.shift || 'General').trim(),
          item.status,
          checkIn,
          checkOut,
          hours,
          overtime,
          String(item.notes || '').trim(),
          nowStamp,
        ]
      );
      savedCount++;
    }
    return res.status(200).json({ date, savedCount });
  }

  res.status(405).json({ error: 'Method not allowed' });
}
