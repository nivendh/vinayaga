import { ensureSchema, requireAuth } from './_lib/db.js';

function mapExpense(r) {
  return {
    id: r.id,
    date: r.date,
    category: r.category || 'Other',
    description: r.description || '',
    amount: Number(r.amount) || 0,
    paidTo: r.paid_to || '',
    notes: r.notes || '',
    createdAt: r.created_at || '',
  };
}

export default async function handler(req, res) {
  if (!requireAuth(req, res)) return;
  const db = await ensureSchema();

  if (req.method === 'GET') {
    const [rows] = await db.query(
      'SELECT * FROM daily_expenses ORDER BY date DESC, id DESC'
    );
    return res.status(200).json({ expenses: rows.map(mapExpense) });
  }

  if (req.method === 'POST') {
    const { date, category, description, amount, paidTo, notes } = req.body || {};
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0.' });
    }
    const cat = String(category || 'Other').trim();
    const desc = String(description || '').trim();
    const to = String(paidTo || '').trim();
    const note = String(notes || '').trim();

    const [all] = await db.query('SELECT id FROM daily_expenses');
    const maxNum = all.reduce((acc, a) => {
      const m = String(a.id).match(/^EXP(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    const id = `EXP${String(maxNum + 1).padStart(4, '0')}`;
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))
      ? date
      : new Date().toISOString().slice(0, 10);
    const createdAt = new Date().toISOString().replace('T', ' ').slice(0, 19);

    await db.query(
      `INSERT INTO daily_expenses (id, date, category, description, amount, paid_to, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, validDate, cat, desc, amt, to, note, createdAt]
    );
    return res.status(201).json({
      expense: {
        id,
        date: validDate,
        category: cat,
        description: desc,
        amount: amt,
        paidTo: to,
        notes: note,
        createdAt,
      },
    });
  }

  if (req.method === 'DELETE') {
    const id = String(req.query.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Expense ID is required.' });
    await db.query('DELETE FROM daily_expenses WHERE id = ?', [id]);
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
}
