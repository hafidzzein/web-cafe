import type { Cahaya, Meja } from '../data/tipe';
import { esc } from '../lib/html';
import { ATURAN_MEETING, jumlahKursi, NAMA_ZONA, ukuranMeja } from '../lib/meja';

const NAMA_CAHAYA: Record<Cahaya, string> = { terang: 'Terang', sedang: 'Sedang', lampu: 'Lampu' };

export function kartuMeja(m: Meja, cocok: boolean): string {
  const rincian: [string, string][] = [
    ['Zona', NAMA_ZONA[m.zona]],
    ['Kursi', String(jumlahKursi(m)) + (m.sofa ? ` (${m.kursi[m.sofa]} di sofa)` : '')],
    ['Colokan', m.colokan > 0 ? String(m.colokan) + (m.sofa ? ', di tengah meja' : '') : 'Tidak ada'],
    ['Ukuran meja', ukuranMeja(m)],
    ['Jenis kursi', m.jenisKursi],
    ['Cahaya', NAMA_CAHAYA[m.cahaya]],
    ['Aturan meeting', ATURAN_MEETING[m.zona]],
  ];
  return `<h2>Meja ${m.id}${m.contoh ? ' <span class="label-contoh">Contoh</span>' : ''}</h2>`
    + (cocok ? '' : '<p class="tidak-cocok">Meja ini tidak cocok dengan filter</p>')
    + `<dl>${rincian.map(([nama, isi]) => `<dt>${nama}</dt><dd>${esc(isi)}</dd>`).join('')}</dl>`;
}
