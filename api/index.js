// API full stack untuk Vercel: satu fungsi Express menangani semua /api/*.
const express = require('express');
const crypto = require('crypto');
const { baca, ubah } = require('./_store');
const { buatToken, wajibLogin, wajibAdmin, siapkanAdmin, bcrypt } = require('./_auth');

const app = express();
const r = express.Router();

app.use(express.json());

// Frontend dev di 5173 terpisah dari API saat `vercel dev`.
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', process.env.CORS_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// Pembungkus agar error async tidak menggantung request.
const jalankan = (fn) => (req, res) => fn(req, res).catch((err) => {
  console.error(err);
  res.status(500).json({ message: 'Terjadi kesalahan di server.' });
});

const teks = (v) => String(v ?? '').trim();
const gagal = (res, message, detail) => res.status(400).json({ message, detail });

// Populate: ganti dapurId (id) menjadi objek dapur untuk ditampilkan frontend.
const isiDapur = (paket, dapurList) => {
  const dapur = dapurList.find((d) => d._id === paket.dapurId);
  return {
    ...paket,
    dapurId: dapur ? { _id: dapur._id, kode: dapur.kode, nama: dapur.nama, alamat: dapur.alamat } : null,
  };
};

function periksaPaket(body, dapurList) {
  const detail = [];
  if (!/^[A-Z0-9-]{3,15}$/.test(teks(body.kodePaket))) detail.push('Kode paket 3–15 karakter: huruf kapital, angka, atau minus.');
  if (teks(body.nama).length < 3) detail.push('Nama paket minimal 3 karakter.');
  if (body.hargaPerPorsi === '' || Number.isNaN(Number(body.hargaPerPorsi)) || Number(body.hargaPerPorsi) < 0) {
    detail.push('Harga per porsi harus angka dan tidak negatif.');
  }
  if (!['prasmanan', 'nasi_kotak', 'tumpeng'].includes(body.jenis)) detail.push('Jenis paket tidak dikenal.');
  if (!teks(body.menu?.utama)) detail.push('Menu utama wajib diisi.');
  if (!teks(body.menu?.penutup)) detail.push('Menu penutup wajib diisi.');
  if (!dapurList.some((d) => d._id === body.dapurId)) detail.push('Dapur penyedia tidak ditemukan.');
  return detail;
}

function periksaDapur(body) {
  const detail = [];
  if (!/^[A-Z0-9-]{2,10}$/.test(teks(body.kode))) detail.push('Kode dapur 2–10 karakter: huruf kapital, angka, atau minus.');
  if (teks(body.nama).length < 3) detail.push('Nama dapur minimal 3 karakter.');
  if (!teks(body.alamat?.kota)) detail.push('Kota wajib diisi.');
  if (teks(body.alamat?.jalan).length < 5) detail.push('Alamat jalan minimal 5 karakter.');
  return detail;
}

// ---------- Auth ----------
r.post('/auth/register', jalankan(async (req, res) => {
  const username = teks(req.body.username).toLowerCase();
  const password = String(req.body.password || '');

  const detail = [];
  if (!/^[a-z0-9_]{3,20}$/.test(username)) detail.push('Username 3–20 karakter: huruf kecil, angka, garis bawah.');
  if (password.length < 8) detail.push('Password minimal 8 karakter.');
  if (detail.length) return gagal(res, 'Data pendaftaran belum valid.', detail);

  const user = await ubah(async (db) => {
    if (db.users.some((u) => u.username === username)) return null;
    const baru = {
      _id: crypto.randomUUID(),
      username,
      password: await bcrypt.hash(password, 10),
      role: 'user',
    };
    db.users.push(baru);
    return baru;
  });

  if (!user) return res.status(409).json({ message: 'Username sudah dipakai.' });
  res.status(201).json({ _id: user._id, username: user.username, role: user.role });
}));

r.post('/auth/login', jalankan(async (req, res) => {
  const db = await baca();
  await siapkanAdmin(db);

  const username = teks(req.body.username).toLowerCase();
  const user = db.users.find((u) => u.username === username);
  const cocok = user && user.password ? await bcrypt.compare(String(req.body.password || ''), user.password) : false;
  if (!cocok) return res.status(401).json({ message: 'Username atau password salah.' });

  res.json({
    token: buatToken(user),
    user: { _id: user._id, username: user.username, role: user.role },
  });
}));

r.get('/auth/me', wajibLogin, (req, res) => {
  res.json({ _id: req.user.id, username: req.user.username, role: req.user.role });
});

// ---------- Paket ----------
r.get('/paket-katering', jalankan(async (req, res) => {
  const db = await baca();
  let hasil = db.paket.map((p) => isiDapur(p, db.dapur));

  const { jenis, sort } = req.query;
  if (jenis) hasil = hasil.filter((p) => p.jenis === jenis);

  if (sort === 'hargaPerPorsi') hasil.sort((a, b) => a.hargaPerPorsi - b.hargaPerPorsi);
  else if (sort === 'createdAt') hasil.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  else hasil.sort((a, b) => a.nama.localeCompare(b.nama));

  res.json(hasil);
}));

r.get('/paket-katering/:id', jalankan(async (req, res) => {
  const db = await baca();
  const paket = db.paket.find((p) => p._id === req.params.id);
  if (!paket) return res.status(404).json({ message: 'Paket tidak ditemukan.' });
  res.json(isiDapur(paket, db.dapur));
}));

