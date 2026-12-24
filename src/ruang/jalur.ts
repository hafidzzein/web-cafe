import { CatmullRomCurve3, Vector3 } from 'three';
import type { Denah, Meja } from '../data/tipe';
import { diDalam, dindingPenuh, jarakKeGaris, terhalang, TINGGI } from './bangunan';

type V = [x: number, tinggi: number, y: number];
interface Simpul { mata: V; lihat: V; titik?: number }

const A = 1.65, B = TINGGI + 1.65;
const PUSAT: V = [9, 0.6, 6.5];

/**
 * Jalur berjalan. `titik` menandai pemberhentian: 0 = pandangan atas, 1 sampai 9 = titik tur.
 * Kalau bentuk ruangan di denah.json berubah, jalur ini harus disetel ulang. `npm test` memeriksanya.
 */
const SIMPUL: Simpul[] = [
  { mata: [26, 17.5, 29], lihat: PUSAT, titik: 0 },
  { mata: [17, 9, 27], lihat: [9, 1.4, 8] },
  { mata: [9.4, 2.6, 21], lihat: [8.6, 1.6, 8] },
  { mata: [8.3, A, 15.5], lihat: [8.7, 1.6, 6] },
  { mata: [8.3, A, 12.2], lihat: [9, 1.75, 6], titik: 1 },
  { mata: [7.9, A, 11.4], lihat: [5, 1.4, 9.4] },
  { mata: [7.5, A, 11], lihat: [3.4, 1.35, 10.6], titik: 2 },
  { mata: [8.4, A, 9.6], lihat: [10, 1.3, 5.5] },
  { mata: [11.3, A, 9.1], lihat: [15.2, 0.95, 5.6], titik: 3 },
  { mata: [12.1, A, 8.6], lihat: [14.2, 1.1, 4.4] },
  { mata: [12.45, A, 7.6], lihat: [12.2, 1.4, 3] },
  { mata: [12.45, A, 4.6], lihat: [10, 1.6, 4] },
  { mata: [12.1, A, 3.6], lihat: [8.6, 1.75, 6.2], titik: 4 },
  { mata: [10.4, A, 3.2], lihat: [8, 1.4, 3.4] },
  { mata: [8.3, A, 3.45], lihat: [11.4, 1.2, 1.3], titik: 5 },
  { mata: [10.4, A, 3.55], lihat: [14.5, 1.3, 4.4] },
  { mata: [12.3, A, 4.2], lihat: [13, 1.3, 8] },
  { mata: [12.45, A, 7.8], lihat: [13.6, 1.3, 12] },
  { mata: [12.9, A, 9.7], lihat: [16.4, 1.4, 11.4] },
  { mata: [13.9, A, 10.6], lihat: [17.3, 1.7, 10.4] },
  { mata: [15.6, A, 11.35], lihat: [17.35, 2.4, 8.4], titik: 6 },
  { mata: [16.7, A, 12.4], lihat: [17.4, 2.7, 8] },
  { mata: [17.35, A + 0.2, 11.75], lihat: [17.35, 3.4, 7] },
  { mata: [17.35, A + 1.7, 9.6], lihat: [17.2, 4.4, 5] },
  { mata: [17.3, B, 7.1], lihat: [15.5, 4.7, 5] },
  { mata: [16.7, B, 6.5], lihat: [12, 4.5, 7] },
  { mata: [15.9, B, 7.3], lihat: [10, 4.4, 7.5] },
  { mata: [14.4, B, 8.45], lihat: [9, 4.4, 6.6] },
  { mata: [12.5, B, 8.5], lihat: [9.4, 4.1, 5.6], titik: 7 },
  { mata: [12.4, B, 7], lihat: [13, 4.3, 1] },
  { mata: [12.4, B, 3.7], lihat: [15.2, 4.15, 0.6], titik: 8 },
  { mata: [12.35, B, 4.6], lihat: [11.6, 4.4, 9] },
  { mata: [12.2, B, 7.4], lihat: [8, 4.4, 9.6] },
  { mata: [10.5, B, 8.75], lihat: [4, 4.4, 9.6] },
  { mata: [6.6, B, 8.8], lihat: [4, 4.4, 10.8] },
  { mata: [5.75, B, 10.4], lihat: [2, 4.4, 11.2] },
  { mata: [4.6, B, 11.05], lihat: [0, 4.6, 11.4] },
  { mata: [3.6, B + 0.5, 11.3], lihat: [0, 4.6, 12] },
  { mata: [1, B + 3.2, 16], lihat: [6, 3.6, 9] },
  { mata: [-1, B + 7.2, 24], lihat: [8.4, 2.4, 7] },
  { mata: [-7.5, 18.5, 30], lihat: [9, 1.8, 6.5], titik: 9 },
];

export const JUMLAH_TITIK = 10;
const kurva = (ambil: (s: Simpul) => V) =>
  new CatmullRomCurve3(SIMPUL.map(s => new Vector3(...ambil(s))), false, 'centripetal');
const MATA = kurva(s => s.mata), LIHAT = kurva(s => s.lihat);
const POSISI = Array.from({ length: JUMLAH_TITIK }, (_, i) => SIMPUL.findIndex(s => s.titik === i));

export interface Pandangan { mata: Vector3; lihat: Vector3 }

