import { CylinderGeometry, Matrix4, SphereGeometry, TorusGeometry } from 'three';
import type { Kotak } from '../data/tipe';
import { PLAFON } from './bangunan';
import { letak, Pahat } from './pahat';
import { acak, bubut, mug, pipa, taruh, W } from './perabot';

const BIJI = '#3b2415';

/** Mesin espresso dua kepala. Barista di sisi +z, titik asal di meja. */
function mesinEspresso(): Pahat {
  const p = new Pahat(), enamel = '#c96f4a';
  for (const x of [-0.31, 0.31]) for (const z of [-0.17, 0.17]) p.tabung('polos', W.gelap, x, 0, z, 0.02, 0.026, 0.05, 10);
  p.kotak('baja', W.baja, -0.35, 0.05, -0.22, 0.7, 0.085, 0.45, 0.012);
  p.kotak('polos', '#101314', -0.33, 0.1352, 0.0, 0.66, 0.002, 0.21);
  for (let i = 0; i < 22; i++) p.kotak('baja', W.baja, -0.325 + i * 0.0302, 0.137, 0.0, 0.012, 0.006, 0.21);
  p.kotak('baja', W.baja, -0.35, 0.135, -0.22, 0.7, 0.25, 0.2, 0.008);
  p.kotak('baja', W.baja, -0.35, 0.36, -0.22, 0.7, 0.13, 0.41, 0.025);
  for (const s of [-1, 1]) p.kotak('polos', enamel, s * 0.365 - 0.017, 0.045, -0.235, 0.034, 0.47, 0.46, 0.016);
  p.kotak('polos', enamel, -0.349, 0.4, -0.228, 0.698, 0.05, 0.012, 0.004);
  for (const x of [-0.17, 0.17]) {
    p.tabung('baja', W.baja, x, 0.3, 0.09, 0.042, 0.036, 0.065, 18).tabung('baja', W.logam, x, 0.268, 0.09, 0.036, 0.033, 0.03, 18);
    pipa(p, 'polos', W.gelap, [x, 0.283, 0.125], [x, 0.268, 0.25], 0.011, 10, 0.014);
    for (const s of [-0.012, 0.012]) pipa(p, 'baja', W.baja, [x + s * 0.4, 0.27, 0.09], [x + s, 0.236, 0.09], 0.006, 6);
    for (let i = 0; i < 4; i++) p.kotak('polos', i ? '#e8e4da' : enamel, x - 0.052 + i * 0.03, 0.42, 0.189, 0.018, 0.012, 0.006, 0.003);
  }
  p.tambah('polos', new CylinderGeometry(0.03, 0.03, 0.012, 20).rotateX(Math.PI / 2), '#f2efe6', letak(0, 0.425, 0.192));
  p.tambah('logam', new TorusGeometry(0.03, 0.004, 6, 20), W.gelap, letak(0, 0.425, 0.197));
  pipa(p, 'polos', '#9c2f22', [0, 0.425, 0.2], [0.014, 0.442, 0.2], 0.0016, 4);
  for (const s of [-1, 1]) {
    p.tambah('polos', new CylinderGeometry(0.021, 0.021, 0.035, 12).rotateX(Math.PI / 2), W.gelap, letak(s * 0.305, 0.425, 0.203));
    pipa(p, 'baja', W.baja, [s * 0.305, 0.37, 0.16], [s * 0.318, 0.3, 0.215], 0.0055, 7);
    pipa(p, 'baja', W.baja, [s * 0.318, 0.3, 0.215], [s * 0.3, 0.165, 0.235], 0.0055, 7);
  }
  // Pagar penghangat dan cangkir terbalik di atasnya.
  for (const z of [-0.2, 0.17]) pipa(p, 'baja', W.baja, [-0.33, 0.54, z], [0.33, 0.54, z], 0.0045, 6);
  for (const x of [-0.33, 0.33]) { pipa(p, 'baja', W.baja, [x, 0.54, -0.2], [x, 0.54, 0.17], 0.0045, 6); for (const z of [-0.2, 0.17]) pipa(p, 'baja', W.baja, [x, 0.48, z], [x, 0.54, z], 0.0045, 6); }
  for (let i = 0; i < 6; i++) for (const z of [-0.13, -0.02, 0.09]) mug(p, (i + (z > 0 ? 1 : 0)) % 4 === 3 ? '#b9cdc4' : W.keramik, letak(-0.265 + i * 0.106, 0.552, z, i * 0.8).multiply(new Matrix4().makeRotationX(Math.PI)));
  // Teko susu di rak tetes
  bubut(p, 'baja', W.baja, 0.02, 0.143, 0.1, [[0, 0], [0.04, 0], [0.043, 0.01], [0.034, 0.075], [0.037, 0.095], [0.034, 0.094], [0.03, 0.075], [0.038, 0.012], [0, 0.008]], 16);
  p.tambah('baja', new TorusGeometry(0.025, 0.0045, 5, 12), W.baja, letak(-0.026, 0.195, 0.1));
  return p;
}

