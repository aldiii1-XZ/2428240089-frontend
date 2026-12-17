import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function keluar() {
    logout();
    navigate('/login');
  }

  return (
    <header className="nav">
      <div className="nav-kiri">
        <NavLink to="/" className="nav-merek">
          Katering
        </NavLink>
        <nav className="nav-tautan">
          <NavLink to="/" end>
            Paket
          </NavLink>
          <NavLink to="/dapur">Dapur</NavLink>
        </nav>
      </div>

      <div className="nav-kanan">
        {/* NPM ditampilkan di setiap halaman agar ikut terlihat pada screenshot. */}
        <span className="npm">NPM 2428240089</span>
        {user ? (
          <>
            <span className="pengguna">
              {user.username}
              <span className={`role role-${user.role}`}>{user.role}</span>
            </span>
            <button type="button" className="tombol tombol-garis" onClick={keluar}>
              Keluar
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" className="nav-masuk">
              Masuk
            </NavLink>
            <NavLink to="/register" className="tombol tombol-utama">
              Daftar
            </NavLink>
          </>
        )}
      </div>
    </header>
  );
}
