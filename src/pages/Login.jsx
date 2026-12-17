import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { validasiLogin } from '../utils/validasi.js';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: '', password: '' });
  const [errors, setErrors] = useState({});
  const [galat, setGalat] = useState('');
  const [memproses, setMemproses] = useState(false);

  const ubah = (e) => {
    const { name, value } = e.target;
    const berikut = { ...form, [name]: value };
    setForm(berikut);
    if (errors[name]) setErrors(validasiLogin(berikut));
  };

  async function kirim(e) {
    e.preventDefault();
    const salah = validasiLogin(form);
    setErrors(salah);
    if (Object.keys(salah).length) return;

    setMemproses(true);
    setGalat('');
    try {
      await login(form.username, form.password);
      navigate(location.state?.dari || '/', { replace: true });
    } catch (err) {
      setGalat(err.response?.data?.message || 'Tidak bisa masuk. Coba lagi.');
    } finally {
      setMemproses(false);
    }
  }

  return (
    <section className="sempit">
      <h1>Masuk</h1>
      <p className="ket">Gunakan akun yang sudah terdaftar untuk mengelola data.</p>

      {location.state?.pesan && <p className="notif">{location.state.pesan}</p>}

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
          autoComplete="current-password"
          aria-invalid={Boolean(errors.password)}
        />
        {errors.password && <p className="salah">{errors.password}</p>}

        {galat && (
          <p className="status status-galat" role="alert">
            {galat}
          </p>
        )}

        <button type="submit" className="tombol tombol-utama lebar" disabled={memproses}>
          {memproses ? 'Memeriksa…' : 'Masuk'}
        </button>
      </form>

      <p className="ket">
        Belum punya akun? <Link to="/register">Daftar di sini</Link>.
      </p>
    </section>
  );
}
