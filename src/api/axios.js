import axios from 'axios';

// Alamat API diambil dari .env (VITE_API_URL), bukan ditulis langsung di kode.
const api = axios.create({
  // Produksi: /api (serverless di domain yang sama). Lokal: dari .env.
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

// Setiap request otomatis membawa token yang tersimpan setelah login.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Token kedaluwarsa / tidak valid: bersihkan sesi lalu kembali ke halaman login.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const ditolak = err.response?.status === 401;
    if (ditolak && localStorage.getItem('token')) {
      localStorage.removeItem('token');
      localStorage.removeItem('auth_user');
      window.location.assign('/login');
    }
    return Promise.reject(err);
  },
);

export default api;
