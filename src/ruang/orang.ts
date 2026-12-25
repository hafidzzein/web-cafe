import { CapsuleGeometry, ConeGeometry, type Group, Matrix4, type Mesh, Quaternion, SphereGeometry, Vector3 } from 'three';
import type { Denah, Meja, Sisi } from '../data/tipe';
import { posisiKursi } from '../lib/meja';
import { TINGGI } from './bangunan';
import { pandanganTur } from './jalur';
import { letak, Pahat } from './pahat';
import { taruh } from './perabot';

type Sikap = 'ketik' | 'baca' | 'barista';
/** Orang di dalam ruang. `putar` = arah hadap, 0 menghadap +z. */
export interface Orang { lantai: 1 | 2; x: number; y: number; putar: number; berdiri: boolean; ragam: number; sikap: Sikap }

/** Arah hadap kursi di tiap sisi meja. */
export const HADAP: Record<Sisi, number> = { atas: 0, bawah: Math.PI, kiri: Math.PI / 2, kanan: -Math.PI / 2 };

/** Yang di depannya ada laptop mengetik, sisanya membaca atau minum. Polanya sama dengan barang di meja (benda.ts). */
const sikapDi = (m: Meja, i: number): Sikap => (m.zona !== 'teras' && (m.zona === 'bilik' || (m.id * 7 + i * 3) % 5 < 3) ? 'ketik' : 'baca');

/** Kira-kira sepertiga kursi terisi. Polanya tetap dari nomor meja, jadi tidak berubah tiap dimuat. */
export function tempatOrang(d: Denah): Orang[] {
  const hasil: Orang[] = d.meja.filter(m => m.zona !== 'baca').flatMap(m => posisiKursi(m).flatMap((k, i) =>
    (m.id * 7 + i * 11) % 10 < 3 ? [{ lantai: m.lantai, x: k.x, y: k.y, putar: HADAP[k.sisi], berdiri: false, ragam: m.id + i * 5, sikap: sikapDi(m, i) }] : []));
  // Kursi yang dilewati kamera tur dibiarkan kosong, lebih lega lagi di tempat kameranya berhenti.
  for (let i = 90; i < 880; i++) {
    const s = i / 100, jarak = i % 100 ? 0.6 : 2.2, { mata } = pandanganTur(s), lantai = mata.y > TINGGI + 0.4 ? 2 : 1;
    if (mata.y - (lantai === 2 ? TINGGI : 0) > 2) continue;
    for (let j = hasil.length - 1; j >= 0; j--) if (hasil[j].lantai === lantai && Math.hypot(hasil[j].x - mata.x, hasil[j].y - mata.z) < jarak) hasil.splice(j, 1);
  }
  // Barista di belakang bar, menghadap ruang.
  const bar = d.lantai.find(l => l.nomor === 1)?.bar;
  if (bar) hasil.push({ lantai: 1, x: bar.x - 0.35, y: bar.y + 2, putar: Math.PI / 2, berdiri: true, ragam: 3, sikap: 'barista' });
  return hasil;
}

const BAJU = ['#7d8f69', '#c9774f', '#41606f', '#d9b45e', '#e6dccb', '#6f5a7e', '#8f4a3c'];
const KULIT = ['#c58c63', '#a8714c', '#d9a57c'];
const CELANA = ['#2f3a4a', '#4b4038', '#59636b'];
const RAMBUT = ['#241914', '#3a2720'];

