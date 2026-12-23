import '../gaya/muat.css';
import { alamat } from '../lib/alamat';

const CANGKIR = `<svg class="cangkir" viewBox="0 0 240 220" aria-hidden="true">
  <defs><clipPath id="isi-cangkir"><path d="M56 84H176C176 134 160 176 136 176H96C72 176 56 134 56 84Z"/></clipPath></defs>
  <g class="uap"><path d="M92 62c-9-10 9-18 0-30"/><path d="M116 56c-9-11 9-20 0-34"/><path d="M140 62c-9-10 9-18 0-30"/></g>
  <ellipse class="tatakan" cx="116" cy="190" rx="88" ry="10"/>
  <path class="gagang" d="M172 98c30-7 42 10 34 30-6 16-24 24-44 21"/>
  <path class="badan" d="M50 78H182C182 136 164 182 138 182H94C68 182 50 136 50 78Z"/>
  <g clip-path="url(#isi-cangkir)"><g class="kopi"><path class="ombak" d="M-64 90q15-7 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0V200H-64Z"/></g></g>
  <path class="kilau" d="M68 96c2 26 8 46 17 60"/>
</svg>`;

/** Layar pembuka: cangkir terisi sesuai bahan 3D yang sudah selesai dimuat. */
export function pasangLayarMuat(lama = 2600) {
  const akar = document.documentElement, layar = document.createElement('div');
  layar.className = 'layar-muat';
  layar.innerHTML = `${CANGKIR}<p>Menyiapkan ruang cafe</p>
    <div class="persen" role="progressbar" aria-label="Memuat ruang 3D" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">0%</div>
    <a class="tanpa-3d" href="${alamat('/?3d=0')}">Buka tanpa 3D</a>`;
  document.body.append(layar);
  akar.classList.add('memuat');
  const persen = layar.querySelector<HTMLElement>('.persen')!;
  let tampil = 0, tuju = 0, sebelum = performance.now(), penuh: (() => void) | null = null;
  const gambar = () => {
    const n = Math.round(tampil * 100);
    persen.textContent = `${n}%`;
    persen.setAttribute('aria-valuenow', String(n));
    layar.style.setProperty('--isi', tampil.toFixed(3));
  };
  // Angka naik dengan laju tetap, tidak melompat walau berkasnya sudah tersimpan di browser.
  const detak = setInterval(() => {
    const kini = performance.now(), jeda = document.hidden ? kini - sebelum : Math.min(60, kini - sebelum);
    sebelum = kini;
    tampil = Math.min(tuju, tampil + jeda / lama);
    gambar();
    if (tampil >= 1) { clearInterval(detak); setTimeout(() => penuh?.(), 250); }
  }, 30);
  return {
    /** Bagian yang sudah diunduh. Sepuluh persen terakhir disisakan untuk merakit ruangnya. */
    maju(bagian: number): void { tuju = Math.max(tuju, Math.min(1, bagian) * 0.9); },
    /** Selesai setelah angka di layar benar-benar sampai 100%. */
    penuhi(): Promise<void> { tuju = 1; return new Promise(r => { penuh = r; }); },
    tutup(): void {
      clearInterval(detak);
      akar.classList.remove('memuat');
      layar.classList.add('selesai');
      setTimeout(() => layar.remove(), 600);
    },
  };
}
