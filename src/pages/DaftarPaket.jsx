import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../auth/AuthContext.jsx';
import { Galat, Kosong, Memuat } from '../components/Status.jsx';
import { rupiah } from '../utils/format.js';

const JENIS = [
  { nilai: '', label: 'Semua jenis' },
  { nilai: 'prasmanan', label: 'Prasmanan' },
  { nilai: 'nasi_kotak', label: 'Nasi kotak' },
  { nilai: 'tumpeng', label: 'Tumpeng' },
];

export default function DaftarPaket() {
  const { user } = useAuth();
  const location = useLocation();
  const [data, setData] = useState([]);
  const [jenis, setJenis] = useState('');
  const [sort, setSort] = useState('nama');
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState('');
  const [pesan, setPesan] = useState(location.state?.pesan || '');

  useEffect(() => {
    let masihDipakai = true;
    setMemuat(true);
    setGalat('');

    api
      .get('/paket-katering', { params: { jenis: jenis || undefined, sort } })
      .then(({ data: hasil }) => {
        if (masihDipakai) setData(hasil);
      })
      .catch((err) => {
        if (masihDipakai) setGalat(err.response?.data?.message || 'Gagal memuat paket.');
      })
      .finally(() => {
        if (masihDipakai) setMemuat(false);
      });

    return () => {
      masihDipakai = false;
    };
  }, [jenis, sort]);

  async function hapus(paket) {
    const yakin = window.confirm(`Hapus paket ${paket.nama}? Tindakan ini tidak bisa dibatalkan.`);
    if (!yakin) return;

    try {
      await api.delete(`/paket-katering/${paket._id}`);
      setData((lama) => lama.filter((p) => p._id !== paket._id));
      setPesan(`Paket ${paket.nama} dihapus.`);
    } catch (err) {
      setGalat(err.response?.data?.message || 'Gagal menghapus paket.');
    }
  }

  return (
    <section>
      <div className="kepala">
        <div>
          <h1>Paket katering</h1>
          <p className="ket">Pilih paket untuk melihat rincian menu dan dapur penyedianya.</p>
        </div>
        {user && (
          <Link to="/paket/baru" className="tombol tombol-utama">
            Tambah paket
          </Link>
        )}
      </div>

      {pesan && <p className="notif">{pesan}</p>}

      <div className="alat">
        <label>
          Jenis
          <select value={jenis} onChange={(e) => setJenis(e.target.value)}>
            {JENIS.map((j) => (
              <option key={j.nilai} value={j.nilai}>
                {j.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Urutkan
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="nama">Nama</option>
            <option value="hargaPerPorsi">Harga termurah</option>
            <option value="createdAt">Terbaru</option>
          </select>
        </label>
      </div>

      {memuat && <Memuat />}
      {!memuat && galat && <Galat pesan={galat} />}
      {!memuat && !galat && data.length === 0 && (
        <Kosong
          judul="Belum ada paket pada filter ini."
          anak="Ubah jenis, atau tambah paket baru bila Anda sudah masuk."
        />
      )}

      {!memuat && !galat && data.length > 0 && (
        <ul className="daftar-paket">
          {data.map((paket) => (
            <li key={paket._id} className="kartu">
              <div className="kartu-atas">
                <span className="kode">{paket.kodePaket}</span>
                <span className="jenis">{paket.jenis.replace('_', ' ')}</span>
              </div>
              <h2>
                <Link to={`/paket/${paket._id}`}>{paket.nama}</Link>
              </h2>
              <p className="harga">{rupiah(paket.hargaPerPorsi)} / porsi</p>
              <p className="ket">
                {paket.menu?.utama} · {paket.menu?.penutup}
              </p>
              <p className="ket">Dapur: {paket.dapurId?.nama || '—'}</p>
              {user?.role === 'admin' && (
                <button
                  type="button"
                  className="tombol tombol-bahaya"
                  onClick={() => hapus(paket)}
                >
                  Hapus
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
