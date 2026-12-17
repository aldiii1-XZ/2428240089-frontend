import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../auth/AuthContext.jsx';
import { Galat, Kosong, Memuat } from '../components/Status.jsx';

export default function DaftarDapur() {
  const { user } = useAuth();
  const location = useLocation();
  const [data, setData] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState('');
  const [pesan, setPesan] = useState(location.state?.pesan || '');

  useEffect(() => {
    let masihDipakai = true;
    api
      .get('/dapur')
      .then(({ data: hasil }) => {
        if (masihDipakai) setData(hasil);
      })
      .catch((err) => {
        if (masihDipakai) setGalat(err.response?.data?.message || 'Gagal memuat dapur.');
      })
      .finally(() => {
        if (masihDipakai) setMemuat(false);
      });
    return () => {
      masihDipakai = false;
    };
  }, []);

  async function hapus(dapur) {
    const yakin = window.confirm(`Hapus dapur ${dapur.nama}? Paket yang memakainya akan error.`);
    if (!yakin) return;
    try {
      await api.delete(`/dapur/${dapur._id}`);
      setData((lama) => lama.filter((d) => d._id !== dapur._id));
      setPesan(`Dapur ${dapur.nama} dihapus.`);
    } catch (err) {
      setGalat(err.response?.data?.message || 'Gagal menghapus dapur.');
    }
  }

  return (
    <section>
      <div className="kepala">
        <div>
          <h1>Dapur</h1>
          <p className="ket">Dapur adalah penyedia yang dirujuk setiap paket katering.</p>
        </div>
        {user?.role === 'admin' && (
          <Link to="/dapur/baru" className="tombol tombol-utama">
            Tambah dapur
          </Link>
        )}
      </div>

      {pesan && <p className="notif">{pesan}</p>}
      {memuat && <Memuat />}
      {!memuat && galat && <Galat pesan={galat} />}
      {!memuat && !galat && data.length === 0 && (
        <Kosong judul="Belum ada dapur terdaftar." anak="Admin dapat menambah dapur baru." />
      )}

      {!memuat && !galat && data.length > 0 && (
        <div className="tabel-bungkus">
          <table className="tabel">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Nama</th>
                <th>Kota</th>
                <th>Jalan</th>
                {user?.role === 'admin' && <th>Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d._id}>
                  <td className="mono">{d.kode}</td>
                  <td>{d.nama}</td>
                  <td>{d.alamat?.kota || '—'}</td>
                  <td>{d.alamat?.jalan || '—'}</td>
                  {user?.role === 'admin' && (
                    <td className="aksi-sel">
                      <Link to={`/dapur/${d._id}/ubah`} className="tombol tombol-garis kecil">
                        Ubah
                      </Link>
                      <button
                        type="button"
                        className="tombol tombol-bahaya kecil"
                        onClick={() => hapus(d)}
                      >
                        Hapus
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
