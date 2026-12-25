import { alamat } from '../lib/alamat';
import type { Cafe } from '../data/tipe';
import { esc } from '../lib/html';
import { kakiHalaman } from './kaki';

export type Halaman = 'beranda' | 'meja' | 'menu' | 'info';

/** Mengganti isi body dengan kerangka situs, lalu mengembalikan <main> yang masih kosong. */
export function pasangKerangka(aktif: Halaman, c: Cafe): HTMLElement {
  const tautan = (href: string, teks: string, halaman?: Halaman, kelas = '') =>
    `<a href="${alamat(href)}"${kelas && ` class="${kelas}"`}${halaman === aktif ? ' aria-current="page"' : ''}>${esc(teks)}</a>`;

  document.body.innerHTML = '<a class="lompat" href="#isi">Langsung ke isi</a>'
    + '<header class="kepala"><nav aria-label="Utama">'
    + tautan('/', c.nama, 'beranda', 'merek')
    + tautan('/#tur', 'Tur')
    + tautan('/meja/', 'Cari meja', 'meja')
    + tautan('/menu/', 'Menu', 'menu')
    + tautan('/info/', 'Info', 'info')
    + `</nav><p class="status">${esc(c.status)}</p></header>`
    + '<main id="isi" tabindex="-1"></main>' + kakiHalaman(c);
  const judul = { beranda: '', meja: 'Cari meja', menu: 'Menu', info: 'Info' }[aktif];
  document.title = judul ? `${judul} | ${c.nama}` : c.nama;
  return document.querySelector('main')!;
}
