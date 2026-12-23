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

function itemMenu(m: ItemMenu): string {
  const baris: [string, string][] = [
    ['Harga', tampilHarga(m.harga)],
    ['Bahan utama', m.bahan.join(', ')],
    // Daftar kosong bukan jaminan bebas alergen.
    ['Alergen', m.alergen.join(', ') || 'Belum ada yang tercatat'],
    ['Kalori', tampilGizi(m.kalori, 'kkal')],
    ['Protein', tampilGizi(m.protein, 'g')],
    ['Gula', tampilGizi(m.gula, 'g')],
  ];
  if (m.jenis === 'minuman') baris.push(['Kafein', tampilGizi(m.kafein, 'mg')]);
  return `<li id="menu-${esc(m.id)}" class="panel">`
    + `<img src="${esc(alamat(m.gambar))}" alt="${esc(m.nama)}" width="400" height="400" loading="lazy">`
    + `<h4>${esc(m.nama)}</h4>`
    + (m.contoh ? '<p><span class="label-contoh">Contoh</span></p>' : '')
    + `<dl>${baris.map(([nama, isi]) => `<div><dt>${nama}</dt><dd>${esc(isi)}</dd></div>`).join('')}</dl>`
    + (m.kredit ? `<p class="kredit">${esc(m.kredit)}</p>` : '') + '</li>';
}

export function isiMenu(main: HTMLElement, m: ItemMenu[]): void {
  const dipasang = new Set<SaringMenu>();
  const mati = SARINGAN.filter(([kunci]) => !bisaDisaring(m, kunci)).map(([kunci]) => kunci);

  const tombol = SARINGAN.map(([kunci, teks]) => {
    const keadaan = mati.includes(kunci) ? ` disabled aria-describedby="alasan-${kunci}"` : '';
    return `<button type="button" data-saring="${kunci}" aria-pressed="false"${keadaan}>${teks}</button>`;
  }).join('');
  const alasan = mati
    .map(kunci => `<p id="alasan-${kunci}" class="sekunder">Filter ${kunci} aktif setelah gizinya dihitung</p>`)
    .join('');
  const kelompok = KELOMPOK.map(([jenis, judul]) =>
    `<div data-jenis="${jenis}"><h3>${judul}</h3><ul>${m.filter(i => i.jenis === jenis).map(itemMenu).join('')}</ul></div>`,
  ).join('');

  main.innerHTML = '<h1>Menu</h1><div id="meja-putar"></div>'
    + '<section id="daftar-menu" aria-labelledby="judul-daftar-menu"><h2 id="judul-daftar-menu">Daftar menu</h2>'
    + `<div class="pilihan" role="group" aria-label="Saring menu">${tombol}</div>${alasan}`
    + '<p class="jumlah" aria-live="polite"></p><div id="kosong"></div>'
    + `${kelompok}</section>`;

  const satu = <T extends Element = HTMLElement>(s: string) => main.querySelector<T>(s)!;

  // Item hanya disembunyikan, tidak dibuat ulang: id-nya tetap ada dan gambar tidak dimuat lagi.
  function gambar(): void {
    const hasil = new Set(saringMenu(m, dipasang).map(i => i.id));
    for (const i of m) satu(`[id="menu-${i.id}"]`).hidden = !hasil.has(i.id);
    for (const [jenis] of KELOMPOK) satu(`[data-jenis="${jenis}"]`).hidden = !m.some(i => i.jenis === jenis && hasil.has(i.id));
    for (const [kunci] of SARINGAN) satu(`[data-saring="${kunci}"]`).setAttribute('aria-pressed', String(dipasang.has(kunci)));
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
    } else if (t.id === 'hapus-filter') {
      dipasang.clear();
      gambar();
      // Tombolnya sudah hilang: fokus kembali ke filter pertama yang bisa dipakai.
      satu<HTMLButtonElement>('[data-saring]:not(:disabled)').focus();
    }
  });

  // Dikirim meja putar. Filter dilepas dulu supaya itemnya pasti tampak.
  main.addEventListener('lihat-menu', e => {
    dipasang.clear();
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
