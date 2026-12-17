const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const RAHASIA = process.env.JWT_SECRET || 'rahasia-dev-katering';
const UMUR = '2h';

const buatToken = (user) =>
  jwt.sign({ id: user._id, username: user.username, role: user.role }, RAHASIA, { expiresIn: UMUR });

function wajibLogin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ message: 'Token tidak ada, silakan login.' });

  try {
    req.user = jwt.verify(token, RAHASIA);
    next();
  } catch {
    res.status(401).json({ message: 'Token tidak valid atau kedaluwarsa.' });
  }
}

function wajibAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Hanya admin yang boleh melakukan ini.' });
  }
  next();
}

// Seed: isi password admin bawaan bila masih kosong.
async function siapkanAdmin(db) {
  const admin = db.users.find((u) => u.role === 'admin');
  if (!admin || admin.password) return;
  admin.password = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin12345', 10);
  await require('./_store').tulis(db);
}

module.exports = { buatToken, wajibLogin, wajibAdmin, siapkanAdmin, bcrypt };