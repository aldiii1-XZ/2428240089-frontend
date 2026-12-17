// Penyimpanan data: satu dokumen JSON di Vercel Blob (privat).
// Tanpa BLOB_READ_WRITE_TOKEN (mis. `vercel dev`), pakai file lokal .data/db.json.
const path = 'katering/db.json';
const lokal = require('path').join(__dirname, '..', '.data', 'db.json');
const fs = require('fs');

const AWAL = {
  users: [
    {
      _id: 'u-admin',
      username: 'admin',
      // password: Admin12345 (di-hash saat seed di _auth.js bila kosong)
      password: '',
      role: 'admin',
    },
  ],
  dapur: [
    { _id: 'd1', kode: 'DPT-01', nama: 'Dapur Bu Siti', alamat: { jalan: 'Jl. Sudirman No. 12', kota: 'Palembang', provinsi: 'Sumatera Selatan' } },
    { _id: 'd2', kode: 'DPT-02', nama: 'Dapur Rasa Minang', alamat: { jalan: 'Jl. Kapten A. Rivai No. 5', kota: 'Palembang', provinsi: 'Sumatera Selatan' } },
    { _id: 'd3', kode: 'DPT-03', nama: 'Dapur Sehat Bu Rina', alamat: { jalan: 'Jl. Demang Lebar Daun No. 88', kota: 'Palembang', provinsi: 'Sumatera Selatan' } },
  ],
  paket: [
    { _id: 'p1', kodePaket: 'PKT01', nama: 'Paket Prasmanan Hemat', hargaPerPorsi: 25000, jenis: 'prasmanan', menu: { utama: 'Ayam bakar, nasi, sayur', penutup: 'Buah potong' }, dapurId: 'd1' },
    { _id: 'p2', kodePaket: 'PKT02', nama: 'Paket Prasmanan Premium', hargaPerPorsi: 45000, jenis: 'prasmanan', menu: { utama: 'Rendang, nasi, gulai', penutup: 'Puding' }, dapurId: 'd2' },
    { _id: 'p3', kodePaket: 'PKT03', nama: 'Paket Tumpeng Mini', hargaPerPorsi: 35000, jenis: 'tumpeng', menu: { utama: 'Nasi kuning, ayam goreng', penutup: 'Klepon' }, dapurId: 'd1' },
    { _id: 'p4', kodePaket: 'PKT04', nama: 'Paket Tumpeng Besar', hargaPerPorsi: 65000, jenis: 'tumpeng', menu: { utama: 'Nasi kuning, rendang, telur', penutup: 'Serabi' }, dapurId: 'd3' },
    { _id: 'p5', kodePaket: 'PKT05', nama: 'Paket Kotak Nasi Ayam', hargaPerPorsi: 20000, jenis: 'nasi_kotak', menu: { utama: 'Nasi, ayam goreng, tumis', penutup: 'Air mineral' }, dapurId: 'd2' },
    { _id: 'p6', kodePaket: 'PKT06', nama: 'Paket Kotak Vegetarian', hargaPerPorsi: 22000, jenis: 'nasi_kotak', menu: { utama: 'Nasi, tahu tempe, sayur', penutup: 'Yogurt' }, dapurId: 'd3' },
  ],
};

async function baca() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    if (!fs.existsSync(lokal)) {
      fs.mkdirSync(require('path').dirname(lokal), { recursive: true });
      fs.writeFileSync(lokal, JSON.stringify(AWAL, null, 2));
    }
    return JSON.parse(fs.readFileSync(lokal, 'utf8'));
  }

  const { get } = require('@vercel/blob');
  const hasil = await get(path, { access: 'private', useCache: false });
  if (!hasil) {
    await tulis(AWAL);
    return structuredClone(AWAL);
  }
  return JSON.parse(await new Response(hasil.stream).text());
}

async function tulis(db) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    fs.mkdirSync(require('path').dirname(lokal), { recursive: true });
    fs.writeFileSync(lokal, JSON.stringify(db, null, 2));
    return db;
  }

  const { put } = require('@vercel/blob');
  await put(path, JSON.stringify(db), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    cacheControlMaxAge: 0,
  });
  return db;
}

// Baca-ubah-tulis. ponytail: tanpa lock, cukup untuk skala tugas kuliah.
async function ubah(fn) {
  const db = await baca();
  const hasil = await fn(db);
  await tulis(db);
  return hasil;
}

module.exports = { baca, tulis, ubah, AWAL };