import { alamat } from '../lib/alamat';
import type { Denah } from '../data/tipe';
import { ingatLambat } from '../lib/perangkat';
import { kartuMeja } from '../tampilan/kartuMeja';
import { pasangLayarMuat } from '../tampilan/layarMuat';
import { pilihLabel, type LabelRuang } from '../ruang/label';
import type { Panggung, Tanda } from '../ruang/panggung';

const KUNCI = 'pembuka-sudah';
const sudah = { get: () => { try { return sessionStorage.getItem(KUNCI); } catch { return null; } }, set: () => { try { sessionStorage.setItem(KUNCI, '1'); } catch { /* penyimpanan diblokir */ } } };

/** Apakah 3D bisa dibuka, dan nama kartu grafisnya kalau peramban memberi tahu. */
export function periksa3d(): { bisa: boolean; grafis?: string } {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return { bisa: false };
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const grafis = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return { bisa: true, grafis };
  } catch { return { bisa: false }; }
}

/** Posisi scroll menjadi posisi di jalur tur: berhenti sebentar di tiap titik, lalu berjalan. */
export function posisiTur(tengah: number[], y: number): number {
  if (y <= tengah[0]) return 0;
  for (let i = 0; i < tengah.length - 1; i++) {
    if (y >= tengah[i + 1]) continue;
    const f = (y - tengah[i]) / (tengah[i + 1] - tengah[i]);
    return i + Math.max(0, Math.min(1, (f - 0.14) / 0.72));
  }
  return tengah.length - 1;
}