function penggiling(): Pahat {
  const p = new Pahat();
  p.kotak('polos', W.gelap, -0.09, 0, -0.12, 0.18, 0.035, 0.26, 0.012).kotak('polos', '#2f3639', -0.07, 0.03, -0.1, 0.14, 0.29, 0.14, 0.03);
  pipa(p, 'baja', W.baja, [0, 0.25, 0.03], [0, 0.2, 0.085], 0.022, 10);
  for (const x of [-0.022, 0.022]) pipa(p, 'baja', W.baja, [x, 0.13, 0.03], [x, 0.13, 0.12], 0.005, 6);
  bubut(p, 'polos', BIJI, 0, 0.325, -0.03, [[0.036, 0], [0.038, 0.02], [0.064, 0.085], [0.03, 0.1], [0, 0.103]], 16);
  bubut(p, 'gelas', '#dfe8ea', 0, 0.32, -0.03, [[0.042, 0], [0.044, 0.02], [0.08, 0.11], [0.082, 0.19]], 18);
  p.tabung('polos', W.gelap, 0, 0.51, -0.03, 0.084, 0.084, 0.014, 18);
  p.gambar('layar', 'kasir', 0.045, 0.03, letak(0, 0.27, 0.041));
  return p;
}

/** Layar kasir miring. Kasirnya di sisi +z. */
function kasir(): Pahat {
  const p = new Pahat(), miring = new Matrix4().makeRotationX(-0.42).setPosition(0, 0.2, 0.01), m = (x: number, y: number, z: number) => miring.clone().multiply(letak(x, y, z));
  p.kotak('logam', '#d5d7d6', -0.085, 0, -0.08, 0.17, 0.012, 0.16, 0.005);
  pipa(p, 'logam', '#d5d7d6', [0, 0.01, -0.03], [0, 0.18, -0.012], 0.013, 10);
  const q = new Pahat().kotak('polos', '#17191b', -0.15, -0.105, -0.008, 0.3, 0.21, 0.014, 0.005);
  p.tempel(q, miring);
  p.gambar('layar', 'kasir', 0.28, 0.188, m(0, 0, 0.0068));
  // Mesin kartu untuk pelanggan
  p.tempel(new Pahat().kotak('polos', '#24282b', -0.038, 0, -0.08, 0.076, 0.028, 0.16, 0.01).kotak('layar', '#24282b', -0.028, 0.027, -0.066, 0.056, 0.003, 0.036).kotak('polos', '#596066', -0.028, 0.0265, -0.02, 0.056, 0.004, 0.075), letak(0.24, 0, -0.12, Math.PI + 0.2));
  return p;
}

