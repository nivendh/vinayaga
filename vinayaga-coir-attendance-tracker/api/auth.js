import { signToken, verifyToken } from './_lib/db.js';

export default async function handler(req, res) {
  const adminUser = process.env.ADMIN_USERNAME || 'admin';
  const adminPass = process.env.ADMIN_PASSWORD || 'admin123';

  if (req.method === 'GET') {
    const user = verifyToken(req);
    if (!user) return res.status(401).json({ error: 'Not signed in' });
    return res.status(200).json({
      admin: {
        username: user.u,
        isDefaultPassword: adminPass === 'admin123',
        updatedAt: new Date().toISOString(),
      },
    });
  }

  if (req.method === 'POST') {
    const { username, password } = req.body || {};
    const userOk =
      String(username || '').trim().toLowerCase() === adminUser.toLowerCase();
    if (!userOk || String(password || '') !== adminPass) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }
    const token = signToken(adminUser);
    return res.status(200).json({
      token,
      admin: {
        username: adminUser,
        isDefaultPassword: adminPass === 'admin123',
        updatedAt: new Date().toISOString(),
      },
    });
  }

  res.status(405).json({ error: 'Method not allowed' });
}