/** Menyalakan ruang 3D di beranda. Kalau gagal, halaman kembali ke denah 2D dan teks. */
export async function nyalakanTur(main: HTMLElement, d: Denah, hemat = false): Promise<void> {
  const satu = <T extends HTMLElement = HTMLElement>(s: string) => main.querySelector<T>(s)!;
  const akar = document.documentElement, perjalanan = satu('.perjalanan'), wadah = satu('.panggung'), kanvas = satu<HTMLCanvasElement>('.panggung canvas');
  const langkah = [...main.querySelectorAll<HTMLElement>('[data-langkah]')];
  const kartu = satu('#kartu-3d'), lapisan = satu('.tanda-meja');
  const diam = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const muat = pasangLayarMuat(sudah.get() ? 1500 : 2600);
  const matikan = () => { muat.tutup(); akar.classList.remove('pakai-3d', 'pembuka-jalan', 'lihat-meja', 'siap-3d', 'malam'); };
  const diminta = Number(new URLSearchParams(location.search).get('meja'));
  const mejaAwal = d.meja.find(m => m.id === diminta) ?? null;
  // Saat halaman dimuat ulang, browser suka kembali ke tengah tur. Alamat biasa selalu mulai dari halaman awal.
  const kembali = (performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'back_forward';
  if (!kembali && !mejaAwal && !location.hash) { history.scrollRestoration = 'manual'; scrollTo({ top: 0, behavior: 'instant' }); }
  const perluPembuka = !diam && !mejaAwal && !location.hash && scrollY < 40 && !sudah.get();
  akar.classList.add('pakai-3d');
  if (perluPembuka) akar.classList.add('pembuka-jalan');

  // Diukur dari huruf dan tombolnya sendiri, karena kotak paragraf lebih lebar daripada tulisannya.
  const tepiTeks = () => Math.max(0, ...[...main.querySelectorAll('.pembuka :is(h1, .penjelas, .konsep, .aksi a)')].map(e => {
    if (e.matches('a')) return e.getBoundingClientRect().right;
    const r = document.createRange();
    r.selectNodeContents(e);
    return r.getBoundingClientRect().right;
  }));

  let panggung: Panggung;
  let titikTerdekat: typeof import('../ruang/jalur').titikTerdekat;
  try {
    const [a, b] = await Promise.all([import('../ruang/panggung'), import('../ruang/jalur')]);
    titikTerdekat = b.titikTerdekat;
    panggung = await a.Panggung.buat(kanvas, d, { onTanda: pasangTanda, onLabel: pasangLabel, onGagal: matikan, onLambat: tawarkanRingan, tepiTeks, hemat }, muat.maju);
  } catch (e) {
    console.warn('Ruang 3D tidak bisa dibuka, memakai denah 2D.', e);
    matikan();
    return;
  }

  /** Gambar tetap tersendat walau mutunya sudah diturunkan: kunjungan berikutnya memakai 3D hemat, atau versi ringan kalau ini sudah yang hemat. */
  function tawarkanRingan(): void {
    ingatLambat(hemat);
    const p = document.createElement('p');
    p.className = 'tawaran-ringan';
    p.setAttribute('role', 'status');
    p.innerHTML = `Terasa berat? <a href="${alamat('/?3d=0')}">Buka versi ringan</a>`;
    wadah.append(p);
    setTimeout(() => p.remove(), 15000);
  }

  // ---------- Tanda meja ----------
  const tombol = new Map<number, HTMLButtonElement>();
  function pasangTanda(tanda: Tanda[]): void {
    const teks = langkah.map(l => l.querySelector('.kartu-titik')?.getBoundingClientRect()).filter(k => k && k.bottom > 0 && k.top < innerHeight);
    const atas = wadah.getBoundingClientRect().top, dipakai: Tanda[] = [];
    for (const t of tanda) {
      if (dipakai.length >= 9) break;
      const tertutup = teks.some(k => t.x > k!.left - 26 && t.x < k!.right + 26 && t.y + atas > k!.top - 26 && t.y + atas < k!.bottom + 26);
      if (!tertutup && !dipakai.some(u => Math.hypot(u.x - t.x, u.y - t.y) < 50)) dipakai.push(t);
    }
    const ada = new Set(dipakai.map(t => t.meja.id));
    for (const [id, b] of tombol) b.hidden = !ada.has(id);
    for (const { meja, x, y } of dipakai) {
      let b = tombol.get(meja.id);
      if (!b) {
        b = document.createElement('button');
        b.type = 'button';
        b.dataset.id = String(meja.id);
        b.innerHTML = `<span>Meja ${meja.id}</span>`;
        lapisan.append(b);
        tombol.set(meja.id, b);
        b.hidden = false;
      }
      b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  }
  lapisan.addEventListener('click', e => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (b) bukaMeja(Number(b.dataset.id));
  });

  // ---------- Nama area di pandangan atas ----------
  const wadahLabel = satu('.label-ruang'), label = new Map<string, HTMLElement>();
  function pasangLabel(daftar: LabelRuang[]): void {
    wadahLabel.hidden = !daftar.length;
    if (!daftar.length) return;
    const elemen = daftar.map(({ teks }) => {
      let e = label.get(teks);
      if (!e) { e = document.createElement('span'); e.textContent = teks; wadahLabel.append(e); label.set(teks, e); }
      return e;
    });
    const asal = wadah.getBoundingClientRect(), w = asal.width, h = asal.height;
    const halangan = [...main.querySelectorAll('.pembuka > *, .kartu-titik, .ganti-suasana')].map(e => e.getBoundingClientRect())
      .filter(k => k.bottom > asal.top && k.top < asal.bottom)
      .map(k => ({ x: Math.min(tepiTeks(), k.right) / 2 + k.left / 2 - asal.left, y: (k.top + k.bottom) / 2 - asal.top, w: Math.min(tepiTeks(), k.right) - k.left, h: k.height }));
    const tampil = pilihLabel(daftar.map((l, i) => ({ x: l.x, y: l.y, w: elemen[i].offsetWidth, h: elemen[i].offsetHeight })), halangan, w, h);
    for (const [teks, e] of label) if (!daftar.some(l => l.teks === teks)) e.classList.remove('ada');
    daftar.forEach((l, i) => {
      elemen[i].style.transform = `translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px) translate(-50%, -50%)`;
      elemen[i].classList.toggle('ada', tampil[i]);
    });
  }

  // Pindah tempat yang tidak bisa dijalani: layar dipudarkan sebentar.
  let pudar = 0;
  function pindah(kerja: () => void): void {
    clearTimeout(pudar);
    if (diam) { kerja(); return; }
    wadah.classList.add('pudar');
    pudar = window.setTimeout(() => { kerja(); wadah.classList.remove('pudar'); }, 220);
  }

  // ---------- Kartu meja ----------
  // Halaman juga bergeser sendiri saat huruf dan gambar selesai dimuat; itu tidak boleh menutup kartu.
  let digulir = false;
  const tandai = () => { digulir = true; };
  for (const e of ['wheel', 'touchmove', 'pointerdown']) addEventListener(e, tandai, { passive: true, capture: true });
  addEventListener('keydown', e => { if (/^(Arrow|Page|Home|End| )/.test(e.key)) tandai(); });
  let mejaKini: number | null = null, scrollBuka = 0, asal: HTMLElement | null = null;
  function bukaMeja(id: number, langsung = false): void {
    const m = d.meja.find(x => x.id === id)!;
    asal = document.activeElement as HTMLElement | null;
    mejaKini = id;
    scrollBuka = scrollY;
    digulir = false;
    kartu.innerHTML = kartuMeja(m, true) + `<p class="aksi"><button type="button" class="tombol" data-tutup>Kembali ke tur</button><a href="${alamat(`/meja/?${m.lantai === 2 ? 'lantai=2&' : ''}meja=${id}`)}">Lihat di denah</a></p>`;
    kartu.hidden = false;
    akar.classList.add('lihat-meja');
    if (langsung) panggung.keMeja(m, true);
    else if (panggung.perluPindah(m)) pindah(() => { if (mejaKini === id) panggung.keMeja(m, true); });
    else panggung.keMeja(m);
    kartu.focus({ preventScroll: true });
  }
  function tutupMeja(kembalikanFokus = true): void {
    if (mejaKini === null) return;
    mejaKini = null;
    kartu.hidden = true;
    akar.classList.remove('lihat-meja');
    panggung.keMeja(null);
    if (new URLSearchParams(location.search).has('meja')) history.replaceState(null, '', location.pathname);
    if (kembalikanFokus) (asal?.isConnected && !asal.hidden ? asal : wadah).focus({ preventScroll: true });
  }
  kartu.addEventListener('click', e => { if ((e.target as Element).closest('[data-tutup]')) tutupMeja(); });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (akar.classList.contains('pembuka-jalan')) panggung.lewati(); else tutupMeja();
  });

  // ---------- Scroll ----------
  let tengah: number[] = [], titikKini = -1;
  const daftar = [...main.querySelectorAll<HTMLAnchorElement>('.daftar-titik a')], tombolDaftar = satu<HTMLButtonElement>('.buka-daftar');
  function ukur(): void {
    const awal = perjalanan.getBoundingClientRect().top + scrollY;
    tengah = langkah.map((l, i) => i === 0 ? awal : l.getBoundingClientRect().top + scrollY + l.offsetHeight / 2 - innerHeight / 2);
    panggung.ukur();
    ikuti(true);
  }
  let sebelum = 0;
  function ikuti(langsung = false): void {
    const s = posisiTur(tengah, scrollY);
    if (!langsung && !diam && Math.abs(s - sebelum) > 1.6) pindah(() => panggung.keTitik(posisiTur(tengah, scrollY), true));
    else panggung.keTitik(s, langsung);
    sebelum = s;
    const n = Math.round(s);
    if (n === titikKini) return;
    titikKini = n;
    langkah.forEach((l, i) => l.classList.toggle('kini', i === n));
    daftar.forEach((a, i) => { if (i + 1 === n) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
    tombolDaftar.textContent = n ? `Titik ${n} dari ${daftar.length}` : 'Daftar titik';
    akar.classList.toggle('di-tur', n > 0);
  }
  addEventListener('scroll', () => {
    if (akar.classList.contains('pembuka-jalan') && scrollY > 8) panggung.lewati();
    if (mejaKini !== null && digulir && Math.abs(scrollY - scrollBuka) > 60) tutupMeja(false);
    ikuti();
  }, { passive: true });

  const keTitik = (n: number) => scrollTo({ top: tengah[n], behavior: 'instant' });
  satu('.daftar-titik').addEventListener('click', e => {
    const a = (e.target as Element).closest('a');
    if (!a) return;
    e.preventDefault();
    tutupMeja(false);
    keTitik(daftar.indexOf(a) + 1);
    akar.classList.remove('daftar-buka');
    tombolDaftar.setAttribute('aria-expanded', 'false');
  });
  tombolDaftar.addEventListener('click', () => tombolDaftar.setAttribute('aria-expanded', String(akar.classList.toggle('daftar-buka'))));
  document.querySelector('header a[href$="#tur"]')?.addEventListener('click', e => { e.preventDefault(); keTitik(1); });

  // ---------- Siang dan malam ----------
  const suasana = satu<HTMLButtonElement>('.ganti-suasana');
  suasana.addEventListener('click', () => {
    const malam = akar.classList.toggle('malam');
    suasana.setAttribute('aria-pressed', String(malam));
    panggung.aturMalam(malam);
  });

  // ---------- Pembuka ----------
  const selesai = () => { akar.classList.remove('pembuka-jalan'); sudah.set(); };
  satu('[data-lewati]').addEventListener('click', () => { panggung.lewati(); satu('[data-ulang]').focus({ preventScroll: true }); });
  satu('[data-ulang]').addEventListener('click', () => {
    scrollTo({ top: 0, behavior: 'instant' });
    akar.classList.add('pembuka-jalan');
    panggung.putarPembuka(selesai);
    satu('[data-lewati]').focus({ preventScroll: true });
  });

  await muat.penuhi();
  new ResizeObserver(ukur).observe(wadah);
  new IntersectionObserver(([e]) => panggung.tampil(e.isIntersecting)).observe(wadah);
  ukur();
  if (mejaAwal) { keTitik(titikTerdekat(mejaAwal)); ikuti(true); bukaMeja(mejaAwal.id, true); }
  else if (location.hash === '#tur') { keTitik(1); ikuti(true); }
  if (perluPembuka && scrollY <= 8) panggung.putarPembuka(selesai); else akar.classList.remove('pembuka-jalan');
  akar.classList.add('siap-3d');
  muat.tutup();
  if (import.meta.env.DEV) Object.assign(window, { panggung });
}
