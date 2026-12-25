import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Euler, Group, Matrix4, Mesh, PlaneGeometry, Quaternion, Vector3, type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import lembar from './gambar.json';

export type Bahan = 'polos' | 'plester' | 'kayu' | 'lantai' | 'batu' | 'ubin' | 'kain' | 'kulit' | 'paving' | 'logam' | 'baja' | 'kaca' | 'gelas' | 'gambar' | 'layar' | 'nyala' | 'daun' | 'pepaga' | `m:${string}`;
/** Tembus pandang atau menyala sendiri: tidak menyimpan hasil hitungan cahaya. */
export const TANPA_CAHAYA: ReadonlySet<Bahan> = new Set<Bahan>(['kaca', 'gelas', 'nyala']);
/** Bahan yang letak gambarnya dibawa bentuknya sendiri. */
const GAMBAR_SENDIRI: ReadonlySet<Bahan> = new Set<Bahan>(['daun', 'gambar', 'layar']);

export type NamaGambar = keyof typeof lembar.letak;
/** Mengarahkan uv 0-1 ke satu bagian lembar gambar (alat/gambar.py). */
export function letakGambar(uv: BufferAttribute, nama: NamaGambar): void {
  const [L, T] = lembar.ukuran, [x, y, w, h] = lembar.letak[nama];
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 1 + uv.getX(i) * (w - 2)) / L, 1 - (y + h - 1 - uv.getY(i) * (h - 2)) / T);
}

/** Bagian yang cahayanya dihitung bersama. */
export type Suasana = '1' | '2' | 'luar';

export interface Catatan {
  mesh: Mesh; bahan: Bahan; suasana: Suasana;
  /** Benda besar menyimpan cahaya di gambar, benda kecil di tiap titiknya. */
  peta: boolean;
  dinding: boolean;
  /** Hilang di pandangan atas: atap dan lampunya, tirai, dan fasad. */
  atap: boolean;
}

const SATU = new Vector3(1, 1, 1);
export const letak = (x: number, y: number, z: number, putar = 0, skala = SATU) =>
  new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(0, putar, 0)), skala);

interface Sisi { w: number; h: number; u0: number; v0: number; uv: BufferAttribute; titik: number[]; u: number[]; v: number[] }

/** Menata semua sisi benda besar ke satu gambar cahaya, tanpa tumpang tindih. */
export class Atlas {
  private sisi: Sisi[] = [];
  readonly ukuran = 2048;
  kerapatan = 0;

  tambah(g: BufferGeometry): void {
    const p = g.attributes.position, uv = new BufferAttribute(new Float32Array(p.count * 2), 2);
    g.setAttribute('uv1', uv);
    const kelompok = new Map<string, Sisi>();
    const a = new Vector3(), b = new Vector3(), c = new Vector3(), e1 = new Vector3(), e2 = new Vector3();
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
      e1.subVectors(b, a); e2.subVectors(c, a); e1.cross(e2);
      const n = [Math.abs(e1.x), Math.abs(e1.y), Math.abs(e1.z)], sumbu = n.indexOf(Math.max(...n));
      const kunci = sumbu + (e1.getComponent(sumbu) > 0 ? '+' : '-');
      let s = kelompok.get(kunci);
      if (!s) kelompok.set(kunci, s = { w: 0, h: 0, u0: 0, v0: 0, uv, titik: [], u: [], v: [] });
      for (const [k, t] of [a, b, c].entries()) {
        s.titik.push(i + k);
        s.u.push(sumbu === 0 ? t.z : t.x);
        s.v.push(sumbu === 1 ? t.z : t.y);
      }
    }
    for (const s of kelompok.values()) {
      s.u0 = Math.min(...s.u); s.v0 = Math.min(...s.v);
      s.w = Math.max(...s.u) - s.u0; s.h = Math.max(...s.v) - s.v0;
      if (s.h > s.w) { [s.u, s.v] = [s.v, s.u]; [s.u0, s.v0] = [s.v0, s.u0]; [s.w, s.h] = [s.h, s.w]; }
      this.sisi.push(s);
    }
  }

  susun(): void {
    const N = this.ukuran, TEPI = 3;
    const urut = [...this.sisi].sort((a, b) => b.h - a.h || b.w - a.w);
    for (let d = 130; d > 5; d -= 1) {
      let x = 0, y = 0, baris = 0, muat = true;
      const tempat: [number, number][] = [];
      for (const s of urut) {
        const w = Math.ceil(s.w * d) + 1 + 2 * TEPI, h = Math.ceil(s.h * d) + 1 + 2 * TEPI;
        if (x + w > N) { x = 0; y += baris; baris = 0; }
        if (w > N || y + h > N) { muat = false; break; }
        tempat.push([x, y]);
        x += w; baris = Math.max(baris, h);
      }
      if (!muat) continue;
      this.kerapatan = d;
      urut.forEach((s, i) => {
        const [px, py] = tempat[i];
        s.titik.forEach((t, k) => s.uv.setXY(t, (px + TEPI + 0.5 + (s.u[k] - s.u0) * d) / N, (py + TEPI + 0.5 + (s.v[k] - s.v0) * d) / N));
      });
      return;
    }
    throw new Error('Gambar cahaya tidak muat');
  }
}

/** Mengumpulkan bentuk per bahan lalu menggabungkannya, supaya satu lantai hanya beberapa kali gambar. */
export class Pahat {
  private isi = new Map<string, BufferGeometry[]>();
  constructor(private readonly atlas?: Atlas) {}

