import { alamat } from '../lib/alamat';
import type { Denah, Meja } from '../data/tipe';
import { jumlahKursi } from '../lib/meja';
import { ingatLambat } from '../lib/perangkat';
import { kartuDuduk, letakKursi } from '../tampilan/kartuDuduk';
import { pasangLayarMuat } from '../tampilan/layarMuat';
import { pilihLabel, type LabelRuang } from '../ruang/label';
import type { Arah } from '../ruang/duduk';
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
  let kursiTerbaik: typeof import('../ruang/duduk').kursiTerbaik;
  try {
    const [a, b, c] = await Promise.all([import('../ruang/panggung'), import('../ruang/jalur'), import('../ruang/duduk')]);
    kursiTerbaik = c.kursiTerbaik;
    titikTerdekat = b.titikTerdekat;
    panggung = await a.Panggung.buat(kanvas, d, { onTanda: pasangTanda, onLabel: pasangLabel, onArah: tandaiArah, onGagal: matikan, onLambat: tawarkanRingan, tepiTeks, hemat }, muat.maju);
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
  const antre: (() => void)[] = [];
  function pindah(kerja: () => void): void {
    clearTimeout(pudar);
    if (diam) { kerja(); return; }
    wadah.classList.add('pudar');
    // Pindah lagi sebelum pudarnya selesai tidak membatalkan yang pertama.
    antre.push(kerja);
    pudar = window.setTimeout(() => { for (const k of antre.splice(0)) k(); wadah.classList.remove('pudar'); }, 220);
  }

  // ---------- Duduk di meja ----------
  // Halaman juga bergeser sendiri saat huruf dan gambar selesai dimuat; itu tidak boleh menutup kartu.
  let digulir = false;
  const tandai = () => { digulir = true; };
  for (const e of ['wheel', 'touchmove', 'pointerdown']) addEventListener(e, tandai, { passive: true, capture: true });
  addEventListener('keydown', e => { if (/^(Arrow|Page|Home|End| )/.test(e.key)) tandai(); });
  let mejaKini: Meja | null = null, kursiKini = 0, scrollBuka = 0, asal: HTMLElement | null = null;
  function bukaMeja(id: number, langsung = false, kursi: number | null = null): void {
    const m = d.meja.find(x => x.id === id)!;
    const pindahan = !!mejaKini;
    if (!pindahan) asal = document.activeElement as HTMLElement | null;
    mejaKini = m;
    kursiKini = kursi ?? kursiTerbaik(m, d);
    scrollBuka = scrollY;
    digulir = false;
    kartu.innerHTML = kartuDuduk(m, kursiKini);
    kartu.hidden = false;
    akar.classList.add('lihat-meja');
    if (langsung) panggung.keMeja(m, kursiKini, true);
    else if (pindahan || panggung.perluPindah(m, kursiKini)) pindahKursi();
    else panggung.keMeja(m, kursiKini);
    kartu.focus({ preventScroll: true });
  }
  const pindahKursi = () => pindah(() => { if (mejaKini) panggung.keMeja(mejaKini, kursiKini, true); });
  function tutupMeja(kembalikanFokus = true): void {
    if (!mejaKini) return;
    const terputus = panggung.perluPindah(mejaKini, kursiKini);
    mejaKini = null;
    kartu.hidden = true;
    akar.classList.remove('lihat-meja');
    if (terputus) pindah(() => { if (!mejaKini) panggung.keMeja(null, 0, true); }); else panggung.keMeja(null);
    if (new URLSearchParams(location.search).has('meja')) history.replaceState(null, '', location.pathname);
    if (kembalikanFokus) (asal?.isConnected && !asal.hidden ? asal : wadah).focus({ preventScroll: true });
  }
  function tandaiArah(arah: Arah): void {
    for (const b of kartu.querySelectorAll<HTMLElement>('[data-arah]')) b.setAttribute('aria-pressed', String(b.dataset.arah === arah));
  }
  kartu.addEventListener('click', e => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (!b || !mejaKini) return;
    if (b.dataset.tutup !== undefined) tutupMeja();
    else if (b.dataset.arah) panggung.lihatKe(b.dataset.arah as Arah);
    else if (b.dataset.kursi !== undefined) {
      kursiKini = (kursiKini + 1) % jumlahKursi(mejaKini);
      kartu.querySelector('[data-letak]')!.textContent = letakKursi(mejaKini, kursiKini);
      pindahKursi();
    }
  });

  // Geser gambar untuk menoleh: gambarnya ikut ditarik, jadi geser ke kanan berarti menoleh ke kiri.
  let jari: { id: number; x: number; y: number; jauh: number } | null = null;
  wadah.addEventListener('pointerdown', e => {
    if ((jari && jari.id !== e.pointerId) || e.button !== 0 || (e.target as Element).closest('button, a, #kartu-3d')) return;
    jari = { id: e.pointerId, x: e.clientX, y: e.clientY, jauh: 0 };
    if (!mejaKini) return;
    wadah.setPointerCapture(e.pointerId);
    wadah.classList.add('digeser');
  });
  wadah.addEventListener('pointermove', e => {
    // Tombol tetikus dilepas di luar gambar.
    if (jari && !e.buttons) jari = null;
    if (e.pointerId !== jari?.id) {
      if (!jari && e.pointerType === 'mouse') wadah.classList.toggle('bisa-duduk', !!kursiDi(e));
      return;
    }
    jari.jauh += Math.abs(e.clientX - jari.x) + Math.abs(e.clientY - jari.y);
    // Layar HP sempit, jadi satu geseran memutar lebih jauh.
    const tiapPiksel = e.pointerType === 'mouse' ? 0.0035 : 0.0065;
    if (mejaKini) panggung.menoleh((e.clientX - jari.x) * tiapPiksel, (e.clientY - jari.y) * tiapPiksel, true);
    jari.x = e.clientX;
    jari.y = e.clientY;
  });
  // Klik tanpa menggeser: duduk di kursi atau meja yang diklik.
  const kursiDi = (e: PointerEvent) => {
    if ((e.target as Element).closest('button, a, #kartu-3d, .titik-tur')) return null;
    const k = wadah.getBoundingClientRect();
    return panggung.kursiDi(e.clientX - k.left, e.clientY - k.top);
  };
  wadah.addEventListener('pointerup', e => {
    if (e.pointerId !== jari?.id || jari.jauh > 8) return;
    const kena = kursiDi(e);
    if (!kena || (kena.meja === mejaKini && (kena.kursi ?? kursiKini) === kursiKini)) return;
    wadah.classList.remove('bisa-duduk');
    bukaMeja(kena.meja.id, false, kena.kursi);
  });
  for (const akhir of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) wadah.addEventListener(akhir, e => {
    if (e.pointerId === jari?.id) { jari = null; wadah.classList.remove('digeser'); }
  });
  const PANAH: Record<string, [number, number]> = { ArrowLeft: [0.26, 0], ArrowRight: [-0.26, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2] };
  addEventListener('keydown', e => {
    const p = PANAH[e.key];
    if (!mejaKini || !p || e.ctrlKey || e.altKey || e.metaKey || !(wadah.contains(document.activeElement) || document.activeElement === document.body)) return;
    e.preventDefault();
    panggung.menoleh(...p);
  });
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
    if (mejaKini && digulir && Math.abs(scrollY - scrollBuka) > 60) tutupMeja(false);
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