r.post('/paket-katering', wajibLogin, jalankan(async (req, res) => {
  const db = await baca();
  const detail = periksaPaket(req.body, db.dapur);
  if (detail.length) return gagal(res, 'Data paket belum valid.', detail);

  const paket = await ubah(async (isi) => {
    if (isi.paket.some((p) => p.kodePaket === teks(req.body.kodePaket))) return null;
    const baru = {
      _id: crypto.randomUUID(),
      kodePaket: teks(req.body.kodePaket),
      nama: teks(req.body.nama),
      hargaPerPorsi: Number(req.body.hargaPerPorsi),
      jenis: req.body.jenis,
      menu: { utama: teks(req.body.menu.utama), penutup: teks(req.body.menu.penutup) },
      dapurId: req.body.dapurId,
      createdAt: new Date().toISOString(),
    };
    isi.paket.push(baru);
    return baru;
  });

  if (!paket) return res.status(409).json({ message: 'Kode paket sudah dipakai.' });
  res.status(201).json(paket);
}));

r.put('/paket-katering/:id', wajibLogin, jalankan(async (req, res) => {
  const db = await baca();
  const detail = periksaPaket(req.body, db.dapur);
  if (detail.length) return gagal(res, 'Data paket belum valid.', detail);

  const paket = await ubah(async (isi) => {
    const lama = isi.paket.find((p) => p._id === req.params.id);
    if (!lama) return null;
    if (isi.paket.some((p) => p._id !== lama._id && p.kodePaket === teks(req.body.kodePaket))) return false;

    Object.assign(lama, {
      kodePaket: teks(req.body.kodePaket),
      nama: teks(req.body.nama),
      hargaPerPorsi: Number(req.body.hargaPerPorsi),
      jenis: req.body.jenis,
      menu: { utama: teks(req.body.menu.utama), penutup: teks(req.body.menu.penutup) },
      dapurId: req.body.dapurId,
    });
    return lama;
  });

  if (paket === null) return res.status(404).json({ message: 'Paket tidak ditemukan.' });
  if (paket === false) return res.status(409).json({ message: 'Kode paket sudah dipakai.' });
  res.json(paket);
}));

r.delete('/paket-katering/:id', wajibLogin, wajibAdmin, jalankan(async (req, res) => {
  const terhapus = await ubah(async (db) => {
    const posisi = db.paket.findIndex((p) => p._id === req.params.id);
    if (posisi === -1) return false;
    db.paket.splice(posisi, 1);
    return true;
  });

  if (!terhapus) return res.status(404).json({ message: 'Paket tidak ditemukan.' });
  res.json({ message: 'Paket dihapus.' });
}));

// ---------- Dapur ----------
r.get('/dapur', jalankan(async (req, res) => {
  const db = await baca();
  res.json(db.dapur);
}));

r.get('/dapur/:id', jalankan(async (req, res) => {
  const db = await baca();
  const dapur = db.dapur.find((d) => d._id === req.params.id);
  if (!dapur) return res.status(404).json({ message: 'Dapur tidak ditemukan.' });
  res.json(dapur);
}));

r.post('/dapur', wajibLogin, wajibAdmin, jalankan(async (req, res) => {
  const detail = periksaDapur(req.body);
  if (detail.length) return gagal(res, 'Data dapur belum valid.', detail);

  const dapur = await ubah(async (db) => {
    if (db.dapur.some((d) => d.kode === teks(req.body.kode))) return null;
    const baru = {
      _id: crypto.randomUUID(),
      kode: teks(req.body.kode),
      nama: teks(req.body.nama),
      alamat: {
        jalan: teks(req.body.alamat.jalan),
        kota: teks(req.body.alamat.kota),
        provinsi: teks(req.body.alamat.provinsi),
      },
    };
    db.dapur.push(baru);
    return baru;
  });

  if (!dapur) return res.status(409).json({ message: 'Kode dapur sudah dipakai.' });
  res.status(201).json(dapur);
}));

r.put('/dapur/:id', wajibLogin, wajibAdmin, jalankan(async (req, res) => {
  const detail = periksaDapur(req.body);
  if (detail.length) return gagal(res, 'Data dapur belum valid.', detail);

  const dapur = await ubah(async (db) => {
    const lama = db.dapur.find((d) => d._id === req.params.id);
    if (!lama) return null;
    if (db.dapur.some((d) => d._id !== lama._id && d.kode === teks(req.body.kode))) return false;

    Object.assign(lama, {
      kode: teks(req.body.kode),
      nama: teks(req.body.nama),
      alamat: {
        jalan: teks(req.body.alamat.jalan),
        kota: teks(req.body.alamat.kota),
        provinsi: teks(req.body.alamat.provinsi),
      },
    });
    return lama;
  });

  if (dapur === null) return res.status(404).json({ message: 'Dapur tidak ditemukan.' });
  if (dapur === false) return res.status(409).json({ message: 'Kode dapur sudah dipakai.' });
  res.json(dapur);
}));

r.delete('/dapur/:id', wajibLogin, wajibAdmin, jalankan(async (req, res) => {
  const hasil = await ubah(async (db) => {
    const posisi = db.dapur.findIndex((d) => d._id === req.params.id);
    if (posisi === -1) return 'tidak-ada';
    if (db.paket.some((p) => p.dapurId === req.params.id)) return 'dipakai';
    db.dapur.splice(posisi, 1);
    return 'ok';
  });

  if (hasil === 'tidak-ada') return res.status(404).json({ message: 'Dapur tidak ditemukan.' });
  if (hasil === 'dipakai') return res.status(409).json({ message: 'Dapur masih dipakai paket, hapus paketnya dulu.' });
  res.json({ message: 'Dapur dihapus.' });
}));

app.use('/api', r);

module.exports = app;