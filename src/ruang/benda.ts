import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Euler, Group, InstancedMesh,
  Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, SphereGeometry, Vector3, type Texture,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Denah, Kotak, Lantai, Meja, Sisi } from '../data/tipe';
import { posisiColokan, posisiKursi } from '../lib/meja';
import { areaTeras, celahPintu, dindingBilik, lubangi, PLAFON, sisaRentang, TEBAL, TEBAL_LANTAI, TINGGI, TINGGI_PINTU } from './bangunan';

const W = {
  dinding: '#dfe2de', dindingLuar: '#d3d9d8', lis: '#b9c2c2', kayu: '#c4a274', kayuTua: '#8d6b48', rangka: '#33454e',
  kursi: '#4f6b78', kursiHening: '#6f8b9a', logam: '#aab4b7', gelap: '#28363d', keramik: '#e4e5df', tanah: '#6d6a55',
  bilik: '#a99bbd', colokan: '#e6a817', daun: ['#5f8a5b', '#7ba274', '#96b98a', '#4c7650'],
};
const LANTAI: Record<string, string> = {
  kerja: '#d9c294', hening: '#abc3d3', bilik: '#bdb1ce', meeting: '#bdb1ce', baca: '#d6b09e', teras: '#b3b9a8', taman: '#8aa884', servis: '#c5cecb',
};

type Bahan = 'polos' | 'kayu' | 'lantai' | 'logam' | 'kaca' | 'nyala';
export interface Tekstur { kayu: Texture; lantai: Texture }

/** 1 = semua benda berwarna tanah liat, 0 = warna asli. Dipakai bersama oleh semua bahan. */
export const polos = { value: 0 };

function buatBahan(t?: Tekstur): Record<Bahan, MeshStandardMaterial> & { dinding: MeshStandardMaterial; daun: MeshStandardMaterial } {
  const b = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => {
    const m = new MeshStandardMaterial({ roughness: 0.85, ...o });
    m.onBeforeCompile = s => {
      s.uniforms.uPolos = polos;
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uPolos;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .74, .73), uPolos);');
    };
    return m;
  };
  return {
    polos: b({ vertexColors: true }),
    kayu: b({ vertexColors: true, map: t?.kayu ?? null, roughness: 0.6 }),
    lantai: b({ vertexColors: true, map: t?.lantai ?? null, roughness: 0.7 }),
    logam: b({ vertexColors: true, metalness: 0.65, roughness: 0.35 }),
    kaca: b({ color: '#a9c6cf', transparent: true, opacity: 0.2, roughness: 0.08, metalness: 0, side: DoubleSide, depthWrite: false }),
    nyala: b({ vertexColors: true, emissive: '#ffdf9e', emissiveIntensity: 1.6 }),
    dinding: b({}),
    daun: b({ side: DoubleSide, roughness: 0.75 }),
  };
}

const NOL = new Vector3(), SATU = new Vector3(1, 1, 1);
const letak = (x: number, y: number, z: number, putar = 0, skala = SATU) =>
  new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(0, putar, 0)), skala);

/** Mengumpulkan bentuk per bahan lalu menggabungkannya, supaya satu lantai hanya beberapa kali gambar. */
class Pahat {
  private isi = new Map<Bahan, BufferGeometry[]>();

  tambah(bahan: Bahan, g: BufferGeometry, warna: string, m?: Matrix4): this {
    const h = g.index ? g.toNonIndexed() : g.clone();
    if (m) h.applyMatrix4(m);
    const c = new Color(warna), n = h.attributes.position.count, w = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) w.set([c.r, c.g, c.b], i * 3);
    h.setAttribute('color', new BufferAttribute(w, 3));
    // UV mengikuti ukuran nyata, supaya serat kayu sama besar di semua benda.
    const p = h.attributes.position, nn = h.attributes.normal, uv = h.attributes.uv;
    for (let i = 0; i < n; i++) {
      const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)), az = Math.abs(nn.getZ(i));
      if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i), p.getZ(i));
      else if (ax >= az) uv.setXY(i, p.getZ(i), p.getY(i));
      else uv.setXY(i, p.getX(i), p.getY(i));
    }
    this.isi.set(bahan, [...(this.isi.get(bahan) ?? []), h]);
    return this;
  }

  kotak(bahan: Bahan, warna: string, x: number, y: number, z: number, w: number, t: number, d: number, tumpul = 0): this {
    const g = tumpul ? new RoundedBoxGeometry(w, t, d, 1, Math.min(tumpul, w / 2, t / 2, d / 2)) : new BoxGeometry(w, t, d);
    return this.tambah(bahan, g, warna, letak(x + w / 2, y + t / 2, z + d / 2));
  }

  tabung(bahan: Bahan, warna: string, x: number, y: number, z: number, r1: number, r2: number, t: number, sisi = 14): this {
    return this.tambah(bahan, new CylinderGeometry(r1, r2, t, sisi), warna, letak(x, y + t / 2, z));
  }

  /** Menempelkan semua isi pahat lain di letak tertentu. */
  tempel(lain: Pahat, m: Matrix4): this {
    for (const [bahan, daftar] of lain.isi) {
      this.isi.set(bahan, [...(this.isi.get(bahan) ?? []), ...daftar.map(g => g.clone().applyMatrix4(m))]);
    }
    return this;
  }

  selesai(bahan: Record<Bahan, MeshStandardMaterial>): Group {
    const g = new Group();
    for (const [jenis, daftar] of this.isi) {
      const m = new Mesh(mergeGeometries(daftar), bahan[jenis]);
      m.castShadow = jenis !== 'kaca' && jenis !== 'lantai' && jenis !== 'nyala';
      m.receiveShadow = jenis !== 'kaca';
      if (jenis === 'kaca') m.renderOrder = 2;
      g.add(m);
    }
    return g;
  }
}

// ---------- Perabot. Semua menghadap +z, titik asal di lantai. ----------

function kursiKerja(warna: string): Pahat {
  const p = new Pahat();
  for (let i = 0; i < 5; i++) {
    p.tambah('logam', new BoxGeometry(0.035, 0.03, 0.25), W.gelap, letak(0, 0.05, 0, i * Math.PI * 0.4).multiply(letak(0, 0, 0.125)));
    p.tambah('polos', new SphereGeometry(0.028, 6, 5), W.gelap, letak(Math.sin(i * Math.PI * 0.4) * 0.24, 0.028, Math.cos(i * Math.PI * 0.4) * 0.24));
  }
  p.tabung('logam', W.gelap, 0, 0.06, 0, 0.022, 0.03, 0.36, 8);
  p.kotak('polos', warna, -0.22, 0.42, -0.2, 0.44, 0.07, 0.42, 0.03);
  p.tambah('polos', new RoundedBoxGeometry(0.42, 0.44, 0.05, 1, 0.024), warna, new Matrix4().makeRotationX(-0.14).setPosition(0, 0.76, -0.235));
  p.kotak('logam', W.gelap, -0.025, 0.42, -0.235, 0.05, 0.2, 0.025);
  for (const s of [-1, 1]) {
    p.kotak('logam', W.gelap, s * 0.235 - 0.012, 0.44, -0.04, 0.024, 0.2, 0.03);
    p.kotak('polos', W.gelap, s * 0.235 - 0.025, 0.64, -0.13, 0.05, 0.025, 0.24, 0.01);
  }
  return p;
}

function kursiSantai(warna: string): Pahat {
  const p = new Pahat();
  for (const [x, z] of [[-0.24, -0.22], [0.24, -0.22], [-0.24, 0.22], [0.24, 0.22]]) p.tabung('kayu', W.kayuTua, x, 0, z, 0.018, 0.013, 0.2, 7);
  p.kotak('polos', warna, -0.3, 0.2, -0.28, 0.6, 0.18, 0.56, 0.06);
  p.tambah('polos', new RoundedBoxGeometry(0.6, 0.5, 0.13, 1, 0.06), warna, new Matrix4().makeRotationX(-0.16).setPosition(0, 0.56, -0.26));
  for (const s of [-1, 1]) p.kotak('polos', warna, s * 0.29 - 0.05, 0.26, -0.26, 0.1, 0.26, 0.5, 0.045);
  return p;
}

function kursiTeras(): Pahat {
  const p = new Pahat();
  for (const [x, z] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) p.tabung('logam', W.rangka, x, 0, z, 0.013, 0.013, z < 0 ? 0.82 : 0.44, 7);
  for (let i = 0; i < 5; i++) p.kotak('kayu', W.kayu, -0.21, 0.44, -0.21 + i * 0.086, 0.42, 0.02, 0.07);
  for (let i = 0; i < 3; i++) p.kotak('kayu', W.kayu, -0.21, 0.56 + i * 0.095, -0.215, 0.42, 0.075, 0.02);
  return p;
}

function laptop(): Pahat {
  const p = new Pahat();
  p.kotak('logam', W.logam, -0.16, 0, -0.11, 0.32, 0.014, 0.22, 0.006);
  p.kotak('polos', W.gelap, -0.14, 0.014, -0.09, 0.28, 0.002, 0.11);
  const buka = new Matrix4().makeRotationX(0.25).setPosition(0, 0.105, 0.135);
  p.tambah('logam', new BoxGeometry(0.32, 0.2, 0.008), W.logam, buka);
  p.tambah('nyala', new PlaneGeometry(0.295, 0.175), '#33505c', buka.clone().multiply(letak(0, 0, -0.0055, Math.PI)));
  return p;
}

function cangkir(): Pahat {
  return new Pahat().tabung('polos', W.keramik, 0, 0, 0, 0.075, 0.06, 0.012, 16)
    .tabung('polos', W.keramik, 0, 0.012, 0, 0.042, 0.03, 0.06, 14).tabung('polos', '#5b4030', 0, 0.066, 0, 0.036, 0.036, 0.008, 14);
}

function piring(): Pahat {
  return new Pahat().tabung('polos', W.keramik, 0, 0, 0, 0.125, 0.08, 0.018, 20).tabung('polos', '#c99a55', -0.03, 0.018, 0, 0.05, 0.055, 0.03, 9)
    .tabung('polos', '#7f9f5c', 0.045, 0.018, 0.02, 0.035, 0.045, 0.03, 8).tabung('polos', '#b9583c', 0.03, 0.018, -0.05, 0.022, 0.026, 0.024, 8);
}

function buku(warna: string): Pahat {
  return new Pahat().kotak('polos', warna, -0.08, 0, -0.11, 0.16, 0.014, 0.22, 0.004).kotak('polos', '#d8b45e', 0.1, 0, -0.08, 0.012, 0.01, 0.15);
}

const HADAP: Record<Sisi, number> = { atas: 0, bawah: Math.PI, kiri: Math.PI / 2, kanan: -Math.PI / 2 };

function lampuGantung(p: Pahat, x: number, z: number, atap: number): void {
  p.tabung('logam', W.gelap, x, 2.12, z, 0.006, 0.006, atap - 2.12, 5);
  p.tabung('kayu', W.kayu, x, 1.98, z, 0.04, 0.17, 0.15, 20);
  p.tabung('nyala', '#ffe9bd', x, 1.972, z, 0.145, 0.145, 0.012, 20);
}

function gambarMeja(p: Pahat, m: Meja): void {
  const kursi = m.zona === 'baca' ? kursiSantai('#b98570') : m.zona === 'teras' ? kursiTeras() : kursiKerja(m.zona === 'hening' ? W.kursiHening : W.kursi);
  for (const k of posisiKursi(m)) p.tempel(kursi, letak(k.x, 0, k.y, HADAP[k.sisi]));
  if (m.zona === 'bilik') {
    p.kotak('kayu', W.kayu, m.x + 0.08, 0.71, m.y + 0.08, m.w - 0.16, 0.04, 0.52, 0.012);
    p.kotak('nyala', '#ffe9bd', m.x + 0.4, 1.75, m.y + 0.06, m.w - 0.8, 0.04, 0.03);
    p.tempel(laptop(), letak(m.x + m.w / 2, 0.75, m.y + 0.4, Math.PI));
  } else if (m.zona === 'baca') {
    p.tabung('kayu', W.kayu, m.x + m.w / 2, 0.42, m.y + m.h / 2, m.w / 2, m.w / 2, 0.035, 28);
    p.tabung('logam', W.gelap, m.x + m.w / 2, 0, m.y + m.h / 2, 0.025, 0.16, 0.42, 14);
    p.tempel(buku('#5d7c8a'), letak(m.x + 0.2, 0.455, m.y + 0.28, 0.5)).tempel(cangkir(), letak(m.x + 0.44, 0.455, m.y + 0.36));
  } else {
    p.kotak('kayu', W.kayu, m.x, 0.71, m.y, m.w, 0.04, m.h, 0.014);
    const g = 0.045;
    for (const x of [m.x + 0.05, m.x + m.w - 0.05 - g]) for (const y of [m.y + 0.05, m.y + m.h - 0.05 - g]) p.kotak('logam', W.rangka, x, 0, y, g, 0.71, g);
    p.kotak('logam', W.rangka, m.x + 0.06, 0.65, m.y + 0.06, m.w - 0.12, 0.05, 0.03);
    p.kotak('logam', W.rangka, m.x + 0.06, 0.65, m.y + m.h - 0.09, m.w - 0.12, 0.05, 0.03);
    // Barang di meja: pola tetap dari nomor meja, jadi tidak berubah tiap dimuat.
    posisiKursi(m).forEach((k, i) => {
      const r = HADAP[k.sisi], x = k.x + Math.sin(r) * 0.6, y = k.y + Math.cos(r) * 0.6, pola = (m.id * 7 + i * 3) % 5;
      const samping = (d: number, maju = 0) => letak(x + Math.cos(r) * d + Math.sin(r) * maju, 0.75, y - Math.sin(r) * d + Math.cos(r) * maju, r + 0.12);
      if (m.zona === 'teras') { p.tempel(cangkir(), samping(0.1)); return; }
      if (pola < 3) p.tempel(laptop(), samping(-0.04));
      else p.tempel(buku(['#8a5f4d', '#5d7c8a'][pola - 3]), samping(-0.05));
      if (pola % 2 === 0) p.tempel(cangkir(), samping(0.27, 0.02));
      else if (pola === 1 && m.zona === 'kerja') p.tempel(piring(), samping(0.3));
    });
  }
  const atas = 0.752;
  for (const c of posisiColokan(m)) {
    p.tabung('polos', W.colokan, c.x, atas - 0.004, c.y, 0.05, 0.05, 0.008, 18);
    p.tabung('polos', W.gelap, c.x, atas, c.y, 0.034, 0.034, 0.007, 14);
  }
}

// ---------- Dinding: kotak yang tingginya bisa dipotong. ----------

type KelompokDinding = 'belakang' | 'depan' | 'dalam';
interface Bata extends Kotak { y0: number; y1: number; warna: string; kelompok: KelompokDinding; kaca?: boolean; urut: number }

class Dinding {
  private bata: Bata[] = [];
  readonly grup = new Group();
  private padat!: InstancedMesh;
  private kaca!: InstancedMesh;
  private terakhir = '';

  tambah(b: Omit<Bata, 'urut'>): void { this.bata.push({ ...b, urut: this.bata.length }); }

  /** Dinding lurus dengan bukaan. Bukaan bisa berupa jendela, pintu, atau kosong. */
  lurus(datar: boolean, tetap: number, a: number, b: number, tebal: number, kelompok: KelompokDinding, bukaan: { a: number; b: number; bawah: number; atas: number; kaca: boolean }[], warna = W.dinding): void {
    const taruh = (p: number, q: number, y0: number, y1: number, kaca = false, t = tebal, w = warna) => this.tambah({
      ...(datar ? { x: p, y: tetap - t / 2, w: q - p, h: t } : { x: tetap - t / 2, y: p, w: t, h: q - p }), y0, y1, warna: w, kelompok, kaca,
    });
    for (const [p, q] of sisaRentang(a, b, bukaan.map(o => [o.a, o.b]))) taruh(p, q, 0, PLAFON);
    for (const o of bukaan) {
      if (o.bawah > 0) taruh(o.a, o.b, 0, o.bawah);
      if (o.atas < PLAFON) taruh(o.a, o.b, o.atas, PLAFON);
      if (!o.kaca) continue;
      taruh(o.a, o.b, o.bawah, o.atas, true, 0.02);
      const n = Math.max(1, Math.round((o.b - o.a) / 1.4));
      for (let i = 0; i <= n; i++) { const s = o.a + (o.b - o.a - 0.05) * i / n; taruh(s, s + 0.05, o.bawah, o.atas, false, 0.07, W.rangka); }
      taruh(o.a, o.b, o.bawah, o.bawah + 0.05, false, 0.09, W.rangka);
      taruh(o.a, o.b, o.atas - 0.05, o.atas, false, 0.07, W.rangka);
    }
  }

  selesai(bahan: ReturnType<typeof buatBahan>): Group {
    const unit = new BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5);
    const buat = (kaca: boolean) => {
      const d = this.bata.filter(b => !!b.kaca === kaca);
      const m = new InstancedMesh(unit, kaca ? bahan.kaca : bahan.dinding, d.length);
      if (!kaca) d.forEach((b, i) => m.setColorAt(i, new Color(b.warna)));
      m.castShadow = m.receiveShadow = !kaca;
      m.frustumCulled = false;
      if (kaca) m.renderOrder = 2;
      this.grup.add(m);
      return m;
    };
    this.padat = buat(false);
    this.kaca = buat(true);
    this.atur(1, 1, 0);
    return this.grup;
  }

  /** gambar: 0-1 dinding tergambar memanjang. bangkit: 0-1 tinggi. potong: 0-1 dipotong untuk pandangan atas. */
  atur(gambar: number, bangkit: number, potong: number): boolean {
    const kunci = `${gambar.toFixed(3)} ${bangkit.toFixed(3)} ${potong.toFixed(3)}`;
    if (kunci === this.terakhir) return false;
    this.terakhir = kunci;
    const rendah: Record<KelompokDinding, number> = { belakang: PLAFON, depan: 0.3, dalam: 1.15 };
    const m = new Matrix4(), hitung = [0, 0];
    for (const b of this.bata) {
      const batas = Math.max(0.012, (PLAFON + (rendah[b.kelompok] - PLAFON) * potong) * bangkit);
      const y0 = Math.min(b.y0, batas), y1 = Math.min(b.y1, batas);
      const mulai = b.urut / this.bata.length * 0.6, g = Math.max(0, Math.min(1, (gambar - mulai) / 0.4));
      const mendatar = b.w > b.h, k = b.kaca ? 1 : 0;
      if (y1 - y0 < 1e-4 || g <= 0) m.makeScale(0, 0, 0);
      else m.makeScale(mendatar ? b.w * g : b.w, y1 - y0, mendatar ? b.h : b.h * g).setPosition(b.x, y0, b.y);
      (k ? this.kaca : this.padat).setMatrixAt(hitung[k]++, m);
    }
    this.padat.instanceMatrix.needsUpdate = this.kaca.instanceMatrix.needsUpdate = true;
    return true;
  }
}

function susunDinding(d: Denah, l: Lantai): Dinding {
  const p = new Dinding(), T = 0.2, teras = areaTeras(l);
  const jendela = (datar: boolean, tetap: number) => l.jendela
    .filter(g => datar ? g.y1 === tetap && g.y2 === tetap : g.x1 === tetap && g.x2 === tetap)
    .map(g => ({ a: datar ? g.x1 : g.y1, b: datar ? g.x2 : g.y2, bawah: 0.45, atas: 2.55, kaca: true }));
  const pintu = l.pintuMasuk ? [{ a: l.pintuMasuk.x, b: l.pintuMasuk.x + l.pintuMasuk.w, bawah: 0, atas: 2.4, kaca: false }] : [];
  p.lurus(true, -T / 2, -T, l.w + T, T, 'belakang', jendela(true, 0), W.dindingLuar);
  p.lurus(false, -T / 2, 0, teras ? teras.y : l.h + T, T, 'belakang', jendela(false, 0), W.dindingLuar);
  p.lurus(false, l.w + T / 2, 0, l.h + T, T, 'depan', jendela(false, l.w), W.dindingLuar);
  p.lurus(true, l.h + T / 2, teras ? teras.x + teras.w : 0, l.w, T, 'depan', [...jendela(true, l.h), ...pintu], W.dindingLuar);

  const celah = celahPintu(l.dinding), meeting = l.area.find(a => a.jenis === 'meeting');
  for (const g of l.dinding) {
    const datar = g.y1 === g.y2, tetap = datar ? g.y1 : g.x1;
    const a = Math.min(datar ? g.x1 : g.y1, datar ? g.x2 : g.y2), b = Math.max(datar ? g.x1 : g.y1, datar ? g.x2 : g.y2);
    const tepiMeeting = meeting && (datar ? tetap === meeting.y + meeting.h && a >= meeting.x && b <= meeting.x + meeting.w
      : (tetap === meeting.x || tetap === meeting.x + meeting.w) && b <= meeting.y + meeting.h);
    // Ujung dinding tegak menembus ke tengah dinding mendatar supaya sudutnya tertutup.
    if (tepiMeeting) p.lurus(datar, tetap, a, b, TEBAL, 'dalam', [{ a: a + 0.02, b: b - 0.02, bawah: 0.06, atas: 2.4, kaca: true }]);
    else p.lurus(datar, tetap, a - (datar ? TEBAL / 2 : 0), b + (datar ? TEBAL / 2 : 0), TEBAL, 'dalam', []);
  }
  for (const g of celah) {
    const datar = g.y1 === g.y2, k = datar ? { x: g.x1, y: g.y1 - TEBAL / 2, w: g.x2 - g.x1, h: TEBAL } : { x: g.x1 - TEBAL / 2, y: g.y1, w: TEBAL, h: g.y2 - g.y1 };
    p.tambah({ ...k, y0: TINGGI_PINTU, y1: PLAFON, warna: W.dinding, kelompok: 'dalam' });
  }
  for (const g of dindingBilik(d, l.nomor)) {
    const datar = g.y1 === g.y2;
    p.tambah({ ...(datar ? { x: g.x1, y: g.y1 - 0.05, w: g.x2 - g.x1, h: 0.1 } : { x: g.x1 - 0.05, y: g.y1, w: 0.1, h: g.y2 - g.y1 }), y0: 0, y1: 2.35, warna: W.bilik, kelompok: 'dalam' });
  }
  for (const m of d.meja.filter(m => m.lantai === l.nomor && m.zona === 'bilik')) {
    p.tambah({ x: m.x, y: m.y, w: m.w, h: m.h, y0: 2.35, y1: 2.42, warna: W.bilik, kelompok: 'dalam' });
    const kiri = m.pintu === 'kiri', x = kiri ? m.x : m.x, y = kiri ? m.y : m.y + m.h;
    const panjang = kiri ? m.h : m.w;
    const garis = (a: number, b: number, y0: number, y1: number, kaca: boolean, t: number) => p.tambah({
      ...(kiri ? { x: x - t / 2, y: y + a, w: t, h: b - a } : { x: x + a, y: y - t / 2, w: b - a, h: t }), y0, y1, warna: W.rangka, kelompok: 'dalam', kaca });
    garis(0.05, panjang - 0.05, 0.04, 2.31, true, 0.02);
    for (const s of [0.05, panjang * 0.42, panjang - 0.09]) garis(s, s + 0.04, 0, 2.35, false, 0.05);
    garis(0.05, panjang - 0.05, 2.31, 2.35, false, 0.05);
  }
  return p;
}

// ---------- Tumbuhan ----------

export interface Pot { lantai: 1 | 2; x: number; y: number; besar: number }
export const POT: Pot[] = [
  { lantai: 1, x: 9.75, y: 12.55, besar: 1 }, { lantai: 1, x: 6.7, y: 12.55, besar: 0.85 }, { lantai: 1, x: 5.95, y: 4.15, besar: 0.7 },
  { lantai: 1, x: 17.6, y: 6.75, besar: 0.6 }, { lantai: 1, x: 0.4, y: 5.9, besar: 0.8 },
  { lantai: 2, x: 0.45, y: 0.45 + 7.2 - 1.6, besar: 0.7 }, { lantai: 2, x: 12.75, y: 12.55, besar: 0.9 }, { lantai: 2, x: 11.75, y: 2.4, besar: 0.6 },
  { lantai: 2, x: 0.45, y: 9.1, besar: 0.9 }, { lantai: 2, x: 0.45, y: 12.5, besar: 1 }, { lantai: 2, x: 4.5, y: 12.5, besar: 0.8 },
];
const POHON: [number, number, number][] = [[0.8, 0.85, 1], [2.75, 0.8, 0.9], [0.8, 2.95, 0.92], [2.75, 2.95, 1.05]];

function acak(benih: number): () => number {
  return () => { benih = (benih * 16807) % 2147483647; return benih / 2147483647; };
}

function daunGeometri(): BufferGeometry {
  const g = new BufferGeometry();
  const t = [[0, 0, 0], [0.3, 0.42, 0.06], [0, 0.5, -0.03], [-0.3, 0.42, 0.06], [0, 1, 0.1]];
  const u = [0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3];
  g.setAttribute('position', new BufferAttribute(new Float32Array(u.flatMap(i => t[i])), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(u.flatMap(() => [0, 0.25, 0.97])), 3));
  return g;
}

/** Rumpun daun: titik di permukaan beberapa bola, menghadap ke luar. */
function rumpun(bola: [number, number, number, number][], jumlah: number, ukuran: number, benih: number, bahan: MeshStandardMaterial): InstancedMesh {
  const r = acak(benih), m = new InstancedMesh(daunGeometri(), bahan, jumlah), q = new Quaternion(), v = new Vector3(), depan = new Vector3(0, 0, 1);
  for (let i = 0; i < jumlah; i++) {
    const [x, y, z, j] = bola[i % bola.length];
    v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize();
    q.setFromUnitVectors(depan, new Vector3(v.x + r() - 0.5, v.y * 0.6 + 0.35, v.z + r() - 0.5).normalize());
    q.multiply(new Quaternion().setFromAxisAngle(depan, r() * Math.PI * 2));
    const jauh = j * (0.55 + 0.45 * r()), s = ukuran * (0.7 + r() * 0.6);
    m.setMatrixAt(i, new Matrix4().compose(new Vector3(x + v.x * jauh, y + v.y * jauh * 0.8, z + v.z * jauh), q, new Vector3(s, s, s)));
    m.setColorAt(i, new Color(W.daun[Math.floor(r() * 4)]).multiplyScalar(0.8 + 0.35 * (v.y * 0.5 + 0.5)));
  }
  m.castShadow = m.receiveShadow = true;
  return m;
}

function pohon(besar: number, benih: number, bahan: ReturnType<typeof buatBahan>): Group {
  const p = new Pahat(), r = acak(benih), g = new Group(), t = 3.1 * besar;
  p.tabung('kayu', '#86694c', 0, 0, 0, 0.045, 0.075, t, 9);
  const bola: [number, number, number, number][] = [[0, t + 0.75 * besar, 0, 0.62 * besar]];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + r() * 0.5, j = (0.5 + r() * 0.25) * besar, y = t + (r() * 0.9 - 0.15) * besar;
    const ujung = new Vector3(Math.cos(a) * j, y, Math.sin(a) * j), pangkal = new Vector3(0, t * (0.7 + 0.04 * i), 0);
    const arah = ujung.clone().sub(pangkal), panjang = arah.length();
    p.tambah('kayu', new CylinderGeometry(0.012, 0.03, panjang, 6), '#86694c',
      new Matrix4().compose(pangkal.clone().add(ujung).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), arah.normalize()), SATU));
    bola.push([ujung.x, ujung.y, ujung.z, (0.42 + r() * 0.16) * besar]);
  }
  g.add(p.selesai(bahan), rumpun(bola, 760, 0.17, benih + 9, bahan.daun));
  return g;
}

function tanamanPot(p: Pahat, pot: Pot, bahan: ReturnType<typeof buatBahan>, dasar: number): InstancedMesh {
  const s = pot.besar;
  p.tabung('polos', '#b9b3a6', pot.x, dasar, pot.y, 0.2 * s, 0.15 * s, 0.36 * s, 18).tabung('polos', W.tanah, pot.x, dasar + 0.35 * s, pot.y, 0.18 * s, 0.18 * s, 0.02, 14);
  for (let i = 0; i < 4; i++) p.tabung('polos', '#6f7f56', pot.x + Math.cos(i * 1.7) * 0.05 * s, dasar + 0.35 * s, pot.y + Math.sin(i * 1.7) * 0.05 * s, 0.008, 0.012, 0.6 * s, 5);
  return rumpun([[pot.x, dasar + 0.95 * s, pot.y, 0.27 * s], [pot.x + 0.1 * s, dasar + 0.75 * s, pot.y + 0.08 * s, 0.22 * s], [pot.x - 0.1 * s, dasar + 1.2 * s, pot.y - 0.05 * s, 0.22 * s]],
    90, 0.2 * s, Math.round(pot.x * 97 + pot.y * 13), bahan.daun);
}

// ---------- Susunan ----------

function isiLantai(d: Denah, l: Lantai): Pahat {
  const p = new Pahat(), dua = l.nomor === 2;
  const lubang = dua ? [d.taman, d.tangga] : [d.taman];
  l.area.forEach((a, i) => {
    // Area yang ditulis belakangan menutup area sebelumnya, sama seperti di denah 2D.
    const datar = a.jenis === 'teras' || a.jenis === 'servis';
    for (const k of lubangi(a, [...l.area.slice(i + 1), ...lubang])) p.kotak(datar ? 'polos' : 'lantai', LANTAI[a.jenis], k.x, -0.02, k.y, k.w, 0.02, k.h);
  });
  for (const m of d.meja.filter(m => m.lantai === l.nomor)) gambarMeja(p, m);
  // Toilet dan ruang tertutup: pintu kayu di celah yang bersebelahan dengan area servis.
  for (const g of celahPintu(l.dinding)) {
    const x = (g.x1 + g.x2) / 2, y = (g.y1 + g.y2) / 2, datar = g.y1 === g.y2;
    const servis = l.area.some(a => a.jenis === 'servis' && x >= a.x - 0.01 && x <= a.x + a.w + 0.01 && y >= a.y - 0.01 && y <= a.y + a.h + 0.01);
    if (!servis) continue;
    if (datar) p.kotak('kayu', W.kayu, g.x1, 0, y - 0.025, g.x2 - g.x1, TINGGI_PINTU, 0.05);
    else p.kotak('kayu', W.kayu, x - 0.025, 0, g.y1, 0.05, TINGGI_PINTU, g.y2 - g.y1);
    p.tabung('logam', W.logam, x + (datar ? 0.3 : 0.05), 1, y + (datar ? 0.05 : 0.3), 0.015, 0.015, 0.14, 8);
  }
  const toilet = l.area.find(a => a.jenis === 'servis')!;
  p.kotak('polos', W.keramik, toilet.x + 0.15, 0, toilet.y + 0.8, 0.5, 0.4, 0.36, 0.08).kotak('polos', W.keramik, toilet.x + 0.05, 0.3, toilet.y + 0.78, 0.18, 0.45, 0.4, 0.04);
  p.kotak('polos', W.keramik, toilet.x + 1.7, 0.78, toilet.y + 0.1, 0.6, 0.12, 0.4, 0.05);
  return p;
}

function dapurDanBar(p: Pahat, bar: Kotak, dapur: Kotak): void {
  p.kotak('kayu', W.kayuTua, bar.x + 0.06, 0, bar.y, bar.w - 0.1, 1.02, bar.h);
  for (let y = bar.y + 0.03; y < bar.y + bar.h - 0.05; y += 0.11) p.kotak('kayu', W.kayu, bar.x + bar.w - 0.04, 0.08, y, 0.04, 0.92, 0.07);
  p.kotak('polos', '#d9dad3', bar.x - 0.05, 1.02, bar.y - 0.05, bar.w + 0.12, 0.05, bar.h + 0.1, 0.015);
  const t = 1.07, x = bar.x + 0.12;
  // Mesin espresso
  const my = bar.y + bar.h - 1.35;
  p.kotak('logam', W.logam, x, t, my, 0.46, 0.1, 0.8, 0.02).kotak('logam', W.logam, x, t + 0.28, my, 0.46, 0.2, 0.8, 0.04).kotak('polos', W.gelap, x + 0.26, t + 0.1, my + 0.03, 0.18, 0.18, 0.74);
  for (const g of [0.22, 0.56]) p.tabung('logam', W.gelap, x + 0.12, t + 0.2, my + g, 0.035, 0.035, 0.08, 12).kotak('kayu', W.kayuTua, x - 0.08, t + 0.21, my + g - 0.012, 0.17, 0.024, 0.024);
  for (let i = 0; i < 8; i++) p.tabung('polos', W.keramik, x + 0.12 + (i % 2) * 0.13, t + 0.48, my + 0.12 + Math.floor(i / 2) * 0.17, 0.042, 0.03, 0.065, 12);
  p.tabung('polos', W.gelap, x + 0.2, t, my - 0.25, 0.07, 0.09, 0.3, 14).tabung('kaca', W.logam, x + 0.2, t + 0.3, my - 0.25, 0.09, 0.05, 0.16, 14);
  // Etalase roti
  const ey = bar.y + 0.7;
  p.kotak('kaca', W.logam, x, t, ey, 0.42, 0.38, 0.95).kotak('logam', W.rangka, x, t + 0.38, ey, 0.42, 0.015, 0.95).kotak('kayu', W.kayu, x + 0.02, t + 0.18, ey + 0.02, 0.38, 0.012, 0.91);
  for (let i = 0; i < 8; i++) p.tambah('polos', new SphereGeometry(0.055, 9, 7), ['#c98f4e', '#b87a3e', '#d9ad6d'][i % 3], new Matrix4().makeScale(1.2, 0.7, 1).setPosition(x + 0.13 + (i % 2) * 0.17, t + (i < 4 ? 0.04 : 0.23), ey + 0.17 + (i % 4) * 0.2));
  p.kotak('polos', W.gelap, x + 0.05, t, bar.y + 0.2, 0.2, 0.2, 0.28, 0.02);
  // Dapur: meja kerja di sisi barat dan utara, kompor, dan rak
  const s = dapur.x;
  p.kotak('logam', W.logam, s + 0.02, 0, dapur.y + 0.75, 0.7, 0.9, dapur.h - 0.9, 0.01).kotak('polos', '#d9dad3', s + 0.02, 0.9, dapur.y + 0.75, 0.72, 0.03, dapur.h - 0.9);
  p.kotak('polos', W.gelap, s + 0.12, 0.93, dapur.y + 2, 0.5, 0.015, 0.8);
  for (const [a, b] of [[0.25, 0.2], [0.25, 0.6]]) p.tabung('logam', W.logam, s + a + 0.12, 0.945, dapur.y + 2 + b, 0.13, 0.12, 0.13, 18);
  p.kotak('logam', W.logam, s + 0.02, 1.95, dapur.y + 1.9, 0.6, 0.35, 1, 0.03);
  p.kotak('logam', W.logam, s + 0.9, 0, dapur.y + 0.08, 0.75, 1.95, 0.7, 0.02);
  p.kotak('kayu', W.kayu, s + 1.75, 0, dapur.y + 0.08, 2.1, 0.92, 0.55);
  for (const y of [1.4, 1.8]) {
    p.kotak('kayu', W.kayu, s + 1.75, y, dapur.y + 0.08, 2.1, 0.03, 0.28);
    for (let i = 0; i < 9; i++) p.tabung('polos', [W.keramik, '#8fa99a', '#c79a63', '#a9bcc4'][(i + Math.round(y * 5)) % 4], s + 1.9 + i * 0.225, y + 0.03, dapur.y + 0.22, 0.06, 0.055, 0.12 + (i % 3) * 0.05, 12);
  }
}

function tangga(p: Pahat, t: Kotak): void {
  const n = 17, tapak = t.h / n, naik = TINGGI / n;
  for (let i = 0; i < n; i++) {
    const z = t.y + t.h - (i + 1) * tapak;
    p.kotak('polos', '#c9cec9', t.x + 0.04, 0, z, t.w - 0.04, naik * (i + 1) - 0.035, tapak).kotak('kayu', W.kayu, t.x + 0.02, naik * (i + 1) - 0.035, z - 0.02, t.w - 0.02, 0.035, tapak + 0.03);
  }
  const miring = Math.atan2(TINGGI, t.h), panjang = Math.hypot(TINGGI, t.h);
  p.tambah('kayu', new BoxGeometry(0.05, 0.05, panjang), W.kayuTua, new Matrix4().makeRotationX(miring).setPosition(t.x + 0.03, TINGGI / 2 + 0.95, t.y + t.h / 2));
  for (let i = 0; i <= 16; i += 2) p.tabung('logam', W.rangka, t.x + 0.03, naik * (i + 1), t.y + t.h - (i + 0.5) * tapak, 0.01, 0.01, 0.9 - naik / 2, 6);
}

function rakBuku(p: Pahat, k: Kotak): void {
  p.kotak('kayu', W.kayuTua, k.x, 0, k.y, k.w, 2.4, 0.03);
  const kolom = 5, r = acak(77), warna = ['#8a5f4d', '#5d7c8a', '#c9a45c', '#7c8f6b', '#d5cdbd', '#445a66', '#a9705a'];
  for (let i = 0; i <= kolom; i++) p.kotak('kayu', W.kayu, k.x + (k.w - 0.04) * i / kolom, 0, k.y, 0.04, 2.4, k.h);
  for (let j = 0; j <= 6; j++) p.kotak('kayu', W.kayu, k.x, j * 0.39, k.y, k.w, 0.035, k.h);
  for (let i = 0; i < kolom; i++) for (let j = 0; j < 6; j++) {
    let x = k.x + 0.06 + k.w * i / kolom;
    const akhir = k.x + k.w * (i + 1) / kolom - 0.08 - r() * 0.4;
    while (x < akhir) {
      const w = 0.022 + r() * 0.03, t = 0.2 + r() * 0.11;
      p.kotak('polos', warna[Math.floor(r() * 7)], x, j * 0.39 + 0.035, k.y + 0.06, w, t, 0.2);
      x += w + 0.002;
    }
  }
}

function pagar(p: Pahat, x1: number, z1: number, x2: number, z2: number): void {
  const datar = z1 === z2, panjang = datar ? x2 - x1 : z2 - z1, n = Math.max(1, Math.round(panjang / 1.2));
  p.kotak('kaca', W.logam, x1 - (datar ? 0 : 0.008), 0.05, z1 - (datar ? 0.008 : 0), datar ? panjang : 0.016, 0.95, datar ? 0.016 : panjang);
  p.kotak('kayu', W.kayuTua, x1 - (datar ? 0 : 0.03), 1, z1 - (datar ? 0.03 : 0), datar ? panjang : 0.06, 0.045, datar ? 0.06 : panjang);
  for (let i = 0; i <= n; i++) { const s = panjang * i / n; p.kotak('logam', W.rangka, x1 + (datar ? s - 0.015 : -0.015), 0, z1 + (datar ? -0.015 : s - 0.015), 0.03, 1, 0.03); }
}

export interface Ruang {
  akar: Group;
  perabot1: Group; lantai2: Group; atap: Group; taman: Group[];
  dinding1: Dinding; dinding2: Dinding;
}

export function bangunRuang(d: Denah, tekstur?: Tekstur): Ruang {
  const bahan = buatBahan(tekstur), akar = new Group();
  const [l1, l2] = [1, 2].map(n => d.lantai.find(l => l.nomor === n)!);
  const t = d.taman, T = 0.2;

  // Alas dan lantai 1
  const alas = new Pahat().kotak('polos', '#c3cac8', -T, -0.32, -T, l1.w + 2 * T, 0.3, l1.h + 2 * T);
  if (l1.pintuMasuk) alas.kotak('polos', '#b8c1c0', l1.pintuMasuk.x - 0.6, -0.32, l1.h + T, l1.pintuMasuk.w + 1.2, 0.29, 2.4);
  akar.add(alas.selesai(bahan));

  const p1 = isiLantai(d, l1);
  const dapur = l1.area.filter(a => a.jenis === 'servis').at(-1)!;
  if (l1.bar) dapurDanBar(p1, l1.bar, dapur);
  tangga(p1, d.tangga);
  const meeting = l1.area.find(a => a.jenis === 'meeting');
  if (meeting) p1.kotak('polos', W.gelap, meeting.x + 0.9, 1.15, meeting.y + 0.01, 1.6, 0.9, 0.05, 0.015);
  if (l1.pintuMasuk) {
    const m = l1.pintuMasuk, daun = new Pahat().kotak('kaca', W.logam, 0.05, 0.05, -0.01, m.w - 0.1, 2.25, 0.02);
    for (const x of [0, m.w - 0.06]) daun.kotak('logam', W.rangka, x, 0, -0.025, 0.06, 2.36, 0.05);
    for (const y of [0, 2.3]) daun.kotak('logam', W.rangka, 0, y, -0.025, m.w, 0.06, 0.05);
    daun.kotak('kayu', W.kayuTua, m.w - 0.16, 0.8, -0.06, 0.035, 0.7, 0.12);
    p1.tempel(daun, letak(m.x + 0.02, 0, m.y + 0.1, Math.PI / 2 - 0.12));
  }
  const perabot1 = new Group();
  for (const pot of POT.filter(q => q.lantai === 1)) perabot1.add(tanamanPot(p1, pot, bahan, 0));
  // Kaca taman lantai 1
  for (const [x, z, w, h] of [[t.x, t.y, t.w, 0], [t.x, t.y + t.h, t.w, 0], [t.x, t.y, 0, t.h], [t.x + t.w, t.y, 0, t.h]]) {
    p1.kotak('kaca', W.logam, x - 0.01, 0, z - 0.01, w || 0.02, PLAFON, h || 0.02);
    const n = 3, panjang = w || h;
    for (let i = 0; i <= n; i++) p1.kotak('logam', W.rangka, x - 0.025 + (w ? w * i / n : 0), 0, z - 0.025 + (h ? h * i / n : 0), 0.05, PLAFON, 0.05);
    for (const y of [0, PLAFON - 0.06]) p1.kotak('logam', W.rangka, x - 0.03, y, z - 0.03, w ? panjang : 0.06, 0.06, h ? panjang : 0.06);
  }
  perabot1.add(p1.selesai(bahan));
  const dinding1 = susunDinding(d, l1);
  akar.add(perabot1, dinding1.selesai(bahan));

  // Taman: satu kelompok per pohon supaya bisa tumbuh dari pangkalnya
  const tanah = new Pahat().kotak('polos', W.tanah, t.x, -0.02, t.y, t.w, 0.14, t.h);
  for (const [x, z, s] of [[1.7, 1.8, 0.2], [2.05, 1.6, 0.13], [1.5, 2.15, 0.11], [3.2, 1.9, 0.16], [0.4, 1.9, 0.14]]) tanah.tambah('polos', new SphereGeometry(s, 10, 7), '#aeb4ae', new Matrix4().makeScale(1.2, 0.6, 1).setPosition(t.x + x, 0.14, t.y + z));
  akar.add(tanah.selesai(bahan));
  const r = acak(31), semak: [number, number, number, number][] = [];
  for (let i = 0; i < 22; i++) semak.push([t.x + 0.3 + r() * (t.w - 0.6), 0.2 + r() * 0.16, t.y + 0.3 + r() * (t.h - 0.6), 0.2 + r() * 0.14]);
  const taman = [new Group().add(rumpun(semak, 900, 0.17, 5, bahan.daun))];
  POHON.forEach(([x, z, s], i) => { const g = pohon(s, 40 + i * 17, bahan); g.position.set(t.x + x, 0.1, t.y + z); taman.push(g); });
  akar.add(...taman);

  // Lantai 2: pelat, isi, dan lampu gantung lantai 1 yang menempel di pelat
  const lantai2 = new Group(), p2 = isiLantai(d, l2);
  lantai2.position.y = TINGGI;
  for (const k of lubangi({ x: -T, y: -T, w: l2.w + 2 * T, h: l2.h + 2 * T }, [t, d.tangga])) p2.kotak('polos', '#d5dad7', k.x, -TEBAL_LANTAI, k.y, k.w, TEBAL_LANTAI - 0.02, k.h);
  const gantung = (p: Pahat, m: Meja, geser: number) => {
    if (m.zona === 'bilik' || m.zona === 'teras') return;
    const mendatar = m.w > m.h, n = Math.max(1, Math.round(Math.max(m.w, m.h) / 1.3)), sub = new Pahat();
    for (let i = 0; i < n; i++) { const b = (i + 0.5) / n; lampuGantung(sub, m.x + m.w * (mendatar ? b : 0.5), m.y + m.h * (mendatar ? 0.5 : b), PLAFON); }
    p.tempel(sub, letak(0, geser, 0));
  };
  d.meja.filter(m => m.lantai === 1).forEach(m => gantung(p2, m, -TINGGI));
  if (l2.rak) rakBuku(p2, l2.rak);
  const baca = l2.area.find(a => a.jenis === 'baca');
  if (baca) for (const m of d.meja.filter(m => m.zona === 'baca')) p2.tabung('polos', '#cfa693', m.x + m.w / 2, 0, m.y + m.h / 2, 0.95, 0.95, 0.012, 36);
  for (const [x1, z1, x2, z2] of [[t.x, t.y, t.x + t.w, t.y], [t.x, t.y + t.h, t.x + t.w, t.y + t.h], [t.x, t.y, t.x, t.y + t.h], [t.x + t.w, t.y, t.x + t.w, t.y + t.h]]) pagar(p2, x1, z1, x2, z2);
  const teras = areaTeras(l2);
  if (teras) { pagar(p2, teras.x - 0.08, teras.y, teras.x - 0.08, teras.y + teras.h + 0.08); pagar(p2, teras.x - 0.08, teras.y + teras.h + 0.08, teras.x + teras.w, teras.y + teras.h + 0.08); }
  for (const pot of POT.filter(q => q.lantai === 2)) lantai2.add(tanamanPot(p2, pot, bahan, 0));
  lantai2.add(p2.selesai(bahan));
  const dinding2 = susunDinding(d, l2);
  lantai2.add(dinding2.selesai(bahan));

  // Atap dengan kaca di atas taman, terbuka di atas teras
  const atap = new Group(), pa = new Pahat();
  atap.position.y = TINGGI;
  for (const k of lubangi({ x: -T, y: -T, w: l2.w + 2 * T, h: l2.h + 2 * T }, [t, ...(teras ? [{ x: teras.x - 1, y: teras.y, w: teras.w + 1, h: teras.h + 1 }] : [])])) pa.kotak('polos', '#d5dad7', k.x, PLAFON, k.y, k.w, 0.2, k.h);
  pa.kotak('kaca', W.logam, t.x, PLAFON + 0.12, t.y, t.w, 0.02, t.h);
  for (let i = 0; i <= 3; i++) pa.kotak('logam', W.rangka, t.x + (t.w - 0.05) * i / 3, PLAFON + 0.08, t.y, 0.05, 0.1, t.h).kotak('logam', W.rangka, t.x, PLAFON + 0.08, t.y + (t.h - 0.05) * i / 3, t.w, 0.1, 0.05);
  d.meja.filter(m => m.lantai === 2).forEach(m => gantung(pa, m, 0));
  atap.add(pa.selesai(bahan));

  akar.add(lantai2, atap);
  akar.position.copy(NOL);
  return { akar, perabot1, lantai2, atap, taman, dinding1, dinding2 };
}