/** s: posisi di jalur, dari 0 sampai 9. Bilangan bulat berarti tepat di titik tur. */
export function pandanganTur(s: number, ke: Pandangan = { mata: new Vector3(), lihat: new Vector3() }): Pandangan {
  const aman = Math.max(0, Math.min(JUMLAH_TITIK - 1, s));
  const i = Math.min(JUMLAH_TITIK - 2, Math.floor(aman)), f = aman - i;
  const a = POSISI[i], b = POSISI[i + 1];
  // Jarak antar simpul tidak sama; pakai panjang kumulatif supaya kecepatan jalannya rata.
  const panjang = PANJANG.slice(a, b + 1).map(p => p - PANJANG[a]);
  const target = f * panjang.at(-1)!;
  let j = 0;
  while (j < panjang.length - 2 && panjang[j + 1] < target) j++;
  const t = (a + j + (target - panjang[j]) / (panjang[j + 1] - panjang[j])) / (SIMPUL.length - 1);
  MATA.getPoint(Math.min(1, t), ke.mata);
  LIHAT.getPoint(Math.min(1, t), ke.lihat);
  return ke;
}
const PANJANG = SIMPUL.reduce<number[]>((p, s, i) => {
  if (i) p.push(p[i - 1] + new Vector3(...s.mata).distanceTo(new Vector3(...SIMPUL[i - 1].mata)));
  return p;
}, [0]);

const lantaiTitik = (s: number): 0 | 1 | 2 => (s < 0.8 || s > 8.55 ? 0 : s < 6.55 ? 1 : 2);
export { lantaiTitik };

/**
 * Halaman awal di laptop: ruang ditaruh di sisi kanan teks. `jauh` = pengali jarak kamera, `geser` = geseran ke kanan (piksel).
 * Pada jarak asli, lebar ruang di layar sekitar 1,15 kali tinggi layar.
 */
export function bingkaiAwal(lebar: number, tinggi: number, tepiTeks: number): { jauh: number; geser: number } {
  const sisa = Math.max(1, lebar - tepiTeks - 24);
  return { jauh: Math.max(1, 1.15 * tinggi / sisa), geser: tepiTeks / 2 };
}

/** Titik tur yang paling dekat dengan meja, dipakai saat datang dari halaman Cari meja. */
export function titikTerdekat(m: Meja): number {
  const calon = m.lantai === 1 ? [1, 2, 3, 4, 5, 6] : [7, 8];
  const jarak = (i: number) => { const p = pandanganTur(i).mata; return Math.hypot(p.x - m.x - m.w / 2, p.z - m.y - m.h / 2); };
  return calon.reduce((a, b) => (jarak(b) < jarak(a) ? b : a));
}

/** Mencari tempat berdiri yang bebas dinding dan perabot, dengan pandangan ke meja. */
export function pandanganMeja(m: Meja, d: Denah): Pandangan {
  const pusat = { x: m.x + m.w / 2, y: m.y + m.h / 2 };
  const dasar = m.lantai === 1 ? 0 : TINGGI;
  const dinding = dindingPenuh(d, m.lantai);
  const perabot = d.meja.filter(x => x.lantai === m.lantai);
  const l = d.lantai.find(x => x.nomor === m.lantai)!;
  const padat = [d.taman, d.tangga, ...(l.bar ? [l.bar] : []), ...(l.rak ? [l.rak] : [])];
  // Dari arah kursi, supaya permukaan meja dan kursinya terlihat.
  const sisi = Object.keys(m.kursi)[0];
  const depan = m.zona === 'bilik' ? m.pintu ?? 'bawah' : sisi;
  const arah = { bawah: Math.PI / 2, atas: -Math.PI / 2, kanan: 0, kiri: Math.PI }[depan as 'atas'];
  let terbaik: { nilai: number; x: number; y: number } | null = null;
  for (let i = 0; i < 48; i++) {
    for (const r of [1.6, 1.9, 2.2, 2.6, 3]) {
      const sudut = arah + i * Math.PI / 24;
      const p = { x: pusat.x + Math.cos(sudut) * r, y: pusat.y + Math.sin(sudut) * r };
      if (p.x < 0.3 || p.y < 0.3 || p.x > l.w - 0.3 || p.y > l.h - 0.3) continue;
      if (terhalang(p, pusat, dinding) || dinding.some(g => jarakKeGaris(p, g) < 0.25)) continue;
      if (padat.some(k => diDalam(p, k, 0.25))) continue;
      if (perabot.some(k => k.zona === 'bilik' && k !== m && diDalam(p, k, 0.1))) continue;
      const diAtas = perabot.some(k => k !== m && diDalam(p, k, 0.3));
      const beda = Math.abs(Math.atan2(Math.sin(sudut - arah), Math.cos(sudut - arah)));
      const nilai = Math.abs(beda - 0.6) + Math.abs(r - 2.2) * 0.5 + (diAtas ? 1.5 : 0);
      if (!terbaik || nilai < terbaik.nilai) terbaik = { nilai, ...p };
    }
  }
  if (!terbaik) throw new Error(`Meja ${m.id}: tidak ada tempat kamera yang bebas`);
  return {
    mata: new Vector3(terbaik.x, dasar + 1.75, terbaik.y),
    lihat: new Vector3(pusat.x, dasar + 0.72, pusat.y),
  };
}
