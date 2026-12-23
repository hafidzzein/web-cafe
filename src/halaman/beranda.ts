import type { Cafe, Denah } from '../data/tipe';
import { esc } from '../lib/html';
import { denahSvg } from '../tampilan/denahSvg';

interface Titik { judul: string; isi: string; tambahan?: string }

const TAUTAN_MEJA = '<a class="tombol" href="/meja/">Cari meja</a>';
const TAUTAN_MENU = '<a class="tombol tombol-garis" href="/menu/">Lihat menu</a>';
const AKSI = `<p class="aksi">${TAUTAN_MEJA}${TAUTAN_MENU}</p>`;

const LANTAI_1: Titik[] = [
  { judul: 'Pintu masuk', isi: 'Begitu masuk, taman tengah langsung terlihat. Bar ada di kiri, meja kerja di kanan.' },
  {
    judul: 'Bar dan dapur terbuka', isi: 'Makanan disiapkan di dapur yang bisa kamu lihat dari bar.',
    tambahan: '<p><a href="/menu/">Lihat menu</a></p>',
  },
  { judul: 'Kerja biasa', isi: 'Ada meja sendiri, meja berdua, dan meja bersama untuk delapan orang. Setiap kursi di sini punya dua colokan.' },
  { judul: 'Taman', isi: 'Taman berkaca di tengah membawa cahaya ke dua lantai.' },
  { judul: 'Meeting dan bilik', isi: 'Satu ruang meeting untuk enam orang dan tiga bilik telepon di lantai 1.' },
  { judul: 'Tangga ke area hening', isi: 'Lantai 2 khusus untuk fokus. Ruang hening kecil juga ada di lantai 1.' },
];
const LANTAI_2: Titik[] = [
  { judul: 'Meja tepi taman', isi: 'Enam kursi di lantai 2 menghadap langsung ke taman.' },
  { judul: 'Pojok baca dan teras', isi: 'Tempat istirahat dari layar, dengan rak buku dan udara luar.' },
];
const PENUTUP: Titik = { judul: 'Cari tempat dudukmu', isi: 'Pilih meja sesuai jumlah orang dan cara kamu bekerja.', tambahan: AKSI };

function daftarTitik(titik: Titik[], mulai: number, tingkat: 'h3' | 'h4'): string {
  return `<ol start="${mulai}">`
    + titik.map(t => `<li><${tingkat}>${t.judul}</${tingkat}><p>${t.isi}</p>${t.tambahan ?? ''}</li>`).join('')
    + '</ol>';
}

function gambarTur(): string {
  const lantai = (nomor: number, titik: Titik[], mulai: number) =>
    `<div class="tur-lantai"><h3>Lantai ${nomor}</h3>${daftarTitik(titik, mulai, 'h4')}</div>`;
  return '<section id="tur" aria-labelledby="judul-tur"><h2 id="judul-tur">Tur</h2>'
    + lantai(1, LANTAI_1, 1)
    + lantai(2, LANTAI_2, LANTAI_1.length + 1)
    + `<div class="tur-lantai tur-penutup">${daftarTitik([PENUTUP], LANTAI_1.length + LANTAI_2.length + 1, 'h3')}</div>`
    + '</section>';
}

function gambarDenah(d: Denah): string {
  const contoh = d.meja.some(m => m.contoh) ? ' <span class="label-contoh">Contoh</span>' : '';
  return '<section aria-labelledby="judul-denah">'
    + `<h2 id="judul-denah">Denah konsep${contoh}</h2>`
    + '<p class="sekunder">Tempatnya belum ada. Letak meja dan ruang masih rencana.</p>'
    + d.lantai.map(l => `<div class="denah-lantai"><h3>Lantai ${l.nomor}</h3>`
      + `<div class="bingkai-denah" tabindex="0" role="region" aria-label="Geser denah lantai ${l.nomor}">${denahSvg(d, l.nomor)}</div>`
      + '<p class="petunjuk-geser">Geser untuk melihat seluruh denah</p></div>').join('')
    + '</section>';
}

export function isiBeranda(main: HTMLElement, c: Cafe, d: Denah): void {
  main.innerHTML = `<div class="pembuka"><h1>${esc(c.nama)}</h1><p class="penjelas">${esc(c.penjelas)}</p>${AKSI}</div>`
    + gambarDenah(d)
    + gambarTur();
}
