import { alamat } from '../lib/alamat';
import type { ItemMenu } from '../data/tipe';
import { esc } from '../lib/html';
import { bisaDisaring, saringMenu, tampilGizi, tampilHarga, type SaringMenu } from '../lib/menu';
import { pasangMejaPutar } from '../tampilan/mejaPutar';

const SARINGAN: [kunci: SaringMenu, teks: string][] = [
  ['protein', 'Tinggi protein'],
  ['gula', 'Tanpa gula tambahan'],
  ['kafein', 'Tanpa kafein'],
  ['vegetarian', 'Vegetarian'],
];
const KELOMPOK: [jenis: ItemMenu['jenis'], judul: string][] = [['makanan', 'Makanan'], ['minuman', 'Minuman']];

type Baris = [nama: string, isi: string];
const daftarIsi = (baris: Baris[], kelas: string) =>
  `<dl class="${kelas}">${baris.map(([nama, isi]) => `<div><dt>${nama}</dt><dd>${esc(isi)}</dd></div>`).join('')}</dl>`;

function itemMenu(m: ItemMenu): string {
  const gizi: Baris[] = [
    ['Kalori', tampilGizi(m.kalori, 'kkal')],
    ['Protein', tampilGizi(m.protein, 'g')],
    ['Gula', tampilGizi(m.gula, 'g')],
  ];
  if (m.jenis === 'minuman') gizi.push(['Kafein', tampilGizi(m.kafein, 'mg')]);
  return `<li id="menu-${esc(m.id)}" class="kartu-menu">`
    + `<img src="${esc(alamat(m.gambar))}" alt="${esc(m.nama)}" width="400" height="400" loading="lazy" decoding="async">`
    + `<div class="kartu-isi"><div class="kartu-kepala"><h4>${esc(m.nama)}</h4>`
    + `${daftarIsi([['Harga', tampilHarga(m.harga)]], 'harga')}</div>`
    // Alergen selalu tampak, tidak ikut dilipat. Daftar kosong bukan jaminan bebas alergen.
    + daftarIsi([['Bahan utama', m.bahan.join(', ')], ['Alergen', m.alergen.join(', ') || 'Belum ada yang tercatat']], 'rincian')
    + '<div class="kartu-kaki">' + (m.contoh ? '<span class="label-contoh">Contoh</span>' : '')
    + `<details><summary>Info gizi (perkiraan)</summary>${daftarIsi(gizi, 'rincian')}</details></div>`
    + (m.kredit ? `<p class="kredit">${esc(m.kredit)}</p>` : '') + '</div></li>';
}

/** `sisipan`: bagian cerita di atas meja putar dan di bawah daftar. */
export function isiMenu(main: HTMLElement, m: ItemMenu[], sisipan = { atas: '<h1 class="tersembunyi">Menu</h1>', bawah: '' }): void {
  const dipasang = new Set<SaringMenu>();
  let kategori: ItemMenu['jenis'] | '' = '';
  const mati = SARINGAN.filter(([kunci]) => !bisaDisaring(m, kunci)).map(([kunci]) => kunci);

  const tombol = SARINGAN.map(([kunci, teks]) => {
    const keadaan = mati.includes(kunci) ? ` disabled aria-describedby="alasan-${kunci}"` : '';
    return `<button type="button" data-saring="${kunci}" aria-pressed="false"${keadaan}>${teks}</button>`;
  }).join('');
  const tab = [['', 'Semua'], ...KELOMPOK].map(([jenis, teks]) =>
    `<button type="button" data-kategori="${jenis}">${teks}</button>`).join('');
  const alasan = mati
    .map(kunci => `<p id="alasan-${kunci}" class="sekunder">Filter ${kunci} aktif setelah gizinya dihitung</p>`)
    .join('');
  const kelompok = KELOMPOK.map(([jenis, judul]) =>
    `<div data-jenis="${jenis}"><h3>${judul}</h3><ul>${m.filter(i => i.jenis === jenis).map(itemMenu).join('')}</ul></div>`,
  ).join('');

  main.innerHTML = sisipan.atas + '<div id="meja-putar"></div>'
    + '<section id="daftar-menu" aria-labelledby="judul-daftar-menu"><h2 id="judul-daftar-menu">Daftar <em>menu</em></h2>'
    + `<div class="kategori" role="group" aria-label="Kategori menu">${tab}</div>`
    + `<div class="pilihan" role="group" aria-label="Saring menu">${tombol}</div>${alasan}`
    + '<p class="jumlah" aria-live="polite"></p><div id="kosong"></div>'
    + `${kelompok}</section>` + sisipan.bawah;

  const satu = <T extends Element = HTMLElement>(s: string) => main.querySelector<T>(s)!;

  // Item hanya disembunyikan, tidak dibuat ulang: id-nya tetap ada dan gambar tidak dimuat lagi.
  function gambar(): void {
    const hasil = new Set(saringMenu(m, dipasang).filter(i => !kategori || i.jenis === kategori).map(i => i.id));
    for (const i of m) satu(`[id="menu-${i.id}"]`).hidden = !hasil.has(i.id);
    for (const [jenis] of KELOMPOK) satu(`[data-jenis="${jenis}"]`).hidden = !m.some(i => i.jenis === jenis && hasil.has(i.id));
    for (const [kunci] of SARINGAN) satu(`[data-saring="${kunci}"]`).setAttribute('aria-pressed', String(dipasang.has(kunci)));
    for (const t of main.querySelectorAll<HTMLElement>('[data-kategori]')) t.setAttribute('aria-pressed', String(t.dataset.kategori === kategori));
    satu('.jumlah').textContent = hasil.size ? `${hasil.size} menu${dipasang.size ? ' cocok' : ''}` : 'Tidak ada menu yang cocok';
    satu('#kosong').innerHTML = !hasil.size && dipasang.size
      ? '<button type="button" id="hapus-filter">Hapus filter</button>'
      : '';
  }

  main.addEventListener('click', e => {
    const t = (e.target as Element).closest('button');
    if (!t) return;
    const kunci = t.dataset.saring as SaringMenu | undefined;
    if (kunci) {
      if (!dipasang.delete(kunci)) dipasang.add(kunci);
      gambar();
    } else if (t.dataset.kategori !== undefined) {
      kategori = t.dataset.kategori as typeof kategori;
      gambar();
    } else if (t.dataset.lihat) {
      main.dispatchEvent(new CustomEvent('lihat-menu', { detail: t.dataset.lihat }));
    } else if (t.id === 'hapus-filter') {
      dipasang.clear();
      gambar();
      // Tombolnya sudah hilang: fokus kembali ke filter pertama yang bisa dipakai.
      satu<HTMLButtonElement>('[data-saring]:not(:disabled)').focus();
    }
  });

  // Dikirim meja putar dan sajian pilihan. Filter dan kategori dilepas dulu supaya itemnya pasti tampak.
  main.addEventListener('lihat-menu', e => {
    dipasang.clear();
    kategori = '';
    gambar();
    const item = satu(`[id="menu-${(e as CustomEvent<string>).detail}"]`);
    item.tabIndex = -1;
    item.focus({ preventScroll: true });
    item.scrollIntoView?.();
  });

  gambar();
  // Meja putar muat 6 piring (spec 5.3); semua makanan tetap ada di daftar.
  pasangMejaPutar(satu('#meja-putar'), m.filter(i => i.jenis === 'makanan').slice(0, 6));
}
