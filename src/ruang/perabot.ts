import {
  BoxGeometry, BufferAttribute, type BufferGeometry, CircleGeometry, CylinderGeometry, LatheGeometry, Matrix4, TorusGeometry, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Benda } from './model';
import { letak, letakGambar, Pahat, type Bahan, type NamaGambar } from './pahat';

export const W = {
  dinding: '#e2e1da', dindingLuar: '#dcdcd4', lis: '#c9c7bd', kayu: '#c99f6a', kayuTua: '#80603f', rangka: '#2f3a3f',
  logam: '#a4adaf', gelap: '#23292c', keramik: '#ebe8df', tanah: '#4d4232', batu: '#d9dad3', baja: '#c3c8c9',
  bilik: '#b7b1bd', colokan: '#e6a817', plafon: '#e4e3dd', daun: ['#4f7a45', '#6a9458', '#83a868', '#3d6638'],
};

// Benda pindaian; kosong berarti dipakai bentuk buatan sendiri.
let pindaian: Benda = {};
export function pakaiPindaian(b: Benda): void { pindaian = b; }
export const adaPindaian = (nama: string): boolean => !!pindaian[nama];

export function taruh(p: Pahat, nama: string, x: number, y: number, z: number, putar = 0, skala = 1): boolean {
  const bagian = pindaian[nama];
  if (!bagian) return false;
  const m = letak(x, y, z, putar, new Vector3(skala, skala, skala));
  for (const b of bagian) p.pindaian(b.kunci, b.bentuk, m);
  return true;
}

export function acak(benih: number): () => number {
  return () => { benih = (benih * 16807) % 2147483647; return benih / 2147483647; };
}

// ---------- Bentuk dasar ----------

/** Bantal berisi: tepinya membulat dan tengahnya mengembung. Titik asal di tengah, sisi tipisnya sumbu y. */
export function bantal(w: number, t: number, d: number, bulat: number, kembung: number, bagi = 3): BufferGeometry {
  const n = [bagi + 2, 3, bagi + 2], h = [w / 2, t / 2, d / 2], g = new BoxGeometry(2, 2, 2, n[0], n[1], n[2]), p = g.attributes.position;
  const r = Math.min(bulat, ...h.map(v => v * 0.98)), v = [0, 0, 0], sisa = new Vector3();
  for (let i = 0; i < p.count; i++) {
    for (let s = 0; s < 3; s++) {
      const urut = Math.round((p.getComponent(i, s) + 1) / 2 * n[s]), dalam = h[s] - r;
      v[s] = urut === 0 ? -h[s] : urut === n[s] ? h[s] : dalam * ((urut - 1) / (n[s] - 2) * 2 - 1);
    }
    const inti = v.map((x, s) => Math.max(r - h[s], Math.min(h[s] - r, x)));
    sisa.set(v[0] - inti[0], v[1] - inti[1], v[2] - inti[2]);
    if (sisa.lengthSq() > 1e-12) sisa.setLength(r);
    const naik = 1 + kembung / h[1] * (1 - (inti[0] / h[0]) ** 2) * (1 - (inti[2] / h[2]) ** 2);
    p.setXYZ(i, inti[0] + sisa.x, (inti[1] + sisa.y) * naik, inti[2] + sisa.z);
  }
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  const halus = mergeVertices(g, 1e-5);
  halus.computeVertexNormals();
  return halus;
}

/** Benda putar (cangkir, panci, botol) dari garis tepinya: pasangan jari-jari dan tinggi, dari bawah ke atas. */
export function bubut(p: Pahat, bahan: Bahan, warna: string, x: number, y: number, z: number, tepi: [number, number][], sisi = 14): Pahat {
  return p.tambah(bahan, new LatheGeometry(tepi.map(([r, t]) => new Vector2(Math.max(r, 1e-4), t)), sisi), warna, letak(x, y, z));
}

