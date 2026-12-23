import { alamat } from '../lib/alamat';
import type { Cafe, Denah, ItemMenu } from '../data/tipe';
import { esc } from '../lib/html';
import { denahSvg } from '../tampilan/denahSvg';

interface Titik { judul: string; isi: string; tambahan?: string }

const TAUTAN_MEJA = `<a class="tombol" href="${alamat('/meja/')}">Cari meja</a>`;
const TAUTAN_MENU = `<a class="tombol tombol-garis" href="${alamat('/menu/')}">Lihat menu</a>`;
const AKSI = `<p class="aksi">${TAUTAN_MEJA}${TAUTAN_MENU}</p>`;

const LANTAI_1: Titik[] = [
  { judul: 'Pintu masuk', isi: 'Begitu masuk, taman tengah langsung terlihat. Bar ada di kiri, meja kerja di kanan.' },
  {
    judul: 'Bar dan dapur terbuka', isi: 'Makanan disiapkan di dapur yang bisa kamu lihat dari bar.',
    tambahan: `<p><a href="${alamat('/menu/')}">Lihat menu</a></p>`,
  },
  { judul: 'Kerja biasa', isi: 'Meja panjang bersama: sofa di satu sisi, kursi empuk di seberangnya. Colokannya di tengah meja, dua untuk tiap orang.' },
  { judul: 'Taman', isi: 'Taman berkaca di tengah membawa cahaya ke dua lantai.' },
  { judul: 'Meeting dan bilik', isi: 'Satu ruang meeting untuk enam orang dan tiga bilik telepon di lantai 1.' },
  { judul: 'Tangga ke area hening', isi: 'Lantai 2 khusus untuk fokus. Ruang hening kecil juga ada di lantai 1.' },
];
const LANTAI_2: Titik[] = [
  { judul: 'Meja tepi taman', isi: 'Enam kursi di lantai 2 menghadap langsung ke taman.' },
  { judul: 'Pojok baca dan teras', isi: 'Tempat istirahat dari layar, dengan rak buku dan udara luar.' },
];
const PENUTUP: Titik = { judul: 'Cari tempat dudukmu', isi: 'Pilih meja sesuai jumlah orang dan cara kamu bekerja.', tambahan: AKSI };

const TITIK = [...LANTAI_1, ...LANTAI_2, PENUTUP];

function gambarTitik(t: Titik, i: number): string {
  const nomor = i + 1;
  const lantai = nomor === TITIK.length ? '' : `<p class="kartu-lantai">Lantai ${i < LANTAI_1.length ? 1 : 2}</p>`;
  return `<li id="titik-${nomor}" data-langkah="${nomor}"><div class="kartu-titik">${lantai}<h3>${t.judul}</h3><p>${t.isi}</p>${t.tambahan ?? ''}</div></li>`;
}

function gambarPerjalanan(c: Cafe): string {
  return '<div class="perjalanan">'
    + '<div class="panggung" tabindex="-1"><canvas aria-hidden="true"></canvas><div class="tanda-meja" role="group" aria-label="Meja yang terlihat"></div>'
    + '<div id="kartu-3d" class="panel" tabindex="-1" role="region" aria-label="Detail meja" hidden></div>'
    + '<button type="button" class="tombol tombol-panel" data-lewati>Lewati pembuka</button>'
    + '<nav class="titik-tur" aria-label="Titik tur"><button type="button" class="buka-daftar" aria-expanded="false" aria-controls="daftar-titik">Daftar titik</button>'
    + `<ol id="daftar-titik" class="daftar-titik">${TITIK.map((t, i) => `<li><a href="#titik-${i + 1}">${t.judul}</a></li>`).join('')}</ol></nav></div>`
    + '<div class="langkah">'
    + `<div class="pembuka" data-langkah="0"><h1>${esc(c.nama)}</h1><p class="penjelas">${esc(c.penjelas)}</p>${AKSI}`
    + '<p class="konsep">Gambar konsep. Tempatnya belum ada.<br><button type="button" class="tombol-teks" data-ulang>Putar ulang pembuka</button></p></div>'
    + `<section id="tur" aria-labelledby="judul-tur"><h2 id="judul-tur">Tur</h2><ol>${TITIK.map(gambarTitik).join('')}</ol></section>`
    + '</div></div>';
}

/** Tampil hanya kalau ruang 3D tidak bisa dibuka. */
function gambarDenah(d: Denah): string {
  const contoh = d.meja.some(m => m.contoh) ? ' <span class="label-contoh">Contoh</span>' : '';
  return '<section class="denah-cadangan" aria-labelledby="judul-denah">'
    + `<h2 id="judul-denah">Denah konsep${contoh}</h2>`
    + '<p class="sekunder">Tempatnya belum ada. Letak meja dan ruang masih rencana.</p>'
    + d.lantai.map(l => `<div class="denah-lantai"><h3>Lantai ${l.nomor}</h3>`
      + `<div class="bingkai-denah" tabindex="0" role="region" aria-label="Geser denah lantai ${l.nomor}">${denahSvg(d, l.nomor)}</div>`
      + '<p class="petunjuk-geser">Geser untuk melihat seluruh denah</p></div>').join('')
    + '</section>';
}

function gambarMenu(menu: ItemMenu[]): string {
  const pilihan = menu.filter(m => m.jenis === 'makanan').slice(0, 6);
  const contoh = pilihan.some(m => m.contoh) ? ' <span class="label-contoh">Contoh</span>' : '';
  return '<section class="pita-menu" aria-labelledby="judul-menu"><div class="dalam">'
    + `<div class="pita-kepala"><h2 id="judul-menu">Makanan${contoh}</h2><a class="tombol" href="${alamat('/menu/')}">Lihat semua menu</a></div>`
    + `<ul>${pilihan.map(m => `<li><img src="${esc(alamat(m.gambar))}" alt="" width="400" height="400" loading="lazy"><span>${esc(m.nama)}</span></li>`).join('')}</ul></div></section>`;
}

export function isiBeranda(main: HTMLElement, c: Cafe, d: Denah, menu: ItemMenu[]): void {
  main.innerHTML = gambarPerjalanan(c) + gambarDenah(d) + gambarMenu(menu);
}
