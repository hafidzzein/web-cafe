import type { Meja } from '../data/tipe';
import { alamat } from '../lib/alamat';
import { jumlahKursi, NAMA_ZONA } from '../lib/meja';
import { kartuMeja } from './kartuMeja';

/** Urutannya seperti badan orang yang duduk: kiri, depan, kanan. */
const ARAH = [['kiri', 'Kiri'], ['depan', 'Depan'], ['kanan', 'Kanan'], ['belakang', 'Belakang'], ['bawah', 'Bawah']];

export const letakKursi = (m: Meja, kursi: number): string =>
  `${jumlahKursi(m) > 1 ? `Kursi ${kursi + 1} dari ${jumlahKursi(m)}, ` : ''}${NAMA_ZONA[m.zona]}, lantai ${m.lantai}`;

/** Kartu di ruang 3D saat pengunjung duduk di sebuah meja. */
export function kartuDuduk(m: Meja, kursi: number): string {
  const [judul, isi] = kartuMeja(m, true).split(/(?=<dl>)/);
  return `<p class="duduk-di">Kamu duduk di</p>${judul}<p class="letak-kursi" data-letak role="status">${letakKursi(m, kursi)}</p>`
    + '<div class="arah-pandang" role="group" aria-label="Lihat ke arah">'
    + ARAH.map(([a, teks]) => `<button type="button" data-arah="${a}" aria-pressed="${a === 'depan'}">${teks}</button>`).join('') + '</div>'
    + '<p class="petunjuk-pandang">Geser gambar <span>atau pakai tombol panah </span>untuk melihat sekeliling.</p>'
    + '<p class="aksi"><button type="button" class="tombol" data-tutup>Kembali ke tur</button>'
    + (jumlahKursi(m) > 1 ? '<button type="button" class="tombol tombol-garis" data-kursi>Pindah kursi</button>' : '') + '</p>'
    + `<details><summary>Detail meja</summary>${isi}`
    + `<p><a href="${alamat(`/meja/?${m.lantai === 2 ? 'lantai=2&' : ''}meja=${m.id}`)}">Lihat di denah</a></p></details>`;
}
