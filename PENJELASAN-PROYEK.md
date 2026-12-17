# Penjelasan Proyek Katering — PAW II (NPM 2428240089)

Dokumen ini untuk persiapan tanya jawab dengan dosen. Semua yang ditulis di sini sesuai kode yang benar-benar jalan, bukan rencana.

- **Aplikasi produksi:** https://2428240089-katering.vercel.app
- **Repo:** https://github.com/aldiii1-XZ/2428240089-frontend
- **Akun demo admin:** `admin` / `Admin12345` (dibuat dari env `ADMIN_PASSWORD`)
- **Akun user biasa:** daftar sendiri lewat `/register`

---

## 1. Apa yang dibangun

Aplikasi web CRUD katering: daftar paket katering, detail paket, CRUD paket, CRUD dapur penyedia, register, login, dan hak akses admin.

Ada dua bentuk runtime, kode frontend-nya sama:

| | Lokal (demo kelas) | Produksi (Vercel) |
|---|---|---|
| Frontend | Vite dev server `:5173` | Hasil `vite build` → statis di Vercel |
| Backend | Express `:3000` (`uts-paw2-2428240089`) | Express yang sama, dibungkus serverless function `api/index.js` |
| Database | MongoDB lokal, lewat Mongoose | Satu dokumen JSON di Vercel Blob (private) |
| Alamat API di frontend | `VITE_API_URL=http://localhost:3000` | `VITE_API_URL=/api` (satu domain, tanpa CORS) |

Tiga lapis produksi:

```
Browser  →  HTML/CSS/JS statis (dist/)
         →  /api/*  →  function Node (Express) → dokumen JSON di Vercel Blob
```

## 2. Struktur folder penting

```
2428240089-frontend/
├── src/
│   ├── api/axios.js          instance axios + baseURL + interceptor token
│   ├── auth/AuthContext.jsx  state login (user, login(), logout())
│   ├── auth/ProtectedRoute.jsx penjaga rute (login / role admin)
│   ├── components/Navbar.jsx  menu + badge "NPM 2428240089"
│   ├── components/Status.jsx  komponen Memuat & Galat
│   ├── pages/                 DaftarPaket, DetailPaket, FormPaket,
│   │                          DaftarDapur, FormDapur, Login, Register, TidakDitemukan
│   ├── utils/validasi.js      validasi sisi klien
│   └── index.css              seluruh styling (responsif)
├── api/
│   ├── index.js               semua rute /api (Express)
│   ├── _auth.js               JWT + bcrypt + seed admin
│   ├── _store.js              baca/tulis dokumen JSON (Blob atau file lokal)
│   └── package.json           {"type":"commonjs"} karena root pakai ESM
├── vercel.json                build + rewrite /api dan SPA fallback
└── .vercelignore              .env, .env.local, .data, screenshot tidak ikut terunggah
```

## 3. "Collection-nya ada apa saja?"

### 3.1 Di backend lokal (MongoDB + Mongoose)

Tiga collection. Nama collection mengikuti aturan pluralisasi Mongoose.

**1) `users`** — model `models/userModel.js`
- `_id` ObjectId
- `username` — String, wajib, unik, `trim`, `lowercase`, minimal 3 karakter
- `password` — String, wajib, **hash bcrypt**, `select: false` (tidak ikut terbaca kecuali `.select('+password')`)
- `role` — String, enum `user` / `admin`, default `user`
- `createdAt` — Date

**2) `dapurs`** — model `models/dapur.js`
- `_id` ObjectId
- `kode` — String, wajib, unik, otomatis kapital (contoh `DPT-01`)
- `nama` — String, wajib
- `alamat` — subdokumen: `{ jalan, kota, provinsi }`

**3) `paketkaterings`** — model `models/paketKatering.js`
- `_id` ObjectId
- `kodePaket` — String, wajib, unik (contoh `PKT01`)
- `nama` — String, wajib
- `hargaPerPorsi` — Number, wajib, minimal 0
- `jenis` — String, enum `prasmanan` / `nasi_kotak` / `tumpeng`
- `menu` — subdokumen: `{ utama, penutup }`, keduanya wajib
- `dapurId` — ObjectId, `ref: 'Dapur'`, wajib

