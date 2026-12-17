import { Link } from 'react-router-dom';

export default function TidakDitemukan() {
  return (
    <section className="sempit">
      <h1>Halaman tidak ditemukan</h1>
      <p className="ket">Alamat yang dibuka tidak ada di aplikasi ini.</p>
      <Link to="/" className="tombol tombol-utama">
        Kembali ke daftar paket
      </Link>
    </section>
  );
}
