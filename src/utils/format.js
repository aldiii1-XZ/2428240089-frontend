export const rupiah = (angka) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(angka) || 0);

export const tanggal = (nilai) =>
  nilai ? new Date(nilai).toLocaleDateString('id-ID', { dateStyle: 'medium' }) : '-';
