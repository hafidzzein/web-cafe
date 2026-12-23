import type { ItemMenu } from '../data/tipe';
import { esc } from '../lib/html';
import { tampilGizi, tampilHarga } from '../lib/menu';
import { indeksDariProgres, progresDariIndeks, sudutMeja, sudutPiring } from '../lib/putar';

// Tanpa gerakan: diminta pengguna, atau layar terlalu pendek untuk isi yang menempel.
const DIAM = '(prefers-reduced-motion: reduce), (max-height: 560px)';
const GESER_MIN = 40; // px

function isiTeks(m: ItemMenu): string {
  const baris: [string, string][] = [
    ['Harga', tampilHarga(m.harga)],
    ['Kalori', tampilGizi(m.kalori, 'kkal')],
    ['Protein', tampilGizi(m.protein, 'g')],
    ['Gula', tampilGizi(m.gula, 'g')],
  ];
  return `<h2>${esc(m.nama)}</h2>`
    + (m.contoh ? '<p><span class="label-contoh">Contoh</span></p>' : '')
    + `<p>${esc(m.bahan.join(', '))}</p>`
    + `<dl>${baris.map(([nama, isi]) => `<div><dt>${nama}</dt><dd>${esc(isi)}</dd></div>`).join('')}</dl>`;
}

/**
 * Meja putar. Posisi scroll halaman menentukan piring di depan.
 * Klik piring depan mengirim event `lihat-menu` (detail: id item).
 */
export function pasangMejaPutar(wadah: HTMLElement, makanan: ItemMenu[]): void {
  const n = makanan.length;
  if (!n) return;

  const piring = makanan.map((m, i) =>
    `<button type="button" class="piring" data-i="${i}" style="--a:${sudutPiring(i, n)}deg">`
    + `<img src="${esc(m.gambar)}" alt="" width="400" height="400" draggable="false"></button>`,
  ).join('');
  wadah.innerHTML = `<section class="putar" aria-label="Meja putar makanan" style="--n:${n}"><div class="putar-isi">`
    + `<div class="putar-panggung"><div class="meja">${piring}</div></div>`
    + '<div class="putar-samping"><div class="putar-teks" aria-live="polite"></div>'
    + '<div class="putar-tombol">'
    + '<button type="button" data-arah="mundur" aria-label="Makanan sebelumnya">\u2190</button>'
    + '<button type="button" data-arah="maju" aria-label="Makanan berikutnya">\u2192</button>'
    + '<a href="#daftar-menu">Lihat semua menu</a></div></div></div></section>';

  const satu = <T extends Element = HTMLElement>(s: string) => wadah.querySelector<T & HTMLElement>(s)!;
  const bagian = satu('.putar');
  const lekat = satu('.putar-isi');
  const panggung = satu('.putar-panggung');
  const meja = satu('.meja');
  const teks = satu('.putar-teks');
  const mundur = satu<HTMLButtonElement>('[data-arah="mundur"]');
  const maju = satu<HTMLButtonElement>('[data-arah="maju"]');
  const tombolPiring = [...wadah.querySelectorAll<HTMLButtonElement>('.piring')];

  const media = typeof matchMedia === 'function' ? matchMedia(DIAM) : null;
  let terpilih = -1;

  function tampil(i: number, sudut: number): void {
    meja.style.setProperty('--sudut', `${sudut}deg`);
    if (i === terpilih) return;
    terpilih = i;
    teks.innerHTML = isiTeks(makanan[i]);
    tombolPiring.forEach((t, j) => {
      t.tabIndex = j === i ? 0 : -1;
      t.setAttribute('aria-label', j === i ? `${makanan[j].nama}, lihat di daftar` : makanan[j].nama);
    });
    const fokus = document.activeElement;
    mundur.disabled = i === 0;
    maju.disabled = i === n - 1;
    // Tombol yang dimatikan kehilangan fokus: pindahkan ke arah sebaliknya.
    if (fokus === mundur && mundur.disabled) maju.focus({ preventScroll: true });
    if (fokus === maju && maju.disabled) mundur.focus({ preventScroll: true });
  }

  const pilih = (i: number) => tampil(i, sudutMeja(progresDariIndeks(i, n), n));
  const jarak = () => bagian.offsetHeight - lekat.offsetHeight;

  function ikutiScroll(): void {
    if (media?.matches) return;
    const d = jarak();
    const p = d > 0 ? -bagian.getBoundingClientRect().top / d : 0;
    tampil(indeksDariProgres(p, n), sudutMeja(p, n));
  }

  function pindah(i: number): void {
    const tujuan = Math.min(n - 1, Math.max(0, i));
    if (media?.matches) return pilih(tujuan);
    const atas = bagian.getBoundingClientRect().top + scrollY;
    scrollTo({ top: atas + progresDariIndeks(tujuan, n) * jarak(), behavior: 'smooth' });
  }

  function atur(): void {
    bagian.classList.toggle('diam', !!media?.matches);
    if (media?.matches) pilih(Math.max(0, terpilih));
    else ikutiScroll();
  }

  let awal: { x: number; y: number } | null = null;
  let digeser = false;
  panggung.addEventListener('pointerdown', e => {
    awal = { x: e.clientX, y: e.clientY };
    digeser = false;
  });
  panggung.addEventListener('pointermove', e => {
    // Tangkap penunjuk hanya setelah jelas menggeser, supaya klik piring tetap sampai ke piringnya.
    if (awal && Math.abs(e.clientX - awal.x) > 10) panggung.setPointerCapture?.(e.pointerId);
  });
  panggung.addEventListener('pointercancel', () => { awal = null; });
  panggung.addEventListener('pointerup', e => {
    if (!awal) return;
    const dx = e.clientX - awal.x, dy = e.clientY - awal.y;
    awal = null;
    digeser = Math.hypot(dx, dy) > 10;
    if (Math.abs(dx) >= GESER_MIN && Math.abs(dx) > Math.abs(dy)) pindah(terpilih + (dx < 0 ? 1 : -1));
  });

  bagian.addEventListener('click', e => {
    const t = (e.target as Element).closest('button');
    if (!t) return;
    if (t.dataset.arah) return pindah(terpilih + (t.dataset.arah === 'maju' ? 1 : -1));
    // detail 0 = dari keyboard; klik penunjuk di ujung geseran bukan pilihan.
    if (digeser && e.detail) return;
    const i = Number(t.dataset.i);
    if (i !== terpilih) pindah(i);
    else wadah.dispatchEvent(new CustomEvent('lihat-menu', { bubbles: true, detail: makanan[i].id }));
  });

  // Listener di window dilepas begitu meja ini tidak ada lagi di halaman.
  const henti = new AbortController();
  let menunggu = false;
  const jadwalkan = () => {
    if (!bagian.isConnected) return henti.abort();
    if (menunggu) return;
    menunggu = true;
    requestAnimationFrame(() => {
      menunggu = false;
      ikutiScroll();
    });
  };
  addEventListener('scroll', jadwalkan, { passive: true, signal: henti.signal });
  addEventListener('resize', jadwalkan, { signal: henti.signal });
  media?.addEventListener('change', atur, { signal: henti.signal });

  atur();
}