/** Sosok sederhana, dipakai hanya kalau berkas orang tidak bisa dimuat. */
function sosok(o: Orang): Pahat {
  const p = new Pahat(), n = o.ragam, baju = BAJU[n % 7], kulit = KULIT[n % 3], celana = CELANA[n % 3], kerudung = n % 4 === 1;
  const ruas = (warna: string, a: [number, number, number], b: [number, number, number], r: number) => {
    const dari = new Vector3(...a), arah = new Vector3(...b).sub(dari), panjang = arah.length();
    p.tambah('polos', new CapsuleGeometry(r, panjang, 1, 7), warna, new Matrix4().compose(
      dari.addScaledVector(arah, 0.5), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), arah.normalize()), new Vector3(1, 1, 1)));
  };
  const bola = (warna: string, x: number, y: number, z: number, r: number, sx = 1, sy = 1, sz = 1) =>
    p.tambah('polos', new SphereGeometry(r, r > 0.08 ? 12 : 6, r > 0.08 ? 8 : 4), warna, new Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z));
  const pinggul = o.berdiri ? 0.92 : 0.56, bahu = pinggul + 0.4, kepala = bahu + 0.2;
  for (const s of [-1, 1]) {
    const x = s * 0.09;
    if (o.berdiri) ruas(celana, [x, pinggul, 0], [x, 0.1, 0], 0.07);
    else { ruas(celana, [x, pinggul, 0], [x, pinggul - 0.02, 0.38], 0.072); ruas(celana, [x, pinggul - 0.03, 0.39], [x, 0.1, 0.36], 0.052); }
    bola('#e8e2d6', x, 0.045, o.berdiri ? 0.05 : 0.41, 0.055, 0.9, 0.75, 1.9);
    // Lengan menuju papan ketik, atau meja bar.
    const tangan: [number, number, number] = o.berdiri ? [s * 0.14, 1.12, 0.32] : [s * 0.09, 0.8, 0.46], siku: [number, number, number] = [s * 0.235, bahu - 0.24, 0.12];
    ruas(baju, [s * 0.175, bahu - 0.02, 0], siku, 0.048);
    ruas(baju, siku, tangan, 0.038);
    bola(kulit, ...tangan, 0.042);
  }
  ruas(baju, [0, pinggul + 0.05, 0], [0, bahu - 0.09, 0.01], 0.135);
  ruas(baju, [-0.12, bahu - 0.03, 0], [0.12, bahu - 0.03, 0], 0.065);
  if (o.berdiri) p.kotak('polos', '#3a2114', -0.13, pinggul - 0.35, 0.12, 0.26, 0.62, 0.035, 0.015);
  ruas(kulit, [0, bahu, 0], [0, bahu + 0.12, 0.01], 0.045);
  bola(kulit, 0, kepala, 0.025, 0.098, 0.92, 1.15, 1);
  if (kerudung) {
    const warna = BAJU[(n + 3) % 7];
    bola(warna, 0, kepala + 0.012, -0.018, 0.122, 0.96, 1.12, 1);
    p.tambah('polos', new ConeGeometry(0.2, 0.26, 10, 1), warna, new Matrix4().makeScale(1, 1, 0.8).setPosition(0, bahu + 0.06, 0.01));
  } else {
    const warna = RAMBUT[n % 2];
    bola(warna, 0, kepala + 0.03, -0.018, 0.108, 0.98, 1.08, 1);
    if (n % 3 === 0) ruas(warna, [0, kepala, -0.07], [0, bahu + 0.03, -0.09], 0.06);
  }
  return p;
}

export function pahatOrang(d: Denah, lantai: 1 | 2): Pahat {
  const p = new Pahat(), urut: Record<Sikap, number> = { ketik: 0, baca: 0, barista: 0 }, macam = { ketik: 5, baca: 3 };
  // Digilir, supaya dua orang yang sama tidak duduk berdekatan.
  for (const o of tempatOrang(d)) {
    const nama = o.sikap === 'barista' ? 'barista' : `${o.sikap}${urut[o.sikap]++ % macam[o.sikap] + 1}`;
    if (o.lantai === lantai && !taruh(p, nama, o.x, 0, o.y, o.putar)) p.tempel(sosok(o), letak(o.x, 0, o.y, o.putar));
  }
  return p;
}

/** Menyembunyikan orang di satu kursi supaya pengunjung bisa duduk di situ. `null` mengembalikan semuanya. */
export function kosongkanKursi(grup: Group, d: Denah, lantai: 1 | 2, kursi: { x: number; y: number } | null): void {
  const daftar = tempatOrang(d).filter(o => o.lantai === lantai);
  const pergi = kursi ? daftar.findIndex(o => Math.hypot(o.x - kursi.x, o.y - kursi.y) < 0.1) : -1;
  if (pergi < 0 && !grup.userData.dikosongkan) return;
  grup.userData.dikosongkan = pergi >= 0;
  for (const { geometry: g } of grup.children as Mesh[]) {
    const p = g.attributes.position, asli = (g.userData.asli ??= p.array.slice()) as Float32Array;
    p.array.set(asli);
    if (pergi >= 0) for (let i = 0; i < p.count; i++) {
      // Semua orang satu bentuk gabungan: tiap titik milik orang terdekatnya.
      let milik = 0, dekat = Infinity;
      daftar.forEach((o, j) => { const q = Math.hypot(p.getX(i) - o.x, p.getZ(i) - o.y); if (q < dekat) { dekat = q; milik = j; } });
      if (milik === pergi) p.setXYZ(i, 0, -9, 0);
    }
    p.needsUpdate = true;
  }
}