**Relasi:** satu dapur punya banyak paket (`dapur 1 ── N paket`). Yang disimpan di paket hanya `dapurId`; saat dibaca backend memanggil `.populate('dapurId', ...)` sehingga respons berisi objek dapur, bukan sekadar id.

**Kenapa dipisah (normalisasi):** nama dapur tidak diduplikasi di setiap paket. Kalau alamat dapur berubah, cukup ubah satu dokumen; paket otomatis ikut karena hanya menyimpan referensi.

### 3.2 Di produksi (Vercel Blob)

Karena tidak ada MongoDB di Vercel, data disimpan sebagai **satu dokumen JSON** `katering/db.json` berisi tiga array dengan bentuk field yang sama:

```json
{
  "users": [{ "_id": "...", "username": "admin", "password": "<bcrypt>", "role": "admin" }],
  "dapur": [{ "_id": "d1", "kode": "DPT-01", "nama": "Dapur Bu Siti",
              "alamat": { "jalan": "...", "kota": "Palembang", "provinsi": "..." } }],
  "paket": [{ "_id": "p1", "kodePaket": "PKT01", "nama": "...", "hargaPerPorsi": 25000,
              "jenis": "prasmanan", "menu": { "utama": "...", "penutup": "..." }, "dapurId": "d1" }]
}
```

Perbedaan yang harus disebut kalau ditanya: `_id` di produksi berupa UUID/string (bukan ObjectId), dan "populate" dilakukan manual dengan mencari `dapurId` di array `dapur` (fungsi `isiDapur`), bukan `.populate()` Mongoose.

## 4. Fitur login — alur lengkap

### 4.1 Register (`POST /api/auth/register`)

1. Form `/register` divalidasi di klien (`src/utils/validasi.js`): username wajib, pola `^[a-z0-9_]{3,20}$`, password minimal 8 karakter, konfirmasi harus sama.
2. Frontend `POST /auth/register` dengan `{ username, password }` (konfirmasi tidak dikirim ke server — hanya untuk mencegah salah ketik di klien).
3. Server memvalidasi ulang (panjang password, pola username, password harus String), lalu **hash password dengan bcrypt** (`salt rounds = 10`).
4. `role` **tidak pernah diambil dari body**. Akun hasil register selalu `user`, supaya orang tidak bisa mendaftar sebagai admin.
5. Username duplikat → `409` (`Username sudah dipakai.` di produksi; di lokal error Mongo `11000` diterjemahkan jadi 409).
6. Respons `201 { _id, username, role }` — hash tidak pernah dikirim balik.

### 4.2 Login (`POST /api/auth/login`)

1. Form `/login` divalidasi klien (username & password wajib).
2. Server mencari user dengan `username` yang di-`trim` dan di-lowercase (jadi `Admin` dan `admin` sama).
3. Password dibandingkan dengan `bcrypt.compare(password, hash)` — bukan dibandingkan sebagai teks.
4. Kalau gagal, pesannya **selalu sama**: "Username atau password salah." Alasannya: supaya penyerang tidak bisa menebak username mana yang terdaftar.
5. Kalau cocok, server membuat token: `jwt.sign({ id, username, role }, JWT_SECRET, { expiresIn })`.
   - Produksi: `2h`. Lokal: `JWT_EXPIRES_IN` atau default `1h`.
6. Respons: `{ token, user }` (produksi) / `{ token }` (lokal).
7. Di frontend (`AuthContext.login`): token disimpan ke `localStorage`, lalu **selalu** memanggil `GET /auth/me` untuk membuktikan token benar-benar diterima server dan mengambil `role` terbaru. Hasilnya disimpan sebagai `auth_user`.
8. Setelah itu user diarahkan ke halaman yang tadi dituju (disimpan di `location.state.dari` saat dialihkan oleh `ProtectedRoute`).

### 4.3 Setiap request setelah login

`src/api/axios.js` memasang **request interceptor**:

