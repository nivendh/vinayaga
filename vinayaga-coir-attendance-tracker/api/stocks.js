import { ensureSchema, requireAuth } from './_lib/db.js';

function mapStockLog(r) {
  return {
    id: r.id,
    date: r.date,
    item: r.item,
    movement: r.movement,
    quantity: Number(r.quantity) || 0,
    unit: r.unit || 'Blocks',
    partyOrSource: r.party_or_source || '',
    notes: r.notes || '',
    createdAt: r.created_at || '',
  };
}

export default async function handler(req, res) {
  if (!requireAuth(req, res)) return;
  const db = await ensureSchema();

  if (req.method === 'GET') {
    const [rows] = await db.query(
      'SELECT * FROM stock_logs ORDER BY date DESC, id DESC'
    );
    return res.status(200).json({ stocks: rows.map(mapStockLog) });
  }

  if (req.method === 'POST') {
    const { date, item, movement, quantity, unit, partyOrSource, notes } =
      req.body || {};
    const validItem =
      item === 'coir_bundle'
        ? 'coir_bundle'
        : item === 'coir'
        ? 'coir'
        : 'peat_cake';
    const validMovement = movement === 'out' ? 'out' : 'in';
    const qty = Number(quantity);
    if (!qty || qty <= 0) {
      return res.status(400).json({ error: 'Quantity must be greater than 0.' });
    }
    const defaultUnit =
      validItem === 'peat_cake'
        ? 'Blocks'
        : validItem === 'coir_bundle'
        ? 'Bundles'
        : 'Kg';
    const cleanUnit = String(unit || defaultUnit).trim() || defaultUnit;
    const party = String(partyOrSource || '').trim();
    const note = String(notes || '').trim();

    const [all] = await db.query('SELECT id FROM stock_logs');
    const maxNum = all.reduce((acc, a) => {
      const m = String(a.id).match(/^STK(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    const id = `STK${String(maxNum + 1).padStart(4, '0')}`;
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))
      ? date
      : new Date().toISOString().slice(0, 10);
    const createdAt = new Date().toISOString().replace('T', ' ').slice(0, 19);

    await db.query(
      `INSERT INTO stock_logs (id, date, item, movement, quantity, unit, party_or_source, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, validDate, validItem, validMovement, qty, cleanUnit, party, note, createdAt]
    );
    return res.status(201).json({
      stock: {
        id,
        date: validDate,
        item: validItem,
        movement: validMovement,
        quantity: qty,
        unit: cleanUnit,
        partyOrSource: party,
        notes: note,
        createdAt,
      },
    });
  }

  if (req.method === 'DELETE') {
    const id = String(req.query.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Stock log ID is required.' });
    await db.query('DELETE FROM stock_logs WHERE id = ?', [id]);
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
}
