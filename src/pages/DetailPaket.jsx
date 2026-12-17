import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../auth/AuthContext.jsx';
import { Galat, Memuat } from '../components/Status.jsx';
import { rupiah, tanggal } from '../utils/format.js';

export default function DetailPaket() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [paket, setPaket] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState('');

  useEffect(() => {
    let masihDipakai = true;
    api
      .get(`/paket-katering/${id}`)
      .then(({ data }) => {
        if (masihDipakai) setPaket(data);
      })
      .catch((err) => {
        if (masihDipakai) setGalat(err.response?.data?.message || 'Paket tidak ditemukan.');
      })
      .finally(() => {
        if (masihDipakai) setMemuat(false);
      });
    return () => {
      masihDipakai = false;
    };
  }, [id]);

  async function hapus() {
    if (!window.confirm(`Hapus paket ${paket.nama}?`)) return;
    try {
      await api.delete(`/paket-katering/${id}`);
      navigate('/', { replace: true, state: { pesan: `Paket ${paket.nama} dihapus.` } });
    } catch (err) {
      setGalat(err.response?.data?.message || 'Gagal menghapus paket.');
    }
  }

  if (memuat) return <Memuat />;
  if (galat) return <Galat pesan={galat} />;
  if (!paket) return null;

  return (
    <section className="sempit">
      <p className="remah">
        <Link to="/">Paket</Link> / {paket.kodePaket}
      </p>
      {location.state?.pesan && <p className="notif">{location.state.pesan}</p>}
      <h1>{paket.nama}</h1>
      <p className="harga besar">{rupiah(paket.hargaPerPorsi)} / porsi</p>

      <dl className="rincian">
        <dt>Jenis</dt>
        <dd>{paket.jenis.replace('_', ' ')}</dd>
        <dt>Menu utama</dt>
        <dd>{paket.menu?.utama}</dd>
        <dt>Menu penutup</dt>
        <dd>{paket.menu?.penutup}</dd>
        <dt>Dapur</dt>
        <dd>{paket.dapurId ? `${paket.dapurId.nama} (${paket.dapurId.kode})` : '—'}</dd>
        <dt>Dibuat</dt>
        <dd>{tanggal(paket.createdAt)}</dd>
      </dl>

      {user && (
        <div className="aksi">
          <Link to={`/paket/${paket._id}/ubah`} className="tombol tombol-garis">
            Ubah
          </Link>
          {user.role === 'admin' && (
            <button type="button" className="tombol tombol-bahaya" onClick={hapus}>
              Hapus
            </button>
          )}
        </div>
      )}
    </section>
  );
}