```js
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

Jadi tidak ada satu pun halaman yang menulis header token manual.

### 4.4 Kalau token kedaluwarsa / dipalsukan

**Response interceptor** menangkap status `401`:

```js
if (err.response?.status === 401 && localStorage.getItem('token')) {
  localStorage.removeItem('token');
  localStorage.removeItem('auth_user');
  window.location.assign('/login');
}
```

Artinya: token dibersihkan, user dipaksa login ulang. Ini yang diuji dengan mengisi token palsu ke `localStorage` — halaman berikutnya membalas 401, sesi dibersihkan, kembali ke `/login`.

### 4.5 Logout

`logout()` menghapus `token` dan `auth_user` dari `localStorage`, lalu mengosongkan state `user`. Karena JWT bersifat stateless, server tidak perlu diberi tahu — token lama otomatis tidak dipakai lagi oleh klien dan akan kedaluwarsa sendiri.

## 5. Autentikasi vs otorisasi

Dua hal berbeda, dan proyek ini memisahkannya:

| | Pertanyaan | Alat | Status gagal |
|---|---|---|---|
| Autentikasi | "Kamu siapa, token ini valid?" | `verifyToken` / `wajibLogin` | `401` |
| Otorisasi | "Peranmu boleh melakukan ini?" | `hanyaRole('admin')` / `wajibAdmin` | `403` |

Middleware lokal: `middlewares/verifyToken.js` (verifikasi `Authorization: Bearer <token>`, algoritma dikunci `HS256`, membedakan pesan "kedaluwarsa" dan "tidak valid") dan `middlewares/hanyaRole.js` (cek `req.user.role`).

Aturan akses yang berlaku:

| Aksi | Tanpa login | User | Admin |
|---|---|---|---|
| Lihat daftar/detail paket & dapur | ✅ | ✅ | ✅ |
| Register / login | ✅ | — | — |
| Tambah & ubah paket | ❌ 401 | ✅ | ✅ |
| Hapus paket | ❌ 401 | ❌ 403 | ✅ |
| Tambah/ubah/hapus dapur | ❌ 401 | ❌ 403 | ✅ |

`ProtectedRoute` di frontend **hanya untuk kenyamanan** (menyembunyikan halaman). Penjaga sebenarnya tetap server: walaupun seseorang memaksa membuka `/paket/baru`, request `POST` tanpa token tetap ditolak 401.

## 6. Validasi — kenapa tiga lapis

1. **Klien** (`utils/validasi.js`): pesan per field, form tidak dikirim kalau ada error. Tujuannya UX, bukan keamanan — kode klien bisa dimatikan siapa saja.
2. **Server** (`periksaPaket`, `periksaDapur`, pengecekan tipe di login/register): sumber kebenaran. Menolak `400` dengan `{ message, detail: [...] }`, dan `detail` ditampilkan sebagai daftar error di form.
3. **Database** (Mongoose `required`, `enum`, `unique`, `min`): jaring terakhir supaya data rusak tidak pernah tersimpan, termasuk kalau ada jalur tulis lain di masa depan.

Contoh aturan: `kodePaket` 3–15 karakter `[A-Z0-9-]`, unik; `nama` minimal 3 karakter; `hargaPerPorsi` angka ≥ 0; `jenis` hanya tiga nilai; `menu.utama` & `menu.penutup` wajib; `dapurId` harus menunjuk dapur yang ada.

Validasi server juga mengecek **tipe**, bukan hanya isi. Contoh di login: `typeof username !== 'string'` ditolak, sehingga payload seperti `{"username": {"$ne": null}}` tidak bisa masuk ke kueri Mongo (pencegahan NoSQL injection).

## 7. Endpoint API

### Produksi (satu function, prefix `/api`)

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| POST | `/api/auth/register` | publik | daftar akun (role `user`) |
| POST | `/api/auth/login` | publik | balas `{ token, user }` |
| GET | `/api/auth/me` | login | data dari token |
| GET | `/api/paket-katering` | publik | `?jenis=` filter, `?sort=nama\|hargaPerPorsi\|createdAt` |
| GET | `/api/paket-katering/:id` | publik | detail + dapur ter-populate |
| POST | `/api/paket-katering` | login | buat paket |
| PUT | `/api/paket-katering/:id` | login | ubah paket |
| DELETE | `/api/paket-katering/:id` | admin | hapus paket |
| GET | `/api/dapur` | publik | daftar dapur |
| GET | `/api/dapur/:id` | publik | detail dapur |
| POST/PUT | `/api/dapur` , `/api/dapur/:id` | admin | tambah/ubah dapur |
| DELETE | `/api/dapur/:id` | admin | hapus, ditolak `409` kalau masih dipakai paket |

Kode status: `200` OK, `201` dibuat, `400` validasi, `401` belum/gagal login, `403` role salah, `404` tidak ada, `409` konflik (kode/username sudah dipakai), `500` error server.

### Backend lokal

Sama, ditambah `GET /users` dan `PATCH /users/:id/role` (khusus admin) — endpoint ini belum dipakai frontend dan belum ada di versi produksi.

## 8. Halaman frontend

| Rute | Halaman | Akses |
|---|---|---|
| `/` | Daftar paket + filter jenis + urutkan | publik |
| `/paket/:id` | Detail paket, tombol Hapus (admin) | publik |
| `/paket/baru`, `/paket/:id/ubah` | Form paket (tambah/ubah) | login |
| `/dapur` | Tabel dapur (kode, nama, alamat) | publik |
| `/dapur/baru`, `/dapur/:id/ubah` | Form dapur | admin |
| `/login`, `/register` | Form auth | publik |
| `/404` dan `*` | Halaman tidak ditemukan | publik |

Detail teknis frontend:
- `react-router-dom` untuk routing; `ProtectedRoute` memakai `<Outlet />` + `<Navigate />`.
- Semua halaman memuat `<Navbar />` yang selalu menampilkan **NPM 2428240089**, status login (`username` + `ADMIN`/`USER`), dan tombol Keluar.
- Pesan sukses tidak memakai library notifikasi. Setelah simpan/hapus, halaman tujuan dinavigasi dengan `navigate(path, { state: { pesan } })`, lalu dibaca `useLocation()` dan ditampilkan sekali.
- Styling satu file `src/index.css`, mobile-first, media query ≤640px (nav membungkus, tabel bisa digeser).
- `vite.config.js` memakai `server.port = 5173` + `strictPort: true`, supaya alamatnya pasti sama dengan `CORS_ORIGIN` di backend.

## 9. Peta fitur ke penilaian

**Kuis 2 — Vite & React dasar**
- Proyek Vite + React, `npm run dev` / `npm run build`.
- Komponen terpisah: `Navbar`, `Status`, halaman per rute.
- Routing `react-router-dom`, termasuk halaman 404.
- Layout responsif dan badge NPM di setiap halaman.

**Kuis 3 — Form & validasi**
- Controlled form (`useState`) untuk paket dan dapur, termasuk nested state `menu.{utama,penutup}` dan `alamat.{jalan,kota,provinsi}`.
- Validasi per field dengan pesan spesifik, error dari server (`detail[]`) ikut ditampilkan.
- Mode tambah dan ubah memakai komponen form yang sama (data lama diisikan lebih dulu).
- Register: konfirmasi password dan aturan username/password.

**Tugas 4 — Axios & JWT**
- Instance axios dengan `baseURL` dari env, request interceptor menempelkan `Bearer token`.
- Login menyimpan token, `logout` membersihkannya, `401` otomatis mengeluarkan sesi.
- CRUD ke API terlindungi: buat/ubah paket butuh login, hapus butuh admin.
- Perbedaan perlakuan 401 (belum login) dan 403 (role salah) benar-benar diterapkan di server.

## 10. Keputusan teknis & alasannya

| Keputusan | Alasan |
|---|---|
| JWT, bukan session | Serverless tidak punya memori bersama antar-instance; JWT stateless, diverifikasi dengan secret. |
| bcrypt (cost 10), bukan MD5/SHA | Hash cepat mudah di-brute force; bcrypt punya salt otomatis dan sengaja lambat. |
| `password: select:false` | Hash tidak pernah ikut terkirim pada query biasa; harus diminta eksplisit. |
| Respons login produksi menyertakan `user`, tapi frontend tetap memanggil `/auth/me` | Supaya `role` selalu berasal dari token yang benar-benar valid, bukan dari data lama di browser. |
| `dapurId` disimpan sebagai id, dikirim sebagai objek | Normalisasi di database, kemudahan di UI (`paket.dapurId.nama`). |
| Validasi di klien dan server | Klien untuk UX, server untuk keamanan. |
| Axios interceptor | Satu tempat untuk token dan penanganan 401, tidak diulang di tiap halaman. |
| Vercel Blob di produksi | Tanpa akun DB eksternal, satu URL, tanpa CORS; cukup untuk skala tugas. |
| `.vercelignore` + `VITE_API_URL=/api` | `.env` lokal berisi `localhost:3000`; kalau ikut terunggah, Vite membakarnya ke bundle produksi dan aplikasi gagal memuat data. |

## 11. Batasan (jujur, lebih baik disebut sendiri)

1. **Penyimpanan produksi satu dokumen JSON** — baca-ubah-tulis tanpa lock. Dua penulisan bersamaan bisa saling menimpa. Untuk data besar/ramai harus pindah ke MongoDB Atlas/Postgres.
2. **Tanpa pagination** — daftar paket diambil semua. Wajar untuk puluhan data, bukan ribuan.
3. **Token di `localStorage`** — rentan kalau ada XSS. Praktik produksi yang lebih kuat: cookie `HttpOnly` + `SameSite` + proteksi CSRF.
4. **Tanpa refresh token** — sesi berakhir saat token kedaluwarsa (1–2 jam), user harus login ulang.
5. **Tanpa blacklist token** — logout hanya menghapus token di klien; token yang sudah bocor tetap valid sampai kedaluwarsa.
6. **Endpoint `/users` (admin) hanya ada di backend lokal**, belum diporting ke versi produksi.
7. **Data produksi dan lokal terpisah** — bukan dua tampilan dari database yang sama.

## 12. Pertanyaan dosen yang mungkin muncul + jawaban singkat

**1. Ada collection/tabel apa saja?**
Tiga: `users` (akun + role), `dapurs` (dapur penyedia + alamat), `paketkaterings` (paket menu + harga + `dapurId`). Relasi satu-ke-banyak dari dapur ke paket.

**2. Kenapa pakai JWT, bukan session?**
Karena backend produksi berjalan sebagai serverless function yang bisa hidup/mati dan tidak berbagi memori. Session butuh penyimpanan bersama; JWT cukup ditandatangani dan diverifikasi dengan `JWT_SECRET`, tanpa state di server.

**3. Di mana token disimpan? Aman?**
Di `localStorage`, dikirim sebagai `Authorization: Bearer`. Cukup untuk tugas, tapi bukan yang paling aman: kalau ada XSS, token bisa dicuri. Alternatif produksi: cookie `HttpOnly` + `SameSite`.

**4. Apa bedanya 401 dan 403?**
401 = identitas belum terbukti (token tidak ada/kedaluwarsa/tidak valid). 403 = identitas jelas, tapi perannya tidak boleh (user mencoba menghapus paket).

**5. Kenapa password di-hash, dan kenapa bcrypt?**
Supaya kebocoran database tidak langsung membocorkan password. bcrypt menambahkan salt per password dan lambat secara sengaja, sehingga serangan brute force menjadi mahal.

**6. Bagaimana mencegah user mendaftar sebagai admin?**
Field `role` diabaikan saat register; server selalu menetapkan `user`. Role hanya bisa diubah lewat endpoint admin (`PATCH /users/:id/role`, ada di backend lokal).

**7. Kenapa validasi dilakukan dua kali (klien dan server)?**
Validasi klien hanya untuk kenyamanan dan bisa dilewati; validasi server adalah yang mengikat karena semua request bisa dikirim langsung lewat Postman/curl.

**8. Apa itu middleware? Sebutkan yang dipakai.**
Fungsi yang dijalankan sebelum handler. Di proyek ini: `verifyToken` (autentikasi), `hanyaRole`/`wajibAdmin` (otorisasi), `express.json()` (parsing body), `cors`, `notFoundHandler`, `errorHandler`.

**9. Kenapa `dapurId` disimpan sebagai id, bukan nama dapur?**
Normalisasi. Nama/alamat dapur cukup satu tempat; paket hanya menyimpan referensi. Saat dibaca, backend meng-`populate` sehingga frontend tetap menerima objek dapur.

**10. Bagaimana alur tambah paket dari klik sampai data tersimpan?**
Form → validasi klien → `POST /api/paket-katering` + Bearer token → `verifyToken` → validasi server → simpan → `201` → frontend `navigate('/paket/:id', { state: { pesan: 'Paket baru dibuat.' } })` → pesan tampil di halaman detail.

**11. Apa fungsi interceptor axios?**
Request interceptor menempelkan token ke setiap request; response interceptor menangani 401 dengan menghapus sesi dan mengarahkan ke `/login`.

**12. Bagaimana aplikasi tahu token kedaluwarsa?**
`jwt.verify` melempar `TokenExpiredError` → middleware membalas 401 → response interceptor membersihkan `localStorage` dan redirect.

**13. Kenapa produksi tidak memakai MongoDB?**
Vercel tidak menyediakan MongoDB lokal dan `mongodb://localhost` tidak bisa diakses dari function. Pilihannya MongoDB Atlas (butuh akun & koneksi eksternal) atau penyimpanan Blob. Untuk tugas, Blob dipilih supaya satu URL tanpa layanan tambahan. Konsekuensinya disebut di bagian batasan.

