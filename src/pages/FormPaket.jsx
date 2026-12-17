import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import { Galat, Memuat } from '../components/Status.jsx';
import { validasiPaket } from '../utils/validasi.js';

const KOSONG = {
  kodePaket: '',
  nama: '',
  hargaPerPorsi: '',
  jenis: 'prasmanan',
  menu: { utama: '', penutup: '' },
  dapurId: '',
};

export default function FormPaket() {
  const { id } = useParams();
  const ubahMode = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(KOSONG);
  const [dapur, setDapur] = useState([]);
  const [errors, setErrors] = useState({});
  const [galat, setGalat] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [memproses, setMemproses] = useState(false);

  useEffect(() => {
    let masihDipakai = true;

    async function muat() {
      try {
        const daftarDapur = await api.get('/dapur');
        if (!masihDipakai) return;
        setDapur(daftarDapur.data);

        if (ubahMode) {
          const { data } = await api.get(`/paket-katering/${id}`);
          if (!masihDipakai) return;
          setForm({
            kodePaket: data.kodePaket,
            nama: data.nama,
            hargaPerPorsi: String(data.hargaPerPorsi),
            jenis: data.jenis,
            menu: { utama: data.menu?.utama || '', penutup: data.menu?.penutup || '' },
            dapurId: data.dapurId?._id || data.dapurId || '',
          });
        }
      } catch (err) {
        if (masihDipakai) setGalat(err.response?.data?.message || 'Gagal memuat data form.');
      } finally {
        if (masihDipakai) setMemuat(false);
      }
    }

    muat();
    return () => {
      masihDipakai = false;
    };
  }, [id, ubahMode]);

  function periksa(berikut) {
    if (Object.keys(errors).length) setErrors(validasiPaket(berikut));
  }

  function ubah(e) {
    const { name, value } = e.target;
    const berikut = { ...form, [name]: name === 'kodePaket' ? value.toUpperCase() : value };
    setForm(berikut);
    periksa(berikut);
  }

  // State bersarang: menu disimpan sebagai objek, bukan tiga field terpisah.
  function ubahMenu(e) {
    const { name, value } = e.target;
    const berikut = { ...form, menu: { ...form.menu, [name]: value } };
    setForm(berikut);
    periksa(berikut);
  }

  async function kirim(e) {
    e.preventDefault();
    const salah = validasiPaket(form);
    setErrors(salah);
    if (Object.keys(salah).length) return;

    const body = {
      kodePaket: form.kodePaket.trim(),
      nama: form.nama.trim(),
      hargaPerPorsi: Number(form.hargaPerPorsi),
      jenis: form.jenis,
      menu: { utama: form.menu.utama.trim(), penutup: form.menu.penutup.trim() },
      dapurId: form.dapurId,
    };

    setMemproses(true);
    setGalat('');
    try {
      if (ubahMode) {
        await api.put(`/paket-katering/${id}`, body);
        navigate(`/paket/${id}`, { replace: true, state: { pesan: 'Perubahan disimpan.' } });
      } else {
        const { data } = await api.post('/paket-katering', body);
        navigate(`/paket/${data._id}`, { replace: true, state: { pesan: 'Paket baru dibuat.' } });
      }
    } catch (err) {
      const data = err.response?.data;
      setGalat(data?.detail?.join(' ') || data?.message || 'Gagal menyimpan paket.');
    } finally {
      setMemproses(false);
    }
  }

  if (memuat) return <Memuat teks="Menyiapkan form…" />;

  return (
    <section className="sempit">
      <p className="remah">
        <Link to="/">Paket</Link> / {ubahMode ? 'Ubah' : 'Baru'}
      </p>
      <h1>{ubahMode ? 'Ubah paket' : 'Tambah paket'}</h1>
      <p className="ket">Kolom bertanda * wajib diisi dan diperiksa sebelum dikirim.</p>

      <form onSubmit={kirim} noValidate>
        <label htmlFor="kodePaket">Kode paket *</label>
        <input
          id="kodePaket"
          name="kodePaket"
          value={form.kodePaket}
          onChange={ubah}
          placeholder="PKT-01"
          aria-invalid={Boolean(errors.kodePaket)}
        />
        {errors.kodePaket && <p className="salah">{errors.kodePaket}</p>}

        <label htmlFor="nama">Nama paket *</label>
        <input
          id="nama"
          name="nama"
          value={form.nama}
          onChange={ubah}
          aria-invalid={Boolean(errors.nama)}
        />
        {errors.nama && <p className="salah">{errors.nama}</p>}

        <label htmlFor="hargaPerPorsi">Harga per porsi *</label>
        <input
          id="hargaPerPorsi"
          name="hargaPerPorsi"
          type="number"
          min="0"
          step="500"
          value={form.hargaPerPorsi}
          onChange={ubah}
          aria-invalid={Boolean(errors.hargaPerPorsi)}
        />
        {errors.hargaPerPorsi && <p className="salah">{errors.hargaPerPorsi}</p>}

        <label htmlFor="jenis">Jenis *</label>
        <select id="jenis" name="jenis" value={form.jenis} onChange={ubah}>
          <option value="prasmanan">Prasmanan</option>
          <option value="nasi_kotak">Nasi kotak</option>
          <option value="tumpeng">Tumpeng</option>
        </select>

        <fieldset>
          <legend>Menu</legend>
          <label htmlFor="utama">Menu utama *</label>
          <input
            id="utama"
            name="utama"
            value={form.menu.utama}
            onChange={ubahMenu}
            aria-invalid={Boolean(errors['menu.utama'])}
          />
          {errors['menu.utama'] && <p className="salah">{errors['menu.utama']}</p>}

          <label htmlFor="penutup">Menu penutup *</label>
          <input
            id="penutup"
            name="penutup"
            value={form.menu.penutup}
            onChange={ubahMenu}
            aria-invalid={Boolean(errors['menu.penutup'])}
          />
          {errors['menu.penutup'] && <p className="salah">{errors['menu.penutup']}</p>}
        </fieldset>

        <label htmlFor="dapurId">Dapur *</label>
        <select
          id="dapurId"
          name="dapurId"
          value={form.dapurId}
          onChange={ubah}
          aria-invalid={Boolean(errors.dapurId)}
        >
          <option value="">Pilih dapur</option>
          {dapur.map((d) => (
            <option key={d._id} value={d._id}>
              {d.nama} ({d.kode})
            </option>
          ))}
        </select>
        {errors.dapurId && <p className="salah">{errors.dapurId}</p>}

        {galat && <Galat pesan={galat} />}

        <div className="aksi">
          <button type="submit" className="tombol tombol-utama" disabled={memproses}>
            {memproses ? 'Menyimpan…' : 'Simpan'}
          </button>
          <Link to="/" className="tombol tombol-garis">
            Batal
          </Link>
        </div>
      </form>
    </section>
  );
}