/** Pipa lurus di antara dua titik. */
export function pipa(p: Pahat, bahan: Bahan, warna: string, a: [number, number, number], b: [number, number, number], r: number, sisi = 6, r2 = r): Pahat {
  const dari = new Vector3(...a), arah = new Vector3(...b).sub(dari), panjang = arah.length();
  const g = new CylinderGeometry(r2, r, panjang, sisi).translate(0, panjang / 2, 0);
  const m = new Matrix4().makeTranslation(dari.x, dari.y, dari.z);
  const q = new Matrix4();
  const atas = arah.normalize(), bantu = Math.abs(atas.y) > 0.99 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
  const sx = new Vector3().crossVectors(bantu, atas).normalize(), sz = new Vector3().crossVectors(sx, atas);
  return p.tambah(bahan, g, warna, m.multiply(q.makeBasis(sx, atas, sz)));
}

const REBAH = new Matrix4().makeRotationX(-Math.PI / 2);

/** Cakram bergambar, menghadap ke atas. */
function cakramGambar(p: Pahat, nama: NamaGambar, y: number, r: number): void {
  const g = new CircleGeometry(r, 16), uv = g.attributes.uv as BufferAttribute;
  letakGambar(uv, nama);
  p.tambah('gambar', g, '#fff', new Matrix4().makeTranslation(0, y, 0).multiply(REBAH));
}

// ---------- Perabot. Semua menghadap +z, titik asal di lantai. ----------

/** Kursi empuk putih dengan rangka besi hitam: kaki dan lengannya satu bingkai di tiap sisi. */
export function kursiRangka(): Pahat {
  const p = new Pahat(), t = 0.026, kain = '#e3e2da';
  for (const s of [-1, 1]) {
    const x = s * 0.275 - t / 2;
    p.kotak('logam', W.gelap, x, 0, -0.26, t, t, 0.5).kotak('kayu', W.kayuTua, x - 0.006, 0.625, -0.25, t + 0.012, 0.018, 0.46);
    p.kotak('logam', W.gelap, x, 0.6, -0.26, t, t, 0.5);
    for (const z of [-0.26, 0.24 - t]) p.kotak('logam', W.gelap, x, t, z, t, 0.6 - t, t);
  }
  for (const [y, z] of [[0.3, 0.17], [0.3, -0.22], [0.6, -0.26]]) p.kotak('logam', W.gelap, -0.27, y, z, 0.54, t, t);
  p.tambah('kulit', bantal(0.51, 0.12, 0.47, 0.04, 0.012), kain, letak(0, 0.39, 0.01));
  p.tambah('kulit', bantal(0.51, 0.11, 0.46, 0.04, 0.014), kain, new Matrix4().makeRotationX(Math.PI / 2 - 0.13).setPosition(0, 0.685, -0.2));
  return p;
}

export function kursiSantai(warna: string): Pahat {
  const p = new Pahat();
  for (const [x, z] of [[-0.24, -0.22], [0.24, -0.22], [-0.24, 0.22], [0.24, 0.22]]) p.tabung('kayu', W.kayuTua, x, 0, z, 0.018, 0.013, 0.2, 7);
  p.kotak('kain', warna, -0.3, 0.2, -0.28, 0.6, 0.18, 0.56, 0.06);
  p.tambah('kain', new RoundedBoxGeometry(0.6, 0.5, 0.13, 1, 0.06), warna, new Matrix4().makeRotationX(-0.16).setPosition(0, 0.56, -0.26));
  for (const s of [-1, 1]) p.kotak('kain', warna, s * 0.29 - 0.05, 0.26, -0.26, 0.1, 0.26, 0.5, 0.045);
  return p;
}