**14. Kalau datanya besar, apa yang diubah?**
Pindahkan `api/_store.js` ke driver database (MongoDB Atlas/Postgres), tetap dengan bentuk respons yang sama; frontend tidak perlu berubah karena hanya berbicara dengan `/api`.

**15. Kenapa dua rewrite di `vercel.json`?**
`/api/(.*)` → `/api/index` supaya semua path API masuk ke function Express; sisanya → `/index.html` supaya rute SPA seperti `/paket/p5` tetap terbuka saat di-refresh langsung (bukan 404 dari server).

**16. Kenapa ada `api/package.json` isinya `{"type":"commonjs"}`?**
Root `package.json` memakai `"type":"module"` untuk Vite. Tanpa penanda ini, `require()` di folder `api/` dianggap ESM dan function gagal.

**17. Kenapa `.env` tidak ikut repo?**
Berisi konfigurasi lokal dan rahasia. Repo hanya memuat `.env.example`. Di produksi nilai diambil dari Environment Variables Vercel (`JWT_SECRET`, `ADMIN_PASSWORD`, `VITE_API_URL`, `BLOB_READ_WRITE_TOKEN`).

**18. Kenapa `CORS_ORIGIN` hanya ada di lokal?**
Lokal frontend (`:5173`) dan backend (`:3000`) beda origin, jadi perlu CORS. Di produksi keduanya satu domain (`/api`), jadi tidak ada preflight lintas origin.

