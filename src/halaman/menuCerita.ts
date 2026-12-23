import type { Cafe, Denah, ItemMenu } from '../data/tipe';
import { alamat } from '../lib/alamat';
import { esc } from '../lib/html';
import { jumlahKursi } from '../lib/meja';
import { duaWarna } from '../lib/menu';

const gambar = (nama: string, alt: string, w: number, h: number) =>
  `<img src="${alamat(`/suasana/${nama}.webp`)}" alt="${alt}" width="${w}" height="${h}" loading="lazy" decoding="async">`;
const isi = (v: string | null) => v === null ? 'Diumumkan menjelang buka' : esc(v);

function pembuka(c: Cafe, m: ItemMenu[]): string {
  // Foto asli didahulukan daripada ilustrasi.
  const foto = [...m].sort((a, b) => Number(a.gambar.endsWith('.svg')) - Number(b.gambar.endsWith('.svg'))).slice(0, 4);
  return '<section class="sampul lebar" aria-labelledby="judul-sampul">'
    + foto.map(f => `<img class="melayang" src="${esc(alamat(f.gambar))}" alt="" width="400" height="400" decoding="async">`).join('')
    + `<p class="pil">Menu ${esc(c.nama)}<span aria-hidden="true"></span>${esc(c.status)}</p>`
    + '<h1 id="judul-sampul">Nugas tenang, <em>perut kenyang.</em></h1>'
    + '<p class="sampul-isi">Makanan dan minuman untuk menemani kerja dan nugas, dari pagi sampai selesai.</p>'
    + '<p class="aksi"><a class="tombol" href="#daftar-menu">Lihat daftar menu</a><a class="tombol tombol-garis" href="#cerita">Cerita kami</a></p></section>';
}

function pita(m: ItemMenu[]): string {
  const deret = `<ul>${m.map(i => `<li>${esc(i.nama)}</li>`).join('')}</ul>`;
  // Hiasan: semua nama sudah ada di daftar menu. Digandakan supaya putarannya tidak terputus.
  return `<div class="pita lebar" aria-hidden="true"><div>${deret}${deret}</div></div>`;
}

function cerita(c: Cafe, d: Denah): string {
  const angka: [number, string][] = [
    [d.lantai.length, 'lantai'],
    [d.meja.reduce((n, m) => n + jumlahKursi(m), 0), 'kursi'],
    [d.meja.reduce((n, m) => n + m.colokan, 0), 'colokan'],
  ];
  return '<section id="cerita" class="berdua" aria-labelledby="judul-cerita">'
    + `<figure>${gambar('bar', 'Bar kayu dengan mesin kopi dan rak kue', 900, 600)}<figcaption>Bar dan dapur terbuka. Gambar konsep.</figcaption></figure>`
    + '<div><p class="mata">Cerita kami</p><h2 id="judul-cerita">Dari meja yang nyaman <em>ke piring yang bergizi.</em></h2>'
    + '<p class="awal">Di banyak cafe, meja dan kursinya tidak nyaman, colokan tidak tersedia, dan makanan serta minumannya kurang bergizi.</p>'
    + `<p>${esc(c.nama)} direncanakan sebagai cafe yang tenang untuk nugas, WFO, dan WFA. Tempatnya belum ada, jadi isi web ini masih rencana.</p>`
    + `<dl class="angka">${angka.map(([n, t]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join('')}</dl></div></section>`;
}

function pilihan(m: ItemMenu[]): string {
  const dipilih = m.filter(i => i.pilihan).slice(0, 3);
  if (!dipilih.length) return '';
  return '<section class="sajian nanti" aria-labelledby="judul-pilihan"><p class="mata">Sajian pilihan</p>'
    + '<h2 id="judul-pilihan">Mulai dari <em>yang ini.</em></h2>'
    + dipilih.map((i, n) => '<article class="berdua">'
      + `<figure><img src="${esc(alamat(i.gambar))}" alt="${esc(i.nama)}" width="560" height="560" loading="lazy" decoding="async">`
      + `<figcaption>0${n + 1} / ${i.jenis === 'makanan' ? 'Makanan' : 'Minuman'}</figcaption></figure>`
      + `<div><h3>${duaWarna(i.nama)}</h3><ul class="bahan" aria-label="Bahan utama">${i.bahan.map(b => `<li>${esc(b)}</li>`).join('')}</ul>`
      + (i.contoh ? '<p><span class="label-contoh">Contoh</span></p>' : '')
      + `<button type="button" class="tombol tombol-garis" data-lihat="${esc(i.id)}" aria-label="Lihat detail ${esc(i.nama)}">Lihat detail</button>`
      + (i.kredit ? `<p class="kredit">${esc(i.kredit)}</p>` : '') + '</div></article>').join('')
    + '</section>';
}

function suasana(): string {
  const galeri = [['kerja', 'Area kerja biasa'], ['taman-dalam', 'Taman tengah'], ['baca', 'Pojok baca']];
  return '<section class="suasana lebar nanti" aria-labelledby="judul-suasana"><div class="suasana-atas">'
    + gambar('taman', '', 1200, 800)
    + '<h2 id="judul-suasana"><em>Hening</em> di atas, taman di tengah, <em>kopi</em> di tangan.</h2>'
    + '<p>Pilih sudut yang cocok buat kerjamu hari ini.</p>'
    + `<ul class="bahan">${['Ruang hening', 'Bilik telepon', 'Taman tengah', 'Musala'].map(t => `<li>${t}</li>`).join('')}</ul></div>`
    + `<ul class="galeri">${galeri.map(([f, t]) => `<li><figure>${gambar(f, '', 640, 427)}<figcaption>${t}</figcaption></figure></li>`).join('')}</ul>`
    + '<p class="konsep">Gambar konsep. Tempatnya belum ada.</p></section>';
}

function mampir(c: Cafe): string {
  return '<section class="berdua terbalik nanti" aria-labelledby="judul-mampir">'
    + `<figure>${gambar('lantai-2', 'Meja kerja lantai 2 di tepi taman', 900, 600)}</figure>`
    + '<div><p class="mata">Mampir</p><h2 id="judul-mampir">Cari tempat <em>dudukmu.</em></h2>'
    + `<dl class="alamat"><div><dt>Jam buka</dt><dd>${isi(c.jam)}</dd></div><div><dt>Alamat</dt><dd>${isi(c.alamat)}</dd></div><div><dt>Kontak</dt><dd>${isi(c.kontak)}</dd></div>`
    + (c.media.length ? `<div><dt>Media sosial</dt><dd>${c.media.map(m => `<a href="${esc(m.url)}">${esc(m.nama)}</a>`).join(', ')}</dd></div>` : '')
    + `</dl><p class="aksi"><a class="tombol" href="${alamat('/meja/')}">Cari meja</a></p></div></section>`;
}

/** Bagian halaman menu di atas meja putar dan di bawah daftar menu. */
export function bagianMenu(c: Cafe, d: Denah, m: ItemMenu[]): { atas: string; bawah: string } {
  return { atas: pembuka(c, m) + pita(m) + cerita(c, d), bawah: pilihan(m) + suasana() + mampir(c) };
}

export function kakiMenu(c: Cafe): string {
  const tautan = [['/', 'Beranda'], ['/meja/', 'Cari meja'], ['/info/', 'Info']];
  return `<footer class="kaki"><p class="kaki-nama">${duaWarna(c.nama)}</p>`
    + `<nav aria-label="Kaki halaman">${tautan.map(([h, t]) => `<a href="${alamat(h)}">${t}</a>`).join('')}<a href="#isi">Kembali ke atas</a></nav></footer>`;
}
