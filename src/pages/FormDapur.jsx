import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import { Galat, Memuat } from '../components/Status.jsx';
import { validasiDapur } from '../utils/validasi.js';

// alamat adalah objek bersarang: alamat.jalan, alamat.kota, alamat.provinsi.
const KOSONG = {
  kode: '',
  nama: '',
  alamat: { jalan: '', kota: '', provinsi: '' },
};

export default function FormDapur() {
  const { id } = useParams();
  const ubahMode = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(KOSONG);
  const [errors, setErrors] = useState({});
  const [galat, setGalat] = useState('');
  const [memuat, setMemuat] = useState(ubahMode);
  const [memproses, setMemproses] = useState(false);

  useEffect(() => {
    if (!ubahMode) return undefined;
    let masihDipakai = true;

    api
      .get(`/dapur/${id}`)
      .then(({ data }) => {
        if (!masihDipakai) return;
        setForm({
          kode: data.kode,
          nama: data.nama,
          alamat: {
            jalan: data.alamat?.jalan || '',
            kota: data.alamat?.kota || '',
            provinsi: data.alamat?.provinsi || '',
          },
        });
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
  }, [id, ubahMode]);

  function periksa(berikut) {
    if (Object.keys(errors).length) setErrors(validasiDapur(berikut));
  }

  function ubah(e) {
    const { name, value } = e.target;
    const berikut = { ...form, [name]: name === 'kode' ? value.toUpperCase() : value };
    setForm(berikut);
    periksa(berikut);
  }

  // Memperbarui satu kunci di dalam alamat tanpa menimpa kunci lain.
  function ubahAlamat(e) {
    const { name, value } = e.target;
    const berikut = { ...form, alamat: { ...form.alamat, [name]: value } };
    setForm(berikut);
    periksa(berikut);
  }

  async function kirim(e) {
    e.preventDefault();
    const salah = validasiDapur(form);
    setErrors(salah);
    if (Object.keys(salah).length) return;

    const body = {
      kode: form.kode.trim(),
      nama: form.nama.trim(),
      alamat: {
        jalan: form.alamat.jalan.trim(),
        kota: form.alamat.kota.trim(),
        provinsi: form.alamat.provinsi.trim(),
      },
    };

    setMemproses(true);
    setGalat('');
    try {
      if (ubahMode) {
        await api.put(`/dapur/${id}`, body);
      } else {
        await api.post('/dapur', body);
      }
      navigate('/dapur', {
        replace: true,
        state: { pesan: ubahMode ? 'Perubahan dapur disimpan.' : 'Dapur baru dibuat.' },
      });
    } catch (err) {
      const data = err.response?.data;
      setGalat(data?.detail?.join(' ') || data?.message || 'Gagal menyimpan dapur.');
    } finally {
      setMemproses(false);
    }
  }

  if (memuat) return <Memuat teks="Menyiapkan form…" />;

  return (
    <section className="sempit">
      <p className="remah">
        <Link to="/dapur">Dapur</Link> / {ubahMode ? 'Ubah' : 'Baru'}
      </p>
      <h1>{ubahMode ? 'Ubah dapur' : 'Tambah dapur'}</h1>

      <form onSubmit={kirim} noValidate>
        <label htmlFor="kode">Kode dapur *</label>
        <input
          id="kode"
          name="kode"
          value={form.kode}
          onChange={ubah}
          placeholder="DPR-01"
          aria-invalid={Boolean(errors.kode)}
        />
        {errors.kode && <p className="salah">{errors.kode}</p>}

        <label htmlFor="nama">Nama dapur *</label>
        <input
          id="nama"
          name="nama"
          value={form.nama}
          onChange={ubah}
          aria-invalid={Boolean(errors.nama)}
        />
        {errors.nama && <p className="salah">{errors.nama}</p>}

        <fieldset>
          <legend>Alamat</legend>

          <label htmlFor="jalan">Jalan *</label>
          <input
            id="jalan"
            name="jalan"
            value={form.alamat.jalan}
            onChange={ubahAlamat}
            placeholder="Jl. Merdeka No. 10"
            aria-invalid={Boolean(errors['alamat.jalan'])}
          />
          {errors['alamat.jalan'] && <p className="salah">{errors['alamat.jalan']}</p>}

          <label htmlFor="kota">Kota *</label>
          <input
            id="kota"
            name="kota"
            value={form.alamat.kota}
            onChange={ubahAlamat}
            placeholder="Palembang"
            aria-invalid={Boolean(errors['alamat.kota'])}
          />
          {errors['alamat.kota'] && <p className="salah">{errors['alamat.kota']}</p>}

          <label htmlFor="provinsi">Provinsi</label>
          <input
            id="provinsi"
            name="provinsi"
            value={form.alamat.provinsi}
            onChange={ubahAlamat}
            placeholder="Sumatera Selatan"
          />
        </fieldset>

        {galat && <Galat pesan={galat} />}

        <div className="aksi">
          <button type="submit" className="tombol tombol-utama" disabled={memproses}>
            {memproses ? 'Menyimpan…' : 'Simpan'}
          </button>
          <Link to="/dapur" className="tombol tombol-garis">
            Batal
          </Link>
        </div>
      </form>
    </section>
  );
}
