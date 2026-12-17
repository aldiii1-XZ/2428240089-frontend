export function Memuat({ teks = 'Memuat data…' }) {
  return <p className="status">{teks}</p>;
}

export function Galat({ pesan }) {
  return (
    <p className="status status-galat" role="alert">
      {pesan}
    </p>
  );
}

export function Kosong({ judul, anak }) {
  return (
    <div className="kosong">
      <p className="kosong-judul">{judul}</p>
      {anak && <p className="kosong-teks">{anak}</p>}
    </div>
  );
}
