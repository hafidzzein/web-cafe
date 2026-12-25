// Benda hasil pindaian (Poly Haven, CC0) dan orang (Microsoft Rocketbox, MIT). Berkasnya dibuat oleh alat/model.py dan alat/orang.py.
import { alamat } from '../lib/alamat';
import { ambilBiner } from './biner';
import { BufferAttribute, BufferGeometry, SRGBColorSpace, type Texture } from 'three';
import { cobaLagi, muatGambar } from './muat';

export interface InfoBagian {
  kunci: string; model: string; n: number; i: number; tembus: boolean;
  lo: number[]; hi: number[]; ulo: number[]; uhi: number[];
  pos: number; nor: number; uv: number; warna: number; indeks: number;
}
export interface Bagian { kunci: string; tembus: boolean; bentuk: BufferGeometry; peta?: Texture }
export type Benda = Record<string, Bagian[]>;

export function uraiBenda(info: InfoBagian[], isi: ArrayBuffer): Benda {
  const hasil: Benda = {};
  const rentang = (a: Uint16Array, lo: number[], hi: number[], k: number) => Float32Array.from(a, (v, i) => lo[i % k] + v / 65535 * (hi[i % k] - lo[i % k]));
  for (const b of info) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(rentang(new Uint16Array(isi, b.pos, b.n * 3), b.lo, b.hi, 3), 3));
    g.setAttribute('normal', new BufferAttribute(Float32Array.from(new Int8Array(isi, b.nor, b.n * 3), v => v / 127), 3));
    g.setAttribute('uv', new BufferAttribute(rentang(new Uint16Array(isi, b.uv, b.n * 2), b.ulo, b.uhi, 2), 2));
    g.setAttribute('color', new BufferAttribute(Float32Array.from(new Uint8Array(isi, b.warna, b.n * 3), v => v / 255), 3));
    g.setIndex(new BufferAttribute(new Uint16Array(isi, b.indeks, b.i), 1));
    (hasil[b.model] ??= []).push({ kunci: b.kunci, tembus: b.tembus, bentuk: g });
  }
  return hasil;
}

export async function muatBenda(ringan = false): Promise<Benda> {
  const ambil = (nama: string) => cobaLagi(async () => {
    const r = await fetch(alamat(`/ruang/${nama}`));
    if (!r.ok) throw new Error(`${nama}: ${r.status}`);
    return r;
  });
  const kemasan = await Promise.all(['benda', 'orang'].map(async nama => uraiBenda(...await Promise.all([ambil(`${nama}.json`).then(r => r.json() as Promise<InfoBagian[]>), ambilBiner(`${nama}.dat`)]))));
  const benda: Benda = Object.assign({}, ...kemasan);
  await Promise.all(Object.values(benda).flat().map(async b => {
    b.peta = await muatGambar(alamat(`/ruang/benda/${b.kunci}.webp`), ringan ? 256 : undefined);
    b.peta.colorSpace = SRGBColorSpace;
    b.peta.anisotropy = ringan ? 1 : 4;
  }));
  return benda;
}
