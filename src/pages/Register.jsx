import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { validasiRegister } from '../utils/validasi.js';

const AWAL = { username: '', password: '', konfirmasi: '' };

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState(AWAL);
  const [errors, setErrors] = useState({});
  const [galat, setGalat] = useState('');
  const [memproses, setMemproses] = useState(false);

  const ubah = (e) => {
    const { name, value } = e.target;
    const berikut = { ...form, [name]: value };
    setForm(berikut);
    if (Object.keys(errors).length) setErrors(validasiRegister(berikut));
  };

  async function kirim(e) {
    e.preventDefault();
    const salah = validasiRegister(form);
    setErrors(salah);
    if (Object.keys(salah).length) return;

    setMemproses(true);
    setGalat('');
    try {
      await api.post('/auth/register', {
        username: form.username,
        password: form.password,
      });
      navigate('/login', {
        replace: true,
        state: { pesan: 'Akun dibuat. Silakan masuk dengan akun baru.' },
      });
    } catch (err) {
      const data = err.response?.data;
      setGalat(data?.detail?.join(' ') || data?.message || 'Pendaftaran gagal. Coba lagi.');
    } finally {
      setMemproses(false);
    }
  }

  return (
    <section className="sempit">
      <h1>Daftar akun</h1>
      <p className="ket">Akun baru otomatis berperan user; penghapusan data hanya untuk admin.</p>

      <form onSubmit={kirim} noValidate>
        <label htmlFor="username">Username</label>
        <input
          id="username"
          name="username"
          value={form.username}
          onChange={ubah}
          autoComplete="username"
          aria-invalid={Boolean(errors.username)}
        />
        {errors.username && <p className="salah">{errors.username}</p>}

        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          value={form.password}
          onChange={ubah}
          autoComplete="new-password"
          aria-invalid={Boolean(errors.password)}
        />
        {errors.password && <p className="salah">{errors.password}</p>}

        <label htmlFor="konfirmasi">Ulangi password</label>
        <input
          id="konfirmasi"
          name="konfirmasi"
          type="password"
          value={form.konfirmasi}
          onChange={ubah}
          autoComplete="new-password"
          aria-invalid={Boolean(errors.konfirmasi)}
        />
        {errors.konfirmasi && <p className="salah">{errors.konfirmasi}</p>}

        {galat && (
          <p className="status status-galat" role="alert">
            {galat}
          </p>
        )}

        <button type="submit" className="tombol tombol-utama lebar" disabled={memproses}>
          {memproses ? 'Menyimpan…' : 'Buat akun'}
        </button>
      </form>

      <p className="ket">
        Sudah punya akun? <Link to="/login">Masuk</Link>.
      </p>
    </section>
  );
}