/** Etalase kue berangka hitam dengan lampu hangat. Memanjang di sumbu z, `w` tebalnya. */
function etalase(w: number, h: number, d: number): Pahat {
  const p = new Pahat(), t = 0.014;
  p.kotak('gelas', '#e6eff0', 0.004, 0.03, 0.004, w - 0.008, h - 0.03, d - 0.008).kotak('polos', W.gelap, 0, 0, 0, w, 0.03, d);
  for (const x of [0, w - t]) for (const z of [0, d - t]) p.kotak('logam', W.gelap, x, 0.03, z, t, h - 0.03, t);
  for (const x of [0, w - t]) p.kotak('logam', W.gelap, x, h, 0, t, t, d);
  for (const z of [0, d - t]) p.kotak('logam', W.gelap, 0, h, z, w, t, t);
  p.kotak('gelas', '#e6eff0', t, h + 0.004, t, w - 2 * t, 0.006, d - 2 * t).kotak('nyala', '#ffe2ae', 0.05, h - 0.008, 0.04, 0.02, 0.006, d - 0.08);
  p.kotak('gelas', '#d5e6e6', 0.02, h * 0.52, 0.02, w - 0.04, 0.008, d - 0.04);
  for (const z of [0.02, d - 0.032]) p.kotak('logam', W.gelap, 0.02, h * 0.52 - 0.01, z, w - 0.04, 0.01, 0.012);
  const label = (y: number, z: number) => p.kotak('polos', '#f7f3e8', w - 0.05, y, z - 0.035, 0.004, 0.035, 0.07).kotak('polos', '#6b5a4c', w - 0.0455, y + 0.018, z - 0.022, 0.001, 0.004, 0.044);
  const alas = (y: number, z: number, r: number) => bubut(p, 'polos', W.keramik, w * 0.46, y, z, [[0, 0], [r * 0.7, 0], [r, 0.01], [r, 0.013], [0, 0.007]], 22);
  const atas = h * 0.52 + 0.008;
  for (const z of [0.2, 0.47, 0.75]) label(0.03, z);
  for (const z of [0.25, 0.7]) label(atas, z);
  p.kotak('kayu', W.kayu, 0.05, atas, 0.05, w - 0.14, 0.014, d - 0.1, 0.004);
  for (let i = 0; i < 5; i++) for (const x of [0.12, 0.25]) taruh(p, 'croissant', x, atas + 0.013, 0.13 + i * 0.175, 1.35 + (i * 7 + x * 40) % 5 * 0.12, 0.72);
  alas(0.03, 0.21, 0.135);
  taruh(p, 'kuestroberi', w * 0.46, 0.041, 0.21, 0.4, 0.95);
  alas(0.03, 0.48, 0.13);
  taruh(p, 'kue', w * 0.46, 0.041, 0.48, 0.7, 0.95);
  for (const [x, z] of [[0.11, 0.7], [0.23, 0.7], [0.11, 0.82], [0.23, 0.82]]) {
    bubut(p, 'polos', '#7a4a2c', x, 0.03, z, [[0.026, 0], [0.036, 0.036], [0.044, 0.044], [0.036, 0.062], [0, 0.07]], 12);
    p.tambah('polos', new SphereGeometry(0.009, 7, 5), '#a8322d', letak(x, 0.102, z));
  }
  return p;
}

/** Lemari bawah berpintu. Menghadap +z, titik asal di sudut kiri belakang. */
function lemariBawah(panjang: number, dalam: number, tinggi: number, bahan: 'baja' | 'kayu', warna: string, pintu: number, lewati: number[] = []): Pahat {
  const p = new Pahat(), w = panjang / pintu;
  p.kotak('polos', '#1c2022', 0.01, 0, 0.02, panjang - 0.02, 0.1, dalam - 0.1).kotak('polos', '#2a2f31', 0, 0.1, 0, panjang, tinggi - 0.1, dalam - 0.02);
  for (let i = 0; i < pintu; i++) {
    if (lewati.includes(i)) continue;
    const x = i * w + 0.003;
    if (i % 3 === 1) for (let k = 0; k < 3; k++) {
      const y = 0.105 + k * (tinggi - 0.11) / 3, t = (tinggi - 0.11) / 3 - 0.006;
      p.kotak(bahan, warna, x, y, dalam - 0.02, w - 0.006, t, 0.019);
      pipa(p, 'baja', W.baja, [x + w * 0.25, y + t - 0.045, dalam + 0.025], [x + w * 0.75, y + t - 0.045, dalam + 0.025], 0.006, 8);
    } else {
      p.kotak(bahan, warna, x, 0.105, dalam - 0.02, w - 0.006, tinggi - 0.112, 0.019);
      pipa(p, 'baja', W.baja, [x + w * 0.25, tinggi - 0.06, dalam + 0.025], [x + w * 0.75, tinggi - 0.06, dalam + 0.025], 0.006, 8);
    }
  }
  return p;
}

function panci(r: number, t: number, tutup: boolean): Pahat {
  const p = new Pahat();
  bubut(p, 'baja', W.baja, 0, 0, 0, [[0, 0], [r - 0.006, 0], [r, 0.008], [r, t], [r + 0.004, t + 0.003], [r - 0.004, t + 0.002], [r - 0.004, 0.012], [0, 0.01]], 24);
  for (const s of [-1, 1]) p.tambah('baja', new TorusGeometry(0.03, 0.0055, 6, 12), W.baja, letak(s * (r + 0.01), t * 0.75, 0).multiply(new Matrix4().makeRotationX(Math.PI / 2)));
  if (tutup) {
    bubut(p, 'baja', W.baja, 0, t, 0, [[r + 0.002, 0.003], [r + 0.002, 0.008], [r * 0.7, 0.022], [0, 0.03]], 24);
    bubut(p, 'polos', W.gelap, 0, t + 0.028, 0, [[0.007, 0], [0.007, 0.014], [0.017, 0.02], [0.015, 0.03], [0, 0.031]], 12);
  }
  return p;
}

function wajan(): Pahat {
  const p = new Pahat();
  bubut(p, 'logam', '#1d2022', 0, 0, 0, [[0, 0], [0.1, 0], [0.135, 0.042], [0.138, 0.043], [0.133, 0.041], [0.098, 0.006], [0, 0.005]], 24);
  return pipa(p, 'polos', '#1d2022', [0.13, 0.04, 0], [0.31, 0.075, 0], 0.009, 8, 0.013);
}

/** Kompor tanam: kaca hitam, empat tungku, dan dudukan besi. Lebarnya di sumbu x, tombol di sisi +z. */
function kompor(): Pahat {
  const p = new Pahat();
  p.kotak('polos', '#121517', -0.38, 0, -0.25, 0.76, 0.01, 0.5, 0.004);
  for (const [x, z, r] of [[-0.2, -0.11, 0.045], [0.18, -0.11, 0.035], [-0.2, 0.1, 0.035], [0.18, 0.1, 0.05]]) {
    p.tabung('logam', '#6d7475', x, 0.01, z, r + 0.018, r + 0.02, 0.006, 18).tabung('logam', '#1b1e20', x, 0.016, z, r, r, 0.01, 18);
    for (const s of [0, Math.PI / 2]) p.tempel(new Pahat().kotak('logam', '#1b1e20', -0.095, 0.03, -0.005, 0.19, 0.01, 0.01), letak(x, 0, z, s));
    for (let i = 0; i < 4; i++) p.kotak('logam', '#1b1e20', x + [0.09, -0.1, -0.005, -0.005][i], 0.01, z + [-0.005, -0.005, 0.09, -0.1][i], 0.01, 0.022, 0.01);
  }
  for (let i = 0; i < 4; i++) p.tabung('baja', W.baja, -0.1 + i * 0.065, 0.01, 0.215, 0.015, 0.017, 0.02, 14);
  return p;
}

/** Penyedot asap: corong baja dengan cerobong sampai plafon. Menempel di dinding pada z = 0. */
function penyedot(dasar: number): Pahat {
  const p = new Pahat(), w = 0.9, d = 0.5;
  p.kotak('baja', W.baja, -w / 2, dasar, 0, w, 0.06, d, 0.006).kotak('polos', '#2a2e30', -w / 2 + 0.05, dasar - 0.004, 0.05, w - 0.1, 0.006, d - 0.1);
  const g = new CylinderGeometry(0.15 * Math.SQRT2, 0.5 * Math.SQRT2, 0.26, 4, 1, true).rotateY(Math.PI / 4).toNonIndexed(), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) * w, q.getY(i), q.getY(i) > 0 ? (q.getZ(i) + 0.15) * 0.9 : (q.getZ(i) + 0.5) * d);
  g.computeVertexNormals();
  p.tambah('baja', g, W.baja, letak(0, dasar + 0.19, 0));
  p.kotak('baja', W.baja, -0.135, dasar + 0.32, 0, 0.27, PLAFON - dasar - 0.32, 0.27);
  for (let i = 0; i < 3; i++) p.tambah('polos', new CylinderGeometry(0.008, 0.008, 0.006, 10).rotateX(Math.PI / 2), i ? '#2a2e30' : '#7fbf8f', letak(0.3 + i * 0.03, dasar + 0.03, d + 0.002));
  for (const x of [-0.25, 0.25]) p.tabung('nyala', '#ffe9bd', x, dasar - 0.007, 0.28, 0.03, 0.03, 0.004, 14);
  return p;
}

function kulkas(w: number, t: number, d: number): Pahat {
  const p = new Pahat();
  p.kotak('polos', '#1c2022', 0.02, 0, 0.02, w - 0.04, 0.07, d - 0.06).kotak('baja', '#aeb4b5', 0, 0.07, 0, w, t - 0.07, d - 0.05);
  for (const s of [0, 1]) {
    p.kotak('baja', W.baja, s * w / 2 + 0.003, 0.62, d - 0.047, w / 2 - 0.006, t - 0.66, 0.047, 0.007);
    pipa(p, 'baja', '#8d9495', [w / 2 + (s ? 0.035 : -0.035), 0.85, d + 0.035], [w / 2 + (s ? 0.035 : -0.035), 1.45, d + 0.035], 0.009, 8);
  }
  p.kotak('baja', W.baja, 0.003, 0.08, d - 0.047, w - 0.006, 0.53, 0.047, 0.007);
  pipa(p, 'baja', '#8d9495', [w * 0.2, 0.54, d + 0.035], [w * 0.8, 0.54, d + 0.035], 0.009, 8);
  return p.kotak('layar', '#1a2226', w * 0.2, 1.52, d, 0.07, 0.035, 0.003);
}

/** Stoples kaca berisi, bertutup kayu. */
function stoples(p: Pahat, x: number, y: number, z: number, r: number, t: number, isi: string, penuh: number): void {
  p.tabung('polos', isi, x, y + 0.006, z, r - 0.006, r - 0.006, (t - 0.02) * penuh, 14);
  bubut(p, 'gelas', '#e2ecec', x, y, z, [[0, 0], [r, 0.002], [r, t - 0.02], [r * 0.9, t]], 16);
  p.tabung('kayu', W.kayu, x, y + t - 0.004, z, r * 0.93, r * 0.93, 0.018, 14);
}

function botol(p: Pahat, x: number, y: number, z: number, warna: string, label: string): void {
  bubut(p, 'polos', warna, x, y, z, [[0, 0], [0.033, 0], [0.036, 0.006], [0.036, 0.15], [0.03, 0.175], [0.013, 0.205], [0.013, 0.25], [0, 0.25]], 14);
  p.tabung('polos', label, x, y + 0.05, z, 0.0366, 0.0366, 0.075, 14).tabung('polos', W.gelap, x, y + 0.25, z, 0.012, 0.015, 0.022, 10);
  pipa(p, 'polos', W.gelap, [x, y + 0.272, z], [x + 0.035, y + 0.282, z], 0.0045, 6);
}

function tumpukPiring(p: Pahat, x: number, y: number, z: number, r: number, n: number, warna: string): void {
  for (let i = 0; i < n; i++) bubut(p, 'polos', warna, x, y + i * 0.011, z, [[0, 0], [r * 0.6, 0], [r, 0.013], [r, 0.016], [r * 0.6, 0.004], [0, 0.004]], 20);
}

function rakAtas(p: Pahat, x: number, z: number, w: number): void {
  const r = acak(12), isi = ['#5a3a22', '#d9b27a', '#b98a4e', '#e9dfc8', '#8a5a34'];
  for (const y of [1.42, 1.84]) {
    p.kotak('kayu', W.kayu, x, y, z, w, 0.032, 0.27, 0.004);
    for (const a of [0.18, w - 0.18]) p.kotak('logam', W.gelap, x + a, y - 0.12, z, 0.018, 0.12, 0.012).kotak('logam', W.gelap, x + a, y - 0.012, z, 0.018, 0.012, 0.24);
  }
  // Rak bawah: piring, mangkuk, dan cangkir. Rak atas: stoples, vas, dan botol sirup.
  const a = 1.452, b = 1.872, zz = z + 0.135;
  tumpukPiring(p, x + 0.15, a, zz, 0.105, 7, W.keramik);
  tumpukPiring(p, x + 0.4, a, zz, 0.085, 6, '#b9cdc4');
  for (let i = 0; i < 4; i++) bubut(p, 'polos', i % 2 ? '#d9b27a' : W.keramik, x + 0.63, a + i * 0.026, zz, [[0, 0], [0.034, 0], [0.074, 0.05], [0.076, 0.056], [0.07, 0.052], [0.032, 0.008], [0, 0.006]], 18);
  for (let i = 0; i < 8; i++) for (const k of [0, 1]) if (r() > 0.12) mug(p, [W.keramik, '#c98a66', '#8fa99a', '#d9b45e'][Math.floor(r() * 4)], letak(x + 0.83 + i * 0.112, a, zz - 0.055 + k * 0.1, r() * 1.4 - 0.7));
  for (let i = 0; i < 5; i++) stoples(p, x + 0.12 + i * 0.165, b, zz, 0.058, 0.17 + (i % 2) * 0.035, isi[i], 0.55 + r() * 0.35);
  if (!taruh(p, 'vas2', x + 1.05, b, zz, 0.5, 0.82)) p.tabung('polos', W.keramik, x + 1.05, b, zz, 0.05, 0.07, 0.24);
  for (let i = 0; i < 6; i++) botol(p, x + 1.27 + i * 0.105, b, zz - 0.02, ['#6b3d1e', '#a5662c', '#45603f'][i % 3], ['#efe6d2', '#e0c79a'][i % 2]);
  // Cangkir digantung di bawah rak pertama
  for (let i = 0; i < 7; i++) {
    const cx = x + 0.5 + i * 0.15;
    pipa(p, 'logam', W.gelap, [cx, 1.42, zz], [cx, 1.397, zz], 0.0025, 4);
    mug(p, i % 3 === 1 ? '#8fa99a' : W.keramik, letak(cx + 0.034, 1.327, zz).multiply(new Matrix4().makeRotationY(Math.PI)));
  }
}

export function dapurDanBar(p: Pahat, bar: Kotak, dapur: Kotak): void {
  // Meja bar: badan kayu berbilah, lekukan kaki, dan pijakan kuningan di sisi tamu.
  p.kotak('polos', '#1f2426', bar.x + 0.1, 0, bar.y + 0.03, bar.w - 0.2, 0.09, bar.h - 0.06);
  p.kotak('kayu', W.kayuTua, bar.x + 0.06, 0.09, bar.y, bar.w - 0.1, 0.93, bar.h);
  for (let y = bar.y + 0.012; y < bar.y + bar.h - 0.04; y += 0.062) p.kotak('kayu', W.kayu, bar.x + bar.w - 0.04, 0.09, y, 0.028, 0.93, 0.04);
  p.kotak('batu', W.batu, bar.x - 0.05, 1.02, bar.y - 0.05, bar.w + 0.12, 0.05, bar.h + 0.1);
  pipa(p, 'baja', '#b58a4a', [bar.x + bar.w + 0.09, 0.17, bar.y + 0.05], [bar.x + bar.w + 0.09, 0.17, bar.y + bar.h - 0.05], 0.016, 10);
  for (let i = 0; i < 4; i++) { const z = bar.y + 0.15 + i * (bar.h - 0.3) / 3; pipa(p, 'baja', '#b58a4a', [bar.x + bar.w - 0.03, 0.17, z], [bar.x + bar.w + 0.09, 0.17, z], 0.01, 8); }

  const t = 1.07, x = bar.x + 0.12, barista = -Math.PI / 2, my = bar.y + bar.h - 0.95;
  p.tempel(mesinEspresso(), letak(bar.x + 0.36, t, my, barista));
  p.tempel(penggiling(), letak(bar.x + 0.36, t, my - 0.56, barista));
  p.tempel(kasir(), letak(bar.x + 0.33, t, bar.y + 0.36, barista));
  p.tempel(etalase(0.42, 0.42, 0.95), letak(x, t, bar.y + 0.7));
  // Talenan roti di antara etalase dan penggiling, keranjang buah dan tanaman di ujung bar.
  if (!taruh(p, 'talenan', x + 0.24, t, bar.y + 1.8, 0.08, 0.72)) p.kotak('kayu', W.kayu, x + 0.08, t, bar.y + 1.66, 0.3, 0.022, 0.22, 0.008);
  for (const [dx, z, a] of [[0.17, 1.8, 1.5], [0.29, 1.79, 1.7]]) taruh(p, 'croissant', x + dx, t + 0.026, bar.y + z, a, 0.8);
  taruh(p, 'sukulen', x + 0.42, t, bar.y + bar.h - 0.13, 1, 0.8);
  // Papan menu digantung di atas bar, menghadap tamu.
  const mz = bar.y + bar.h / 2, mw = 1.5, mh = mw * 340 / 1024, mx = bar.x + 0.42;
  p.kotak('kayu', W.kayuTua, mx - 0.03, 2.19, mz - mw / 2 - 0.03, 0.03, mh + 0.06, mw + 0.06);
  p.gambar('gambar', 'menu', mw, mh, letak(mx + 0.002, 2.22 + mh / 2, mz, Math.PI / 2));
  for (const s of [-1, 1]) pipa(p, 'logam', W.gelap, [mx - 0.015, 2.25 + mh, mz + s * mw * 0.4], [mx - 0.015, PLAFON, mz + s * mw * 0.4], 0.004, 5);

  // Sisi barat: lemari baja, bak cuci, kompor, dan penyedot asap. Semua menghadap ke timur.
  const s = dapur.x + 0.015, a = dapur.y + 0.75, panjang = dapur.h - 0.9, timur = Math.PI / 2, kz = a + panjang / 2;
  p.tempel(lemariBawah(panjang, 0.7, 0.9, 'baja', W.baja, 6, [2, 3]), letak(s, 0, a + panjang, timur));
  p.kotak('batu', W.batu, s, 0.9, a, 0.74, 0.035, panjang);
  const oven = new Pahat().kotak('baja', W.baja, -0.575, 0.105, 0.68, 1.15, 0.788, 0.019).kotak('polos', '#0f1213', -0.4, 0.2, 0.699, 0.8, 0.42, 0.006, 0.002);
  pipa(oven, 'baja', W.baja, [-0.4, 0.68, 0.735], [0.4, 0.68, 0.735], 0.011, 10);
  for (const x of [-0.36, 0.36]) pipa(oven, 'baja', W.baja, [x, 0.68, 0.69], [x, 0.68, 0.735], 0.008, 8);
  for (let i = 0; i < 5; i++) oven.tambah('polos', new CylinderGeometry(0.02, 0.023, 0.03, 14).rotateX(Math.PI / 2), W.gelap, letak(-0.28 + i * 0.14, 0.81, 0.712));
  p.tempel(oven, letak(s, 0, kz, timur));
  const meja = 0.935;
  p.tempel(kompor(), letak(s + 0.36, meja, kz, timur));
  p.tempel(panci(0.105, 0.13, true), letak(s + 0.25, meja + 0.04, kz + 0.2, 0.4)).tempel(wajan(), letak(s + 0.46, meja + 0.04, kz - 0.18, -0.5));
  p.tempel(penyedot(1.72), letak(s, 0, kz, timur));
  // Bak cuci dengan keran leher angsa
  const cz = dapur.y + 3.62;
  p.kotak('baja', W.baja, s + 0.15, meja, cz - 0.27, 0.46, 0.006, 0.54, 0.003).kotak('polos', '#565e60', s + 0.18, meja + 0.0062, cz - 0.24, 0.4, 0.001, 0.48);
  pipa(p, 'baja', W.baja, [s + 0.1, meja, cz], [s + 0.1, meja + 0.27, cz], 0.012, 10);
  p.tambah('baja', new TorusGeometry(0.075, 0.011, 7, 12, Math.PI), W.baja, letak(s + 0.175, meja + 0.27, cz));
  pipa(p, 'baja', W.baja, [s + 0.25, meja + 0.27, cz], [s + 0.25, meja + 0.21, cz], 0.011, 10);
  pipa(p, 'baja', W.baja, [s + 0.1, meja + 0.08, cz], [s + 0.1, meja + 0.1, cz + 0.08], 0.006, 7);
  // Meja kerja di dekat pintu: talenan, buah, dan botol
  if (taruh(p, 'talenan', s + 0.4, meja, a + 0.4, 1.45, 0.95)) for (const [dx, dz, c] of [[0.36, 0.33, 1], [0.44, 0.4, 2.2], [0.38, 0.47, 0.4]]) taruh(p, 'lemon', s + dx, meja + 0.035, a + dz, c, 0.8);
  for (let i = 0; i < 3; i++) botol(p, s + 0.12, meja, a + 0.14 + i * 0.1, ['#3d5a35', '#a5662c', '#6b3d1e'][i], '#efe6d2');
  // Alat masak tergantung di rel
  pipa(p, 'baja', W.baja, [s + 0.05, 1.52, a + 0.08], [s + 0.05, 1.52, a + 0.95], 0.007, 8);
  for (let i = 0; i < 6; i++) {
    const z = a + 0.17 + i * 0.14, t = 0.2 + (i % 3) * 0.03, kayu = i % 2 === 0;
    pipa(p, kayu ? 'kayu' : 'baja', kayu ? W.kayu : W.baja, [s + 0.058, 1.51, z], [s + 0.058, 1.51 - t, z], 0.0055, 6);
    if (i % 3 === 0) p.tambah(kayu ? 'kayu' : 'baja', new SphereGeometry(0.036, 10, 7), kayu ? W.kayu : W.baja, new Matrix4().makeScale(0.4, 1.2, 1).setPosition(s + 0.058, 1.48 - t, z));
    else p.kotak(kayu ? 'kayu' : 'baja', kayu ? W.kayu : W.baja, s + 0.055, 1.42 - t, z - 0.032, 0.006, 0.1, 0.064, 0.003);
  }

  // Sisi utara: kulkas, lemari kayu, dan dua rak terbuka.
  const u = dapur.y + 0.075;
  p.tempel(kulkas(0.78, 1.95, 0.72), letak(dapur.x + 0.88, 0, u));
  p.tempel(lemariBawah(2.1, 0.55, 0.89, 'kayu', W.kayu, 4), letak(dapur.x + 1.75, 0, u));
  p.kotak('batu', W.batu, dapur.x + 1.74, 0.89, u, 2.12, 0.035, 0.585);
  rakAtas(p, dapur.x + 1.75, u, 2.1);
  const mu = 0.925;
  if (taruh(p, 'keranjang', dapur.x + 2.1, mu, u + 0.27, 0.1, 0.9)) { taruh(p, 'pisang', dapur.x + 2.05, mu + 0.045, u + 0.25, 0.9, 0.95); for (const [dx, dz] of [[2.17, 0.2], [2.21, 0.29], [2.15, 0.34]]) taruh(p, 'lemon', dapur.x + dx, mu + 0.04, u + dz, dx * 9, 0.85); }
  // Seduh manual: teko kaca di bawah corong
  for (const dx of [2.62, 2.92]) {
    const vx = dapur.x + dx, vz = u + 0.27;
    bubut(p, 'polos', BIJI, vx, mu + 0.004, vz, [[0, 0], [0.05, 0], [0.056, 0.03], [0.054, 0.045], [0, 0.045]], 16);
    bubut(p, 'gelas', '#e2ecec', vx, mu, vz, [[0, 0], [0.055, 0], [0.062, 0.03], [0.04, 0.1], [0.045, 0.115]], 18);
    bubut(p, 'polos', W.keramik, vx, mu + 0.116, vz, [[0.05, 0], [0.05, 0.006], [0.02, 0.008], [0.056, 0.075], [0.053, 0.075], [0.01, 0.01]], 18);
  }
  // Ketel leher angsa
  const ex = dapur.x + 3.28, ez = u + 0.27;
  bubut(p, 'baja', '#2b3033', ex, mu, ez, [[0, 0], [0.075, 0], [0.078, 0.01], [0.058, 0.13], [0.05, 0.14], [0.012, 0.15], [0.012, 0.165], [0, 0.168]], 18);
  pipa(p, 'baja', '#2b3033', [ex + 0.065, mu + 0.03, ez], [ex + 0.125, mu + 0.09, ez], 0.006, 7);
  pipa(p, 'baja', '#2b3033', [ex + 0.125, mu + 0.09, ez], [ex + 0.165, mu + 0.15, ez], 0.005, 7);
  p.tambah('polos', new TorusGeometry(0.05, 0.007, 6, 12, Math.PI), '#1d2022', letak(ex - 0.055, mu + 0.085, ez).multiply(new Matrix4().makeRotationZ(Math.PI / 2)));
  taruh(p, 'pot2', dapur.x + 3.7, mu, u + 0.25, 1, 0.42);
}
