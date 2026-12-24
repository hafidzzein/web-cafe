import type { Cafe, Zona } from '../data/tipe';
import { alamat } from '../lib/alamat';
import { esc } from '../lib/html';
import { ATURAN_MEETING, NAMA_ZONA } from '../lib/meja';

const FASILITAS = [
  'Dua colokan di setiap kursi, kecuali di teras',
  'Ruang hening kecil di lantai 1 dan area hening di lantai 2',
  'Ruang meeting untuk enam orang',
  'Bilik telepon: tiga di lantai 1, dua di lantai 2',
  'Bar dan dapur terbuka',
  'Taman tengah',
  'Pojok baca dengan rak buku',
  'Teras',
  'Musala di lantai 2',
  'Toilet di kedua lantai',
];

function tanyaJawab(c: Cafe): [string, string][] {
  return [
    ['Sudah buka?', c.status === 'Segera hadir'
      ? `Belum. Statusnya masih "${c.status}", dan denah di web ini adalah denah konsep.`
      : `Status saat ini: "${c.status}".`],
    ['Boleh meeting online?', 'Boleh di area kerja biasa dan teras dengan suara pelan, atau di bilik telepon dan ruang meeting dengan pintu ditutup. Di area hening dan pojok baca tidak boleh.'],
    ['Ada area hening tanpa tangga?', 'Ada. Ruang hening kecil di lantai 1 punya enam kursi.'],
  ];
}

const foto = (nama: string, alt: string, w: number, h: number, malas = true) =>
  `<figure><img src="${alamat(`/suasana/${nama}.webp`)}" alt="${alt}" width="${w}" height="${h}"${malas ? ' loading="lazy"' : ''} decoding="async"><figcaption>${alt}. Gambar konsep.</figcaption></figure>`;

const nilai = (v: string | null) => v === null ? '<span class="sekunder">Diumumkan menjelang buka</span>' : esc(v);

export function isiInfo(main: HTMLElement, c: Cafe): void {
  const media = c.media.length
    ? `<dt>Media sosial</dt>${c.media.map(m => `<dd><a href="${esc(m.url)}">${esc(m.nama)}</a></dd>`).join('')}`
    : '';

  main.innerHTML = '<h1>Info</h1>'
    + '<section class="info-dua" aria-labelledby="judul-cerita"><div><h2 id="judul-cerita">Cerita</h2>'
    + '<p>Di banyak cafe, meja dan kursinya tidak nyaman, colokan tidak tersedia, dan makanan serta minumannya kurang bergizi.</p>'
    + `<p>${esc(c.nama)} direncanakan sebagai cafe yang tenang untuk nugas, WFO, dan WFA. Tempatnya belum ada, jadi isi web ini masih rencana.</p>`
    + `<p class="aksi"><a class="tombol" href="${alamat('/meja/')}">Cari meja</a><a class="tombol tombol-garis" href="${alamat('/#tur')}">Lihat tur</a></p></div>`
    + foto('lantai-2', 'Meja kerja lantai 2 di tepi taman', 900, 600, false) + '</section>'
    + '<section aria-labelledby="judul-aturan"><h2 id="judul-aturan">Aturan tiap zona</h2>'
    + '<table class="panel"><thead><tr><th scope="col">Zona</th><th scope="col">Meeting online</th></tr></thead><tbody>'
    + (Object.keys(ATURAN_MEETING) as Zona[]).map(z => `<tr><th scope="row">${NAMA_ZONA[z]}</th><td>${ATURAN_MEETING[z]}</td></tr>`).join('')
    + '</tbody></table></section>'
    + '<section class="info-dua terbalik" aria-labelledby="judul-fasilitas"><div><h2 id="judul-fasilitas">Fasilitas yang direncanakan</h2>'
    + `<ul class="fasilitas">${FASILITAS.map(f => `<li>${f}</li>`).join('')}</ul></div>`
    + foto('bar', 'Bar dan dapur terbuka', 900, 600) + '</section>'
    + '<section aria-labelledby="judul-kunjungan"><h2 id="judul-kunjungan">Jam, lokasi, dan kontak</h2>'
    + `<dl class="panel"><dt>Jam buka</dt><dd>${nilai(c.jam)}</dd><dt>Alamat</dt><dd>${nilai(c.alamat)}</dd><dt>Kontak</dt><dd>${nilai(c.kontak)}</dd>${media}</dl></section>`
    + '<section aria-labelledby="judul-tanya"><h2 id="judul-tanya">Pertanyaan umum</h2>'
    + tanyaJawab(c).map(([t, j]) => `<h3>${t}</h3><p>${esc(j)}</p>`).join('')
    + '</section>'
    + '<section class="panel ajak-meja" aria-labelledby="judul-ajak"><h2 id="judul-ajak">Cari tempat <em>dudukmu.</em></h2>'
    + '<p>Pilih meja sesuai jumlah orang dan cara kamu bekerja.</p>'
    + `<p class="aksi"><a class="tombol" href="${alamat('/meja/')}">Cari meja</a><a class="tombol tombol-garis" href="${alamat('/menu/')}">Lihat menu</a></p></section>`;
}