/** Sofa setinggi kursi makan: dudukan 46 cm dan sandaran tegak, supaya nyaman untuk laptop. */
export function sofaPanjang(panjang: number, orang: number, warna: string): Pahat {
  const p = new Pahat(), a = -panjang / 2, bagi = panjang / orang;
  p.kotak('kayu', W.kayuTua, a + 0.03, 0.09, -0.27, panjang - 0.06, 0.17, 0.5);
  for (let i = 0; i <= orang; i += Math.max(1, Math.round(orang / 3))) for (const z of [-0.21, 0.18]) pipa(p, 'logam', W.gelap, [a + 0.1 + (panjang - 0.2) * i / orang, 0, z], [a + 0.1 + (panjang - 0.2) * i / orang, 0.09, z], 0.018, 8);
  for (let i = 0; i < orang; i++) {
    const x = a + (i + 0.5) * bagi;
    p.tambah('kain', bantal(bagi - 0.006, 0.19, 0.5, 0.045, 0.016), warna, letak(x, 0.352, 0.06));
    p.tambah('kain', bantal(bagi - 0.006, 0.13, 0.52, 0.045, 0.018), warna, new Matrix4().makeRotationX(Math.PI / 2 - 0.09).setPosition(x, 0.7, -0.225));
  }
  return p;
}

export function kursiTeras(): Pahat {
  const p = new Pahat();
  if (taruh(p, 'kursilipat', 0, 0, -0.07, 0, 0.98)) return p;
  for (const [x, z] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) p.tabung('logam', W.rangka, x, 0, z, 0.013, 0.013, z < 0 ? 0.82 : 0.44, 7);
  for (let i = 0; i < 5; i++) p.kotak('kayu', W.kayu, -0.21, 0.44, -0.21 + i * 0.086, 0.42, 0.02, 0.07);
  for (let i = 0; i < 3; i++) p.kotak('kayu', W.kayu, -0.21, 0.56 + i * 0.095, -0.215, 0.42, 0.075, 0.02);
  return p;
}

/** Laptop terbuka. Pemakainya di sisi -z. */
export function laptop(ragam = 0): Pahat {
  const p = new Pahat(), badan = ['#b9bec1', '#4a5055', '#c9c4ba'][ragam % 3], balik = letak(0, 0, 0, Math.PI);
  p.kotak('logam', badan, -0.16, 0.002, -0.11, 0.32, 0.013, 0.22, 0.006);
  p.gambar('gambar', 'ketik', 0.284, 0.1, letak(0, 0.0156, 0.028).multiply(balik).multiply(REBAH));
  p.kotak('logam', ragam % 3 === 1 ? '#5b6167' : '#a5abae', -0.05, 0.0145, -0.098, 0.1, 0.0012, 0.062);
  const buka = new Matrix4().makeRotationX(0.27).setPosition(0, 0.112, 0.137);
  p.tambah('logam', new RoundedBoxGeometry(0.32, 0.206, 0.007, 1, 0.003), badan, buka);
  p.tambah('polos', new BoxGeometry(0.312, 0.198, 0.001), '#15181a', buka.clone().multiply(letak(0, 0, -0.0037)));
  p.gambar('layar', `layar${ragam % 4}` as NamaGambar, 0.296, 0.185, buka.clone().multiply(letak(0, 0.002, -0.0046, Math.PI)));
  pipa(p, 'logam', '#33383c', [-0.13, 0.014, 0.108], [0.13, 0.014, 0.108], 0.006, 8);
  return p;
}

const CANGKIR: [number, number][] = [[0, 0], [0.02, 0], [0.023, 0.005], [0.035, 0.026], [0.041, 0.06], [0.0385, 0.0605], [0.033, 0.03], [0.02, 0.008], [0, 0.006]];

/** Cangkir bergagang. `isi` memberi kopi susu berhias di dalamnya. */
export function mug(p: Pahat, warna: string, m: Matrix4, isi = false): void {
  const q = new Pahat();
  bubut(q, 'polos', warna, 0, 0, 0, CANGKIR, isi ? 14 : 10);
  q.tambah('polos', new TorusGeometry(0.017, 0.0042, 4, 8), warna, letak(0.05, 0.034, 0));
  if (isi) cakramGambar(q, 'latte', 0.05, 0.0375);
  p.tempel(q, m);
}

export function cangkir(): Pahat {
  const p = new Pahat();
  bubut(p, 'polos', W.keramik, 0, 0, 0, [[0, 0], [0.036, 0], [0.042, 0.005], [0.074, 0.013], [0.0745, 0.0155], [0.04, 0.0085], [0, 0.0075]], 16);
  mug(p, W.keramik, letak(0, 0.008, 0, 0.7), true);
  p.kotak('baja', W.baja, 0.046, 0.0145, -0.045, 0.007, 0.002, 0.09);
  return p;
}

export function piring(): Pahat {
  const p = new Pahat();
  bubut(p, 'polos', W.keramik, 0, 0, 0, [[0, 0], [0.066, 0], [0.074, 0.004], [0.117, 0.016], [0.118, 0.019], [0.075, 0.0085], [0, 0.0075]], 22);
  if (!taruh(p, 'croissant', 0, 0.009, 0, 0.6)) p.tabung('polos', '#c99a55', 0, 0.018, 0, 0.06, 0.07, 0.035, 9);
  return p;
}

/** Buku tulis terbuka dengan pena. */
export function buku(warna: string): Pahat {
  const p = new Pahat();
  p.kotak('kulit', warna, -0.152, 0, -0.108, 0.304, 0.005, 0.216, 0.002);
  for (const s of [-1, 1]) {
    p.kotak('polos', '#efe9da', s > 0 ? 0.002 : -0.146, 0.005, -0.103, 0.144, 0.007, 0.206);
    p.gambar('gambar', 'catatan', 0.14, 0.2, letak(s * 0.074, 0.0126, 0, Math.PI).multiply(REBAH));
  }
  return pipa(p, 'polos', '#2c4a63', [0.03, 0.017, -0.07], [0.12, 0.017, 0.05], 0.0042, 7);
}

export function lampuGantung(p: Pahat, x: number, z: number, atap: number): void {
  p.tabung('logam', W.gelap, x, 2.14, z, 0.004, 0.004, atap - 2.14, 5).tabung('logam', W.gelap, x, atap - 0.02, z, 0.045, 0.05, 0.02, 14).tabung('logam', W.gelap, x, 2.115, z, 0.022, 0.03, 0.05, 12);
  bubut(p, 'kayu', W.kayu, x, 1.96, z, [[0.176, 0], [0.18, 0.004], [0.145, 0.055], [0.085, 0.13], [0.03, 0.16]], 24);
  bubut(p, 'polos', '#f3e6cb', x, 1.96, z, [[0.03, 0.155], [0.08, 0.126], [0.14, 0.052], [0.176, 0]], 24);
  p.tabung('nyala', '#ffe9bd', x, 1.985, z, 0.14, 0.14, 0.006, 20);
}

/** Satu buku di rak: punggungnya melengkung, sebagian bergaris judul. */
export function bukuRak(p: Pahat, x: number, y: number, z: number, w: number, t: number, d: number, warna: string, garis: string | null): void {
  p.kotak('polos', warna, x, y, z, w, t, d);
  const g = new CylinderGeometry(1, 1, t, 3, 1, true, -Math.PI / 2, Math.PI).scale(w / 2, 1, 0.006);
  p.tambah('polos', g, warna, letak(x + w / 2, y + t / 2, z + d));
  if (garis) for (const [a, tebal] of [[0.74, 0.035], [0.16, 0.012]]) p.kotak('polos', garis, x + w * 0.12, y + t * a, z + d, w * 0.76, tebal, 0.0072);
}

/** Bingkai kayu tipis dengan poster. Menghadap +z, titik asal di tengah. */
export function bingkai(nama: NamaGambar, w: number, h: number): Pahat {
  const p = new Pahat(), t = 0.022;
  p.kotak('polos', '#f4f1e8', -w / 2, -h / 2, 0, w, h, 0.012);
  for (const s of [-1, 1]) p.kotak('kayu', W.kayuTua, s * (w / 2 - t / 2) - t / 2, -h / 2, 0, t, h, 0.03).kotak('kayu', W.kayuTua, -w / 2, s * (h / 2 - t / 2) - t / 2, 0, w, t, 0.0295);
  const lw = w - 0.13, lh = lw * 352 / 256;
  p.gambar('gambar', nama, lw, Math.min(lh, h - 0.1), letak(0, 0, 0.0135));
  return p;
}
