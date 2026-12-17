import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './auth/ProtectedRoute.jsx';
import DaftarPaket from './pages/DaftarPaket.jsx';
import DetailPaket from './pages/DetailPaket.jsx';
import FormPaket from './pages/FormPaket.jsx';
import DaftarDapur from './pages/DaftarDapur.jsx';
import FormDapur from './pages/FormDapur.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import TidakDitemukan from './pages/TidakDitemukan.jsx';

export default function App() {
  return (
    <div className="app">
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<DaftarPaket />} />
          <Route path="/paket/:id" element={<DetailPaket />} />
          <Route path="/dapur" element={<DaftarDapur />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/paket/baru" element={<FormPaket />} />
            <Route path="/paket/:id/ubah" element={<FormPaket />} />
          </Route>

          <Route element={<ProtectedRoute role="admin" />}>
            <Route path="/dapur/baru" element={<FormDapur />} />
            <Route path="/dapur/:id/ubah" element={<FormDapur />} />
          </Route>

          <Route path="/404" element={<TidakDitemukan />} />
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Routes>
      </main>
      <footer className="footer">Praktikum PAW II — 2428240089</footer>
    </div>
  );
}
