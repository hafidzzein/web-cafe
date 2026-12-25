import type { Cafe } from '../data/tipe';
import { alamat } from '../lib/alamat';
import { esc } from '../lib/html';
import { duaWarna } from '../lib/menu';

/** Kaki halaman, sama di semua halaman. */
export function kakiHalaman(c: Cafe): string {
  const tautan = [['/', 'Beranda'], ['/meja/', 'Cari meja'], ['/menu/', 'Menu'], ['/info/', 'Info']];
  return `<footer class="kaki"><div><p class="kaki-nama">${duaWarna(c.nama)}</p><p class="kaki-status">${esc(c.status)}</p></div>`
    + `<nav aria-label="Kaki halaman">${tautan.map(([h, t]) => `<a href="${alamat(h)}">${t}</a>`).join('')}`
    + c.media.map(m => `<a href="${esc(m.url)}">${esc(m.nama)}</a>`).join('')
    + '<a href="#isi">Kembali ke atas</a></nav></footer>';
}
