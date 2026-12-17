import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';

// Halaman yang wajib login. Bila role diisi, hanya role itu yang boleh masuk.
export default function ProtectedRoute({ role }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ dari: location.pathname }} replace />;
  }
  if (role && user.role !== role) {
    return <Navigate to="/" state={{ pesan: 'Halaman itu khusus admin.' }} replace />;
  }
  return <Outlet />;
}