**19. Apa kelemahan proyek ini?**
Sebut bagian 11: penyimpanan JSON tanpa lock, tanpa pagination, token di localStorage, tanpa refresh token/blacklist, data produksi terpisah dari lokal, endpoint `/users` belum ada di produksi.

**20. Apakah fitur admin benar-benar aman, bukan hanya tombol disembunyikan?**
Ya. Tombol hanya disembunyikan di UI, tapi server memeriksa `role` di token pada setiap `DELETE` dan setiap tulis dapur; percobaan dari user biasa menghasilkan `403` (sudah diuji di produksi).

## 13. Skenario demo 3 menit

1. Buka `/` — tunjukkan daftar paket, filter jenis, urutkan harga, badge NPM.
2. Buka detail satu paket — tunjukkan menu, harga, dapur penyedia, alamat.
3. Login sebagai user biasa → buka form paket → isi salah (kode kosong, harga negatif) → tunjukkan pesan validasi per field → simpan satu paket → notifikasi "Paket baru dibuat".
4. Coba hapus paket sebagai user → tunjukkan tombol tidak ada **dan** `403` kalau dipaksa lewat API.
5. Logout → login `admin` → hapus paket tersebut → notifikasi hapus, daftar berkurang.
6. Buka `/dapur/baru` (khusus admin) → isi alamat lengkap → simpan → muncul di tabel.
7. Tempel token palsu di `localStorage` → buka halaman → otomatis kembali ke `/login` (bukti 401 ditangani).
8. Tutup dengan arsitektur satu URL: statis + `/api` + Blob.

## 14. File yang bisa ditunjukkan kalau ditanya "mananya?"

- Login & token: `src/auth/AuthContext.jsx`, `src/api/axios.js`, `src/auth/ProtectedRoute.jsx`
- Validasi: `src/utils/validasi.js`
- API & middleware: `api/index.js`, `api/_auth.js` (produksi) / `middlewares/verifyToken.js`, `middlewares/hanyaRole.js` (lokal)
- Model/collection: `models/userModel.js`, `models/dapur.js`, `models/paketKatering.js`
- Penyimpanan produksi: `api/_store.js`
- Konfigurasi deploy: `vercel.json`, `.vercelignore`