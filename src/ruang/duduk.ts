import { Box3, Ray, Vector3 } from 'three';
import type { Denah, Meja, Zona } from '../data/tipe';
import { posisiKursi } from '../lib/meja';
import { dindingPenuh, terhalang, TINGGI } from './bangunan';
import { HADAP, tempatOrang } from './orang';

/** Arah pandang orang duduk. putar: 0 menghadap +z, bertambah = menoleh ke kiri. tunduk: negatif = ke bawah. */
export interface Pandang { putar: number; tunduk: number }
/** Satu tempat duduk. `putar` = arah hadap ke meja. */
export interface Duduk { mata: Vector3; putar: number; x: number; y: number; terisi: boolean }

/** Tinggi mata orang duduk. Kursi santai di pojok baca lebih rendah. */
const TINGGI_MATA = (z: Zona) => (z === 'baca' ? 1.1 : 1.2);
/** Mata sedikit di depan pusat kursi, bebas dari sandarannya. */
const MAJU = 0.08;

export function kursiMeja(m: Meja, d: Denah): Duduk[] {
  const orang = tempatOrang(d).filter(o => o.lantai === m.lantai);
  return posisiKursi(m).map(({ x, y, sisi }) => {
    const putar = HADAP[sisi];
    return {
      x, y, putar,
      mata: new Vector3(x + Math.sin(putar) * MAJU, (m.lantai === 2 ? TINGGI : 0) + TINGGI_MATA(m.zona), y + Math.cos(putar) * MAJU),
      terisi: orang.some(o => Math.hypot(o.x - x, o.y - y) < 0.1),
    };
  });
}

/** Kursi yang pertama ditempati: kosong, pandangan ke depannya lega, dan tidak tepat berhadapan dengan orang. */
export function kursiTerbaik(m: Meja, d: Denah): number {
  const dinding = dindingPenuh(d, m.lantai), orang = tempatOrang(d).filter(o => o.lantai === m.lantai);
  const nilai = kursiMeja(m, d).map(k => {
    const maju = (r: number) => ({ x: k.mata.x + Math.sin(k.putar) * r, y: k.mata.z + Math.cos(k.putar) * r });
    let lega = 0;
    while (lega < 6 && !terhalang({ x: k.mata.x, y: k.mata.z }, maju(lega + 0.5), dinding)) lega += 0.5;
    const hadapan = maju(1.5);
    return lega - (k.terisi ? 100 : 0) - (orang.some(o => Math.hypot(o.x - hadapan.x, o.y - hadapan.y) < 0.6) ? 3 : 0);
  });
  return nilai.indexOf(Math.max(...nilai));
}

export const ARAH = ['kiri', 'depan', 'kanan', 'belakang', 'bawah'] as const;
export type Arah = (typeof ARAH)[number];
const BELOK: Record<Arah, number> = { depan: 0, kiri: Math.PI / 2, kanan: -Math.PI / 2, belakang: Math.PI, bawah: 0 };

/** hadap: arah kursi ke mejanya. */
export const pandangKe = (a: Arah, hadap: number): Pandang =>
  ({ putar: hadap + BELOK[a], tunduk: a === 'bawah' ? -1.15 : a === 'depan' ? -0.22 : -0.1 });

/** Nama arah yang sedang dilihat. */
export function arahKini(p: Pandang, hadap: number): Arah {
  if (p.tunduk < -0.85) return 'bawah';
  const seperempat = Math.round((p.putar - hadap) / (Math.PI / 2));
  return (['depan', 'kiri', 'belakang', 'kanan'] as const)[((seperempat % 4) + 4) % 4];
}

/** Hampir tegak lurus ke bawah dan ke atas, tapi tidak sampai terbalik. */
export const batasiTunduk = (t: number) => Math.max(-1.4, Math.min(1.2, t));

/** Sudut yang sama dengan `tuju`, tapi paling dekat dari `kini`. */
export const putarTerdekat = (kini: number, tuju: number) => tuju + Math.round((kini - tuju) / (2 * Math.PI)) * 2 * Math.PI;

/** Titik 2 m di depan mata ke arah pandang. */
export function titikLihat(mata: Vector3, p: Pandang, ke = new Vector3()): Vector3 {
  const datar = Math.cos(p.tunduk);
  return ke.set(Math.sin(p.putar) * datar, Math.sin(p.tunduk), Math.cos(p.putar) * datar).multiplyScalar(2).add(mata);
}

/** Kursi atau meja pertama yang dikenai garis pandang. `kursi` null berarti yang kena mejanya. */
export function kursiKena(asal: Vector3, arah: Vector3, d: Denah, lantai: 1 | 2): { meja: Meja; kursi: number | null } | null {
  const sinar = new Ray(asal, arah.clone().normalize()), dasar = lantai === 2 ? TINGGI : 0, kena = new Vector3();
  let dekat = Infinity, hasil: ReturnType<typeof kursiKena> = null;
  const coba = (x: number, z: number, w: number, h: number, bawah: number, atas: number, isi: NonNullable<typeof hasil>) => {
    const kotak = new Box3(new Vector3(x, dasar + bawah, z), new Vector3(x + w, dasar + atas, z + h));
    if (kotak.containsPoint(asal) || !sinar.intersectBox(kotak, kena)) return;
    const jauh = kena.distanceTo(asal);
    if (jauh < dekat) { dekat = jauh; hasil = isi; }
  };
  for (const meja of d.meja.filter(m => m.lantai === lantai)) {
    if (meja.zona === 'bilik') coba(meja.x + 0.08, meja.y + 0.08, meja.w - 0.16, 0.52, 0.65, 0.8, { meja, kursi: null });
    else coba(meja.x, meja.y, meja.w, meja.h, meja.zona === 'baca' ? 0.35 : 0.65, meja.zona === 'baca' ? 0.5 : 0.8, { meja, kursi: null });
    posisiKursi(meja).forEach((k, kursi) => coba(k.x - 0.27, k.y - 0.27, 0.54, 0.54, 0, 0.92, { meja, kursi }));
  }
  if (!hasil) return null;
  const titik = sinar.at(dekat, kena);
  return terhalang({ x: asal.x, y: asal.z }, { x: titik.x, y: titik.z }, dindingPenuh(d, lantai)) ? null : hasil;
}