  private simpan(kunci: string, ...g: BufferGeometry[]): void {
    const ada = this.isi.get(kunci);
    if (ada) ada.push(...g); else this.isi.set(kunci, g);
  }

  tambah(bahan: Bahan, g: BufferGeometry, warna: string, m?: Matrix4, besar = false, ekstra?: (h: BufferGeometry) => void): this {
    const h = g.index ? g.toNonIndexed() : g.clone();
    if (m) h.applyMatrix4(m);
    const c = new Color(warna), n = h.attributes.position.count;
    if (!h.attributes.color) {
      const w = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) w.set([c.r, c.g, c.b], i * 3);
      h.setAttribute('color', new BufferAttribute(w, 3));
    }
    // UV mengikuti ukuran nyata, supaya serat kayu dan ubin sama besar di semua benda.
    const p = h.attributes.position, nn = h.attributes.normal, uv = new BufferAttribute(new Float32Array(n * 2), 2);
    h.computeBoundingBox();
    const k = h.boundingBox!.getSize(new Vector3()), o = h.boundingBox!.min;
    const geser = bahan === 'kayu' ? (o.x * 3.7 + o.z * 5.3 + o.y * 7.1) % 1 : 0;
    for (let i = 0; i < n; i++) {
      const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)), az = Math.abs(nn.getZ(i));
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const [u, v, du, dv] = ay >= ax && ay >= az ? [x, z, k.x, k.z] : ax >= az ? [z, y, k.z, k.y] : [x, y, k.x, k.y];
      // Serat kayu selalu mengikuti sisi yang panjang.
      if (bahan === 'kayu' && dv > du) uv.setXY(i, v + geser, u + geser); else uv.setXY(i, u + geser, v + geser);
    }
    // Kulit pohon melingkari batang tepat satu ulangan gambar, supaya tidak ada sambungan.
    if (bahan === 'pepaga') for (let i = 0; i < n; i++) uv.setXY(i, h.attributes.uv.getX(i) * 0.45, h.attributes.uv.getY(i) * k.length());
    // Kartu ranting membawa letak gambarnya sendiri.
    if (!GAMBAR_SENDIRI.has(bahan)) h.setAttribute('uv', uv);
    ekstra?.(h);
    const peta = besar && !!this.atlas;
    if (peta) this.atlas!.tambah(h);
    this.simpan(`${bahan}|${peta ? 1 : 0}`, h);
    return this;
  }

  /** Benda pindaian: gambar dan warnanya sudah ikut bentuknya. */
  pindaian(kunci: string, g: BufferGeometry, m: Matrix4): this {
    const h = g.index ? g.toNonIndexed() : g.clone();
    this.simpan(`m:${kunci}|0`, h.applyMatrix4(m));
    return this;
  }

  kotak(bahan: Bahan, warna: string, x: number, y: number, z: number, w: number, t: number, d: number, tumpul = 0): this {
    const g = tumpul ? new RoundedBoxGeometry(w, t, d, 1, Math.min(tumpul, w / 2, t / 2, d / 2)) : new BoxGeometry(w, t, d);
    // Layar kecil menyala: seluruh sisinya memakai gambar layar kasir, bukan seluruh lembar gambar.
    if (bahan === 'layar') letakGambar(g.attributes.uv as BufferAttribute, 'kasir');
    const sisi = [w, t, d].sort((a, b) => b - a), besar = sisi[0] * sisi[1] > 0.28 && !TANPA_CAHAYA.has(bahan) && !GAMBAR_SENDIRI.has(bahan) && tumpul < 0.02;
    return this.tambah(bahan, g, warna, letak(x + w / 2, y + t / 2, z + d / 2), besar);
  }

  tabung(bahan: Bahan, warna: string, x: number, y: number, z: number, r1: number, r2: number, t: number, sisi = 14): this {
    return this.tambah(bahan, new CylinderGeometry(r1, r2, t, sisi), warna, letak(x, y + t / 2, z));
  }

  /** Bidang bergambar, menghadap +z sebelum ditaruh. */
  gambar(bahan: 'gambar' | 'layar', nama: NamaGambar, w: number, h: number, m: Matrix4): this {
    const g = new PlaneGeometry(w, h);
    letakGambar(g.attributes.uv as BufferAttribute, nama);
    return this.tambah(bahan, g, '#fff', m);
  }

  /** Menempelkan semua isi pahat lain (benda kecil) di letak tertentu. */
  tempel(lain: Pahat, m: Matrix4): this {
    for (const [kunci, daftar] of lain.isi) this.simpan(kunci, ...daftar.map(g => g.clone().applyMatrix4(m)));
    return this;
  }

  selesai(suasana: Suasana, bahan: (b: Bahan, s: Suasana, peta: boolean, dinding: boolean) => Material, catatan: Catatan[], opsi: { dinding?: boolean; atap?: boolean } = {}): Group {
    const g = new Group();
    for (const [kunci, daftar] of this.isi) {
      const jenis = kunci.split('|')[0] as Bahan, peta = kunci.endsWith('1');
      const m = new Mesh(mergeGeometries(daftar), bahan(jenis, suasana, peta, !!opsi.dinding));
      m.castShadow = !TANPA_CAHAYA.has(jenis);
      m.receiveShadow = m.castShadow || jenis === 'nyala';
      if (jenis === 'kaca' || jenis === 'gelas') m.renderOrder = 2;
      if (opsi.dinding) m.frustumCulled = false;
      g.add(m);
      catatan.push({ mesh: m, bahan: jenis, suasana, peta, dinding: !!opsi.dinding, atap: !!opsi.atap });
    }
    this.isi.clear();
    return g;
  }
}
