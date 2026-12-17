// Validasi sisi klien. Semua fungsi mengembalikan objek { namaField: pesan }.
// Objek kosong berarti tidak ada kesalahan.

const kosong = (nilai) => String(nilai ?? '').trim() === '';

export function validasiLogin(form) {
  const e = {};
  if (kosong(form.username)) e.username = 'Username wajib diisi.';
  if (kosong(form.password)) e.password = 'Password wajib diisi.';
  return e;
}

export function validasiRegister(form) {
  const e = {};
  if (kosong(form.username)) {
    e.username = 'Username wajib diisi.';
  } else if (!/^[a-z0-9_]{3,20}$/.test(form.username)) {
    e.username = 'Username 3–20 karakter, hanya huruf kecil, angka, dan garis bawah.';
  }
  if (form.password.length < 8) {
    e.password = 'Password minimal 8 karakter.';
  }
  if (form.konfirmasi !== form.password) {
    e.konfirmasi = 'Konfirmasi password belum sama.';
  }
  return e;
}

export function validasiPaket(form) {
  const e = {};
  if (kosong(form.kodePaket)) {
    e.kodePaket = 'Kode paket wajib diisi.';
  } else if (!/^[A-Z0-9-]{3,15}$/.test(form.kodePaket)) {
    e.kodePaket = 'Kode 3–15 karakter: huruf kapital, angka, atau tanda minus.';
  }
  if (form.nama.trim().length < 3) e.nama = 'Nama paket minimal 3 karakter.';
  if (form.hargaPerPorsi === '' || Number.isNaN(Number(form.hargaPerPorsi))) {
    e.hargaPerPorsi = 'Harga per porsi harus berupa angka.';
  } else if (Number(form.hargaPerPorsi) < 0) {
    e.hargaPerPorsi = 'Harga tidak boleh negatif.';
  }
  if (!form.jenis) e.jenis = 'Pilih jenis paket.';
  if (kosong(form.menu.utama)) e['menu.utama'] = 'Menu utama wajib diisi.';
  if (kosong(form.menu.penutup)) e['menu.penutup'] = 'Menu penutup wajib diisi.';
  if (!form.dapurId) e.dapurId = 'Pilih dapur penyedia.';
  return e;
}

export function validasiDapur(form) {
  const e = {};
  if (kosong(form.kode)) {
    e.kode = 'Kode dapur wajib diisi.';
  } else if (!/^[A-Z0-9-]{2,10}$/.test(form.kode)) {
    e.kode = 'Kode 2–10 karakter: huruf kapital, angka, atau tanda minus.';
  }
  if (form.nama.trim().length < 3) e.nama = 'Nama dapur minimal 3 karakter.';
  if (kosong(form.alamat.kota)) e['alamat.kota'] = 'Kota wajib diisi.';
  if (form.alamat.jalan.trim().length < 5) e['alamat.jalan'] = 'Alamat jalan minimal 5 karakter.';
  return e;
}
