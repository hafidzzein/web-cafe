import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Group, Matrix4, PlaneGeometry, type Mesh, Quaternion, SphereGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Denah, Kotak, Lantai, Meja, Sisi } from '../data/tipe';
import { jalurColokan, kotakSofa, posisiColokan, posisiKursi } from '../lib/meja';
import { kendaliDinding, pabrikBahan, type KendaliDinding, type Panggang, type Tekstur } from './bahan';
import { areaTeras, celahPintu, dindingBilik, lubangi, PLAFON, sidikDenah, sisaRentang, TEBAL, TEBAL_LANTAI, TINGGI, TINGGI_PINTU } from './bangunan';
import type { Benda } from './model';
import { pahatOrang, tempatOrang } from './orang';
import { Atlas, letak, Pahat, type Bahan, type Catatan, type Suasana } from './pahat';

const W = {
  dinding: '#e2e1da', dindingLuar: '#dcdcd4', lis: '#c9c7bd', kayu: '#c99f6a', kayuTua: '#80603f', rangka: '#2f3a3f',
  logam: '#a4adaf', gelap: '#23292c', keramik: '#ebe8df', tanah: '#4d4232',
  bilik: '#a093b6', colokan: '#e6a817', plafon: '#e4e3dd', daun: ['#4f7a45', '#6a9458', '#83a868', '#3d6638'],
};
const LANTAI: Record<string, string> = {
  kerja: '#d3a873', hening: '#a9bccb', bilik: '#b3a7c6', meeting: '#b3a7c6', baca: '#c98f74', teras: '#cbbfa8', taman: '#8aa884', servis: '#e4e4dc',
};
const BAHAN_LANTAI: Record<string, Bahan> = { hening: 'kain', bilik: 'kain', meeting: 'kain', servis: 'batu', teras: 'paving' };
const SATU = new Vector3(1, 1, 1);

// Benda pindaian; kosong berarti dipakai bentuk buatan sendiri.
let pindaian: Benda = {};
function taruh(p: Pahat, nama: string, x: number, y: number, z: number, putar = 0, skala = 1): boolean {
  const bagian = pindaian[nama];
  if (!bagian) return false;
  const m = letak(x, y, z, putar, new Vector3(skala, skala, skala));
  for (const b of bagian) p.pindaian(b.kunci, b.bentuk, m);
  return true;
}

// ---------- Perabot. Semua menghadap +z, titik asal di lantai. ----------

/** Kursi empuk putih dengan rangka besi hitam: kaki dan lengannya satu bingkai di tiap sisi. */
function kursiRangka(): Pahat {
  const p = new Pahat(), t = 0.028, kain = '#e3e5e0';
  for (const s of [-1, 1]) {
    const x = s * 0.27 - t / 2;
    p.kotak('logam', W.gelap, x, 0, -0.26, t, t, 0.5).kotak('logam', W.gelap, x, 0.62, -0.26, t, t, 0.5);
    for (const z of [-0.26, 0.24 - t]) p.kotak('logam', W.gelap, x, t, z, t, 0.62 - t, t);
  }
  for (const [y, z] of [[0.3, 0.17], [0.3, -0.22], [0.62, -0.26]]) p.kotak('logam', W.gelap, -0.27, y, z, 0.54, t, t);
  p.kotak('kulit', kain, -0.25, 0.33, -0.22, 0.5, 0.13, 0.46, 0.045);
  p.tambah('kulit', new RoundedBoxGeometry(0.5, 0.48, 0.12, 1, 0.045), kain, new Matrix4().makeRotationX(-0.13).setPosition(0, 0.68, -0.19));
  return p;
}

/** Kaki meja panjang: bingkai besi hitam di kedua ujung, diisi jeruji tegak. */
function kakiJeruji(p: Pahat, m: Meja): void {
  const g = 0.06, datar = m.w > m.h, panjang = Math.max(m.w, m.h), lebar = Math.min(m.w, m.h);
  // a: sepanjang meja, b: melintang.
  const taruh = (a: number, y: number, b: number, pa: number, t: number, pb: number, warna = W.rangka) =>
    datar ? p.kotak('logam', warna, m.x + a, y, m.y + b, pa, t, pb) : p.kotak('logam', warna, m.x + b, y, m.y + a, pb, t, pa);
  for (const a of [0.02, panjang - 0.02 - g]) {
    for (const b of [0.02, lebar - 0.02 - g]) taruh(a, 0, b, g, 0.64, g);
    taruh(a, 0.03, 0.02 + g, g, g, lebar - 0.04 - 2 * g);
    const n = Math.round((lebar - 0.16) / 0.055);
    for (let i = 1; i < n; i++) taruh(a + g / 2 - 0.006, 0.09, 0.08 + (lebar - 0.16) * i / n - 0.006, 0.012, 0.55, 0.012, W.logam);
    taruh(a, 0.64, 0.02 + g, g, 0.06, lebar - 0.04 - 2 * g);
  }
  for (const b of [0.02, lebar - 0.02 - g]) {
    taruh(0.02, 0.64, b, panjang - 0.04, 0.06, g);
    if (panjang > 3.5) taruh(panjang / 2 - g / 2, 0, b, g, 0.64, g);
  }
}

function kursiSantai(warna: string): Pahat {
  const p = new Pahat();
  for (const [x, z] of [[-0.24, -0.22], [0.24, -0.22], [-0.24, 0.22], [0.24, 0.22]]) p.tabung('kayu', W.kayuTua, x, 0, z, 0.018, 0.013, 0.2, 7);
  p.kotak('kain', warna, -0.3, 0.2, -0.28, 0.6, 0.18, 0.56, 0.06);
  p.tambah('kain', new RoundedBoxGeometry(0.6, 0.5, 0.13, 1, 0.06), warna, new Matrix4().makeRotationX(-0.16).setPosition(0, 0.56, -0.26));
  for (const s of [-1, 1]) p.kotak('kain', warna, s * 0.29 - 0.05, 0.26, -0.26, 0.1, 0.26, 0.5, 0.045);
  return p;
}

/** Sofa setinggi kursi makan: dudukan 46 cm dan sandaran tegak, supaya nyaman untuk laptop. */
function sofaPanjang(panjang: number, orang: number, warna: string): Pahat {
  const p = new Pahat(), a = -panjang / 2, bagi = panjang / orang;
  p.kotak('kayu', W.kayuTua, a + 0.03, 0.07, -0.27, panjang - 0.06, 0.19, 0.5);
  for (const x of [a + 0.08, -0.03, -a - 0.14]) for (const z of [-0.24, 0.15]) p.kotak('logam', W.gelap, x, 0, z, 0.06, 0.07, 0.06);
  for (let i = 0; i < orang; i++) {
    p.kotak('kain', warna, a + i * bagi + 0.004, 0.26, -0.18, bagi - 0.008, 0.2, 0.48, 0.045);
    p.tambah('kain', new RoundedBoxGeometry(bagi - 0.008, 0.52, 0.12, 1, 0.045), warna, new Matrix4().makeRotationX(-0.09).setPosition(a + (i + 0.5) * bagi, 0.7, -0.22));
  }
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
  const p = new Pahat().tabung('polos', W.keramik, 0, 0, 0, 0.125, 0.08, 0.018, 20);
  if (!taruh(p, 'croissant', 0, 0.016, 0, 0.6)) p.tabung('polos', '#c99a55', 0, 0.018, 0, 0.06, 0.07, 0.035, 9);
  return p;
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
  const kursi = m.zona === 'baca' ? kursiSantai('#b4694c') : m.zona === 'teras' ? kursiTeras() : kursiRangka();
  const sofa = kotakSofa(m);
  if (sofa) p.tempel(sofaPanjang(Math.max(sofa.w, sofa.h), m.kursi[m.sofa!]!, m.zona === 'hening' ? '#5b7f86' : '#b4694c'), letak(sofa.x + sofa.w / 2, 0, sofa.y + sofa.h / 2, HADAP[m.sofa!]));
  for (const k of posisiKursi(m)) if (k.sisi !== m.sofa) {
    const r = HADAP[k.sisi];
    // Kursi santai pindaian lebih dalam, jadi mundur sedikit dari meja.
    if (m.zona !== 'baca' || !taruh(p, 'kursi', k.x - Math.sin(r) * 0.08, 0, k.y - Math.cos(r) * 0.08, r, 0.68)) p.tempel(kursi, letak(k.x, 0, k.y, HADAP[k.sisi]));
  }
  if (m.zona === 'bilik') {
    p.kotak('kayu', W.kayu, m.x + 0.08, 0.71, m.y + 0.08, m.w - 0.16, 0.04, 0.52, 0.012);
    p.kotak('nyala', '#ffe9bd', m.x + 0.4, 1.75, m.y + 0.06, m.w - 0.8, 0.04, 0.03);
    p.tempel(laptop(), letak(m.x + m.w / 2, 0.75, m.y + 0.4, Math.PI));
  } else if (m.zona === 'baca') {
    p.tabung('kayu', W.kayu, m.x + m.w / 2, 0.42, m.y + m.h / 2, m.w / 2, m.w / 2, 0.035, 28);
    p.tabung('logam', W.gelap, m.x + m.w / 2, 0, m.y + m.h / 2, 0.025, 0.16, 0.42, 14);
    taruh(p, 'sukulen', m.x + m.w / 2 + 0.05, 0.455, m.y + m.h / 2 - 0.15, 0.4, 0.8);
    p.tempel(buku('#5d7c8a'), letak(m.x + 0.2, 0.455, m.y + 0.28, 0.5)).tempel(cangkir(), letak(m.x + 0.44, 0.455, m.y + 0.36));
  } else {
    const bersama = Math.max(m.w, m.h) > 2.6;
    p.kotak('kayu', W.kayu, m.x, bersama ? 0.7 : 0.71, m.y, m.w, bersama ? 0.05 : 0.04, m.h, bersama ? 0.006 : 0.014);
    if (bersama) kakiJeruji(p, m);
    else {
      const g = 0.045;
      for (const x of [m.x + 0.05, m.x + m.w - 0.05 - g]) for (const y of [m.y + 0.05, m.y + m.h - 0.05 - g]) p.kotak('logam', W.rangka, x, 0, y, g, 0.71, g);
      p.kotak('logam', W.rangka, m.x + 0.06, 0.65, m.y + 0.06, m.w - 0.12, 0.05, 0.03);
      p.kotak('logam', W.rangka, m.x + 0.06, 0.65, m.y + m.h - 0.09, m.w - 0.12, 0.05, 0.03);
    }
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
  const jalur = jalurColokan(m), atas = jalur ? 0.782 : m.zona === 'baca' ? 0.457 : 0.752;
  if (jalur) {
    p.kotak('logam', W.rangka, jalur.x, 0.75, jalur.y, jalur.w, 0.03, jalur.h, 0.008);
    // Satu titik untuk tiap orang di kedua sisi: dua colokan berdampingan.
    const datar = jalur.w > jalur.h;
    for (const c of posisiColokan(m)) for (const s of [-0.17, -0.06, 0.06, 0.17]) {
      const x = c.x + (datar ? s : 0), y = c.y + (datar ? 0 : s);
      p.tabung('polos', W.colokan, x, atas - 0.004, y, 0.043, 0.043, 0.008, 18).tabung('polos', W.gelap, x, atas, y, 0.029, 0.029, 0.006, 12);
    }
  } else for (const c of posisiColokan(m)) {
    p.tabung('polos', W.colokan, c.x, atas - 0.004, c.y, 0.05, 0.05, 0.008, 18);
    p.tabung('polos', W.gelap, c.x, atas, c.y, 0.034, 0.034, 0.007, 14);
  }
}

// ---------- Dinding: kotak yang tingginya bisa dipotong. ----------

type KelompokDinding = 'belakang' | 'depan' | 'dalam';
interface Bata extends Kotak { y0: number; y1: number; warna: string; kelompok: KelompokDinding; kaca?: boolean; bahan?: Bahan; urut: number }

const RENDAH: Record<KelompokDinding, number> = { belakang: PLAFON, depan: 0.3, dalam: 1.15 };

export class Dinding {
  private bata: Bata[] = [];
  get daftar(): readonly Bata[] { return this.bata; }
  readonly kendali: KendaliDinding = kendaliDinding();

  tambah(b: Omit<Bata, 'urut'>): void { this.bata.push({ ...b, urut: this.bata.length }); }

  /** Dinding lurus dengan bukaan. Bukaan bisa berupa jendela, pintu, atau kosong. */
  lurus(datar: boolean, tetap: number, a: number, b: number, tebal: number, kelompok: KelompokDinding, bukaan: { a: number; b: number; bawah: number; atas: number; kaca: boolean }[], warna = W.dinding): void {
    const taruh = (p: number, q: number, y0: number, y1: number, kaca = false, t = tebal, w = warna) => this.tambah({
      ...(datar ? { x: p, y: tetap - t / 2, w: q - p, h: t } : { x: tetap - t / 2, y: p, w: t, h: q - p }), y0, y1, warna: w, kelompok, kaca,
    });
    for (const [p, q] of sisaRentang(a, b, bukaan.map(o => [o.a, o.b]))) {
      taruh(p, q, 0, PLAFON);
      if (tebal === TEBAL) taruh(p + 0.004, q - 0.004, 0, 0.09, false, tebal + 0.024, W.lis);
    }
    for (const o of bukaan) {
      if (o.bawah > 0) taruh(o.a, o.b, 0, o.bawah);
      if (o.atas < PLAFON) taruh(o.a, o.b, o.atas, PLAFON);
      if (!o.kaca) continue;
      taruh(o.a, o.b, o.bawah, o.atas, true, 0.02);
      const n = Math.max(1, Math.round((o.b - o.a) / 1.4));
      for (let i = 0; i <= n; i++) { const s = o.a + (o.b - o.a - 0.05) * i / n; taruh(s, s + 0.05, o.bawah, o.atas, false, 0.07, W.rangka); }
      taruh(o.a + 0.004, o.b - 0.004, o.bawah, o.bawah + 0.05, false, 0.09, W.rangka);
      taruh(o.a + 0.004, o.b - 0.004, o.atas - 0.05, o.atas, false, 0.076, W.rangka);
    }
  }

  /** Tinggi dan panjang dinding diatur di kartu grafis lewat tiga atribut ini. */
  bangun(atlas: Atlas): Pahat {
    const p = new Pahat(atlas);
    for (const b of this.bata) {
      const g = new BoxGeometry(b.w, b.y1 - b.y0, b.h), bahan: Bahan = b.kaca ? 'kaca' : b.bahan ?? 'plester';
      p.tambah(bahan, g, b.warna, letak(b.x + b.w / 2, (b.y0 + b.y1) / 2, b.y + b.h / 2), !b.kaca, h => {
        const n = h.attributes.position.count, awal = new Float32Array(n * 3), mendatar = b.w > b.h;
        for (let i = 0; i < n; i++) awal.set([mendatar ? b.x : h.attributes.position.getX(i), b.y0, mendatar ? h.attributes.position.getZ(i) : b.y], i * 3);
        h.setAttribute('aAwal', new BufferAttribute(awal, 3));
        h.setAttribute('aUrut', new BufferAttribute(new Float32Array(n).fill(b.urut / this.bata.length * 0.6), 1));
        h.setAttribute('aMaks', new BufferAttribute(new Float32Array(n).fill(RENDAH[b.kelompok]), 1));
      });
    }
    return p;
  }

  /** gambar: 0-1 dinding tergambar memanjang. bangkit: 0-1 tinggi. potong: 0-1 dipotong untuk pandangan atas. */
  atur(gambar: number, bangkit: number, potong: number): void {
    this.kendali.uGambar.value = gambar;
    this.kendali.uBangkit.value = bangkit;
    this.kendali.uPotong.value = potong;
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
    else {
      // Di sudut sedikit lebih pendek dari sisi luar, dan di pintu tepat di kusen: dua permukaan yang berimpit menjadi hitam di hitungan cahaya.
      const diPintu = (v: number) => celah.some(c => c.y1 === c.y2 && c.y1 === tetap && (c.x1 === v || c.x2 === v));
      const lebih = (v: number) => (datar && !diPintu(v) ? TEBAL / 2 - 0.003 : 0);
      p.lurus(datar, tetap, a - lebih(a), b + lebih(b), TEBAL, 'dalam', []);
    }
  }
  for (const g of celah) {
    const datar = g.y1 === g.y2, k = datar ? { x: g.x1, y: g.y1 - TEBAL / 2, w: g.x2 - g.x1, h: TEBAL } : { x: g.x1 - TEBAL / 2, y: g.y1, w: TEBAL, h: g.y2 - g.y1 };
    p.tambah({ ...k, y0: TINGGI_PINTU, y1: PLAFON, warna: W.dinding, kelompok: 'dalam' });
  }
  const sudah = new Set<string>();
  for (const g of dindingBilik(d, l.nomor)) {
    const datar = g.y1 === g.y2, kunci = [g.x1, g.y1, g.x2, g.y2].map(v => v.toFixed(3)).join();
    // Dua bilik bersebelahan berbagi satu dinding.
    if (sudah.has(kunci)) continue;
    sudah.add(kunci);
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
    garis(0.054, panjang - 0.054, 2.31, 2.35, false, 0.056);
  }
  return p;
}

// ---------- Tumbuhan ----------

export interface Pot { lantai: 1 | 2; x: number; y: number; besar: number }
export const POT: Pot[] = [
  { lantai: 1, x: 9.75, y: 12.55, besar: 1 }, { lantai: 1, x: 6.7, y: 12.55, besar: 0.85 }, { lantai: 1, x: 5.95, y: 4.15, besar: 0.7 },
  { lantai: 1, x: 17.6, y: 6.75, besar: 0.6 }, { lantai: 1, x: 0.4, y: 5.9, besar: 0.8 },
  { lantai: 2, x: 1.7, y: 6.05, besar: 0.7 }, { lantai: 2, x: 12.75, y: 12.55, besar: 0.9 }, { lantai: 2, x: 11.75, y: 2.4, besar: 0.6 },
  { lantai: 2, x: 0.45, y: 9.1, besar: 0.9 }, { lantai: 2, x: 0.45, y: 12.5, besar: 1 }, { lantai: 2, x: 4.5, y: 12.5, besar: 0.8 },
];
const POHON: [number, number, number][] = [[0.8, 0.85, 1], [2.75, 0.8, 0.9], [0.8, 2.95, 0.92], [2.75, 2.95, 1.05]];

function acak(benih: number): () => number {
  return () => { benih = (benih * 16807) % 2147483647; return benih / 2147483647; };
}

/** Kartu ranting: dua bidang yang terlipat di tengah, bergambar beberapa helai daun. Pangkalnya di titik asal. */
function daunGeometri(): BufferGeometry {
  const g = new BufferGeometry();
  const t = [[-0.5, 0, 0.12], [0, 0, 0], [0.5, 0, 0.12], [-0.5, 1, 0.2], [0, 1, 0.08], [0.5, 1, 0.2]];
  const u = [0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4];
  g.setAttribute('position', new BufferAttribute(new Float32Array(u.flatMap(i => t[i])), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(u.flatMap(() => [0, 0.25, 0.97])), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(u.flatMap(i => [t[i][0] + 0.5, t[i][1]])), 2));
  return g;
}

/** Titik yang keluar batas dikembalikan ke dalam, tersebar supaya tidak membentuk bidang rata. */
const jepit = (v: number, a: number, w: number, acak: number) => (v < a ? a + acak * 0.35 : v > a + w ? a + w - acak * 0.35 : v);

/** Rumpun daun: ranting di permukaan beberapa bola, menghadap ke luar. jumlah dan ukuran dihitung per helai daun. */
function rumpun(p: Pahat, bola: [number, number, number, number][], jumlah: number, ukuran: number, benih: number, batas?: Kotak): void {
  jumlah = Math.round(jumlah / 3.2);
  ukuran *= 2.9;
  const r = acak(benih), q = new Quaternion(), v = new Vector3(), depan = new Vector3(0, 0, 1), satu = daunGeometri(), n = satu.attributes.position.count;
  const pos = new Float32Array(jumlah * n * 3), nor = new Float32Array(jumlah * n * 3), war = new Float32Array(jumlah * n * 3), uv = new Float32Array(jumlah * n * 2), t = new Vector3(), m = new Matrix4();
  for (let i = 0; i < jumlah; i++) {
    const [x, y, z, j] = bola[i % bola.length];
    v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize();
    q.setFromUnitVectors(depan, new Vector3(v.x + r() - 0.5, v.y * 0.6 + 0.35, v.z + r() - 0.5).normalize());
    q.multiply(new Quaternion().setFromAxisAngle(depan, r() * Math.PI * 2));
    const jauh = j * (0.4 + 0.6 * Math.sqrt(r())), s = ukuran * (0.7 + r() * 0.6);
    const di = new Vector3(x + v.x * jauh, y + v.y * jauh * 0.85, z + v.z * jauh);
    if (batas) { di.x = jepit(di.x, batas.x, batas.w, r()); di.z = jepit(di.z, batas.y, batas.h, r()); }
    m.compose(di, q, new Vector3(s, s, s));
    const c = new Color(W.daun[Math.floor(r() * 4)]).multiplyScalar(0.75 + 0.4 * r());
    for (let k = 0; k < n; k++) {
      const o = (i * n + k) * 3;
      t.fromBufferAttribute(satu.attributes.position, k).applyMatrix4(m);
      // Ujung ranting tidak boleh menembus kaca taman.
      if (batas) { t.x = Math.min(Math.max(t.x, batas.x - 0.13), batas.x + batas.w + 0.13); t.z = Math.min(Math.max(t.z, batas.y - 0.13), batas.y + batas.h + 0.13); }
      t.toArray(pos, o);
      uv.set([satu.attributes.uv.getX(k), satu.attributes.uv.getY(k)], (i * n + k) * 2);
      t.fromBufferAttribute(satu.attributes.normal, k).applyQuaternion(q).normalize().toArray(nor, o);
      war.set([c.r, c.g, c.b], o);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(nor, 3));
  g.setAttribute('color', new BufferAttribute(war, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  p.tambah('daun', g, '#fff');
}

function pohon(besar: number, benih: number, daun = 1500, batas?: Kotak): Pahat {
  const p = new Pahat(), r = acak(benih), t = 3.1 * besar;
  p.tabung('pepaga', '#8f7c66', 0, 0, 0, 0.045, 0.075, t, 12);
  const bola: [number, number, number, number][] = [[0, t + 0.75 * besar, 0, 0.62 * besar]];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + r() * 0.5, j = (0.5 + r() * 0.25) * besar, y = t + (r() * 0.9 - 0.15) * besar;
    const ujung = new Vector3(Math.cos(a) * j, y, Math.sin(a) * j), pangkal = new Vector3(0, t * (0.7 + 0.04 * i), 0);
    const arah = ujung.clone().sub(pangkal), panjang = arah.length();
    p.tambah('pepaga', new CylinderGeometry(0.012, 0.03, panjang, 7), '#8f7c66',
      new Matrix4().compose(pangkal.clone().add(ujung).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), arah.normalize()), SATU));
    bola.push([ujung.x, ujung.y, ujung.z, (0.42 + r() * 0.16) * besar]);
  }
  rumpun(p, bola, daun, daun > 1000 ? 0.115 : 0.2, benih + 9, batas);
  return p;
}

function tanamanPot(p: Pahat, pot: Pot): void {
  const s = pot.besar, dasar = 0;
  // Dua jenis tanaman bergantian menurut letaknya.
  const tinggi = Math.round(pot.x + pot.y) % 2 === 0, nama = tinggi ? 'pot1' : 'pot2', skala = s * (tinggi ? 0.92 : 1.15);
  if (taruh(p, nama, pot.x, dasar, pot.y, pot.x * 2.3 + pot.y, skala)) {
    p.tabung('polos', W.tanah, pot.x, dasar + (tinggi ? 0.46 : 0.28) * skala, pot.y, 0.19 * skala, 0.19 * skala, 0.02, 14);
    return;
  }
  p.tabung('polos', '#b9b3a6', pot.x, dasar, pot.y, 0.2 * s, 0.15 * s, 0.36 * s, 18).tabung('polos', W.tanah, pot.x, dasar + 0.35 * s, pot.y, 0.18 * s, 0.18 * s, 0.02, 14);
  for (let i = 0; i < 4; i++) p.tabung('polos', '#6f7f56', pot.x + Math.cos(i * 1.7) * 0.05 * s, dasar + 0.35 * s, pot.y + Math.sin(i * 1.7) * 0.05 * s, 0.008, 0.012, 0.6 * s, 5);
  rumpun(p, [[pot.x, dasar + 0.95 * s, pot.y, 0.27 * s], [pot.x + 0.1 * s, dasar + 0.75 * s, pot.y + 0.08 * s, 0.22 * s], [pot.x - 0.1 * s, dasar + 1.2 * s, pot.y - 0.05 * s, 0.22 * s]],
    170, 0.17 * s, Math.round(pot.x * 97 + pot.y * 13));
}

// ---------- Susunan ----------

function isiLantai(d: Denah, l: Lantai, atlas: Atlas): Pahat {
  const p = new Pahat(atlas), dua = l.nomor === 2;
  const lubang = dua ? [d.taman, d.tangga] : [d.taman];
  l.area.forEach((a, i) => {
    // Area yang ditulis belakangan menutup area sebelumnya, sama seperti di denah 2D.
    for (const k of lubangi(a, [...l.area.slice(i + 1), ...lubang])) p.kotak(BAHAN_LANTAI[a.jenis] ?? 'lantai', LANTAI[a.jenis], k.x, -0.02, k.y, k.w, 0.02, k.h);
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
  // Croissant di kedua rak, kue wortel di rak bawah.
  for (let i = 0; i < 4; i++) for (const d of [0.12, 0.31]) taruh(p, 'croissant', x + d, t + 0.192, ey + 0.14 + i * 0.22, 1.4 + i * 0.25 + d);
  for (const [d, z] of [[0.12, 0.14], [0.3, 0.2], [0.13, 0.34]]) taruh(p, 'croissant', x + d, t, ey + z, 1.2 + z * 3);
  taruh(p, 'kue', x + 0.21, t, ey + 0.68, 0.7);
  // Talenan kecil di antara etalase dan penggiling kopi, tanaman di ujung bar.
  p.kotak('kayu', W.kayu, x + 0.08, t, bar.y + 1.665, 0.3, 0.022, 0.22, 0.008);
  for (const [z, a] of [[1.72, 0.1], [1.83, -0.12]]) taruh(p, 'croissant', x + 0.23, t + 0.022, bar.y + z, a);
  taruh(p, 'sukulen', x + 0.2, t, bar.y + bar.h - 0.3, 1);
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
    // Beberapa petak diisi benda pindaian, sisanya buku sederhana.
    const petak = i * 7 + j * 3;
    if (petak % 9 === 2 && taruh(p, 'buku', x + 0.3, j * 0.39 + 0.035, k.y + 0.17)) continue;
    if (petak % 17 === 5 && taruh(p, j % 2 ? 'vas' : 'sukulen', x + 0.3, j * 0.39 + 0.035, k.y + 0.17, petak, j % 2 ? 0.72 : 1.1)) continue;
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

/** Balok kayu melintang di plafon, terputus di atas taman, tangga, dan teras. */
function balok(p: Pahat, w: number, h: number, dasar: number, lubang: Kotak[]): void {
  for (let y = 0.95; y < h - 0.3; y += 1.6) for (const k of lubangi({ x: 0, y: y - 0.06, w, h: 0.12 }, lubang)) if (k.h > 0.11) p.kotak('kayu', W.kayuTua, k.x, dasar + PLAFON - 0.17, k.y, k.w, 0.17, k.h);
}

/** Tirai tipis di kedua ujung jendela selatan. */
function tirai(p: Pahat, l: Lantai): void {
  for (const g of l.jendela.filter(g => g.y1 === l.h && g.y2 === l.h)) for (const [x, arah] of [[g.x1 - 0.12, 1], [g.x2 + 0.12, -1]]) {
    for (let i = 0; i < 9; i++) p.tabung('kain', '#dcd6c6', x + arah * i * 0.055, 0.03, l.h - 0.09 - (i % 2) * 0.035, 0.036, 0.04, 2.62, 8);
    p.kotak('logam', W.rangka, Math.min(x, x + arah * 0.55), 2.65, l.h - 0.13, 0.55, 0.025, 0.025);
  }
}

/** Bilah kayu dan kanopi di sekitar pintu masuk, dilihat dari jalan. */
function fasad(p: Pahat, l: Lantai): void {
  const m = l.pintuMasuk;
  if (!m) return;
  const z = l.h + 0.2;
  for (const [a, b] of [[4.5, m.x - 0.12], [m.x + m.w + 0.12, 10.1]]) {
    p.kotak('polos', '#4a3a2c', a, 0.02, z + 0.001, b - a, 2.96, 0.018);
    for (let x = a + 0.02; x < b - 0.05; x += 0.1) p.kotak('kayu', W.kayu, x, 0.02, z + 0.019, 0.055, 2.96, 0.045);
  }
  p.kotak('logam', W.rangka, m.x - 0.7, 2.58, z, m.w + 1.4, 0.14, 1.35).kotak('kayu', W.kayu, m.x - 0.66, 2.565, z + 0.02, m.w + 1.32, 0.014, 1.29);
  for (const x of [m.x - 0.4, m.x + m.w + 0.28]) p.kotak('logam', W.gelap, x, 1.75, z + 0.06, 0.12, 0.3, 0.1).kotak('nyala', '#fff0d0', x + 0.02, 1.72, z + 0.075, 0.08, 0.03, 0.07);
}

/** Panel peredam suara di dinding utara area hening. */
function panelAkustik(p: Pahat, d: Denah, n: 1 | 2): void {
  const warna = ['#8fa5b3', '#a9b9c2', '#7d95a5'];
  d.meja.filter(m => m.lantai === n && m.zona === 'hening' && m.y < 1).forEach((m, i) => {
    const n = Math.max(1, Math.round(m.w / 1.4)), w = (m.w + 0.1) / n;
    for (let k = 0; k < n; k++) p.kotak('kain', warna[(i + k) % 3], m.x - 0.05 + k * w + 0.01, 1.05, 0.002, w - 0.02, 1.15, 0.045, 0.015);
  });
}

function gambarDinding(p: Pahat, x: number, y: number, z: number, w: number, h: number, warna: [string, string, string], arah: 1 | -1): void {
  const m = letak(x, y, z, arah * Math.PI / 2), q = new Pahat();
  q.kotak('kayu', W.kayuTua, -w / 2, -h / 2, 0, w, h, 0.03).kotak('polos', '#efece2', -w / 2 + 0.03, -h / 2 + 0.03, 0.03, w - 0.06, h - 0.06, 0.004);
  q.tambah('polos', new CylinderGeometry(w * 0.24, w * 0.24, 0.004, 28).rotateX(Math.PI / 2), warna[0], letak(-w * 0.08, h * 0.12, 0.036));
  q.kotak('polos', warna[1], -w * 0.3, -h * 0.3, 0.034, w * 0.6, h * 0.2, 0.004).kotak('polos', warna[2], w * 0.02, -h * 0.3, 0.038, w * 0.16, h * 0.46, 0.004);
  p.tempel(q, m);
}

/** Halaman depan: jalan setapak, semak, dan pohon yang terlihat dari jendela. */
function halaman(d: Denah): Pahat {
  const p = new Pahat(), l = d.lantai[0], r = acak(91), z = l.h;
  for (const [x, y, s] of [[-2.6, z + 5.2, 1.25], [2, z + 6.4, 1.1], [14.8, z + 6.1, 1.2], [19.6, z + 5, 1.05]]) p.tempel(pohon(s, Math.round(x * 10 + 70), 800), letak(x, -0.32, y));
  const semak: [number, number, number, number][] = [];
  for (let x = 0.3; x < l.w - 0.2; x += 0.34) if (Math.abs(x - 8.3) > 1.7) semak.push([x, 0.02 + r() * 0.1, z + 0.75 + r() * 0.2, 0.3 + r() * 0.1]);
  rumpun(p, semak, semak.length * 46, 0.13, 23);
  for (const [i, x] of [1.1, 3.4, 5.7, 11.2, 13.9, 16.6].entries()) taruh(p, i % 2 ? 'semak' : 'pakis1', x, -0.04, z + 0.8, i * 1.7, i % 2 ? 0.55 : 0.75);
  for (const [a, b] of [[0, 6.7], [9.9, l.w]]) p.kotak('paving', '#b9b5a9', a, -0.32, z + 0.4, b - a, 0.3, 0.85);
  return p;
}

export interface Ruang {
  akar: Group; catatan: Catatan[];
  perabot1: Group; lantai2: Group;
  /** Tirai dan fasad: hanya ada saat dindingnya utuh. */
  tinggi1: Group; tinggi2: Group;
  atap: Group; luar: Group; taman: Group[];
  dinding1: Dinding; dinding2: Dinding;
  orang: Record<1 | 2, Group>;
}

const berCahaya = (c: Catatan) => !c.peta && c.bahan !== 'kaca' && c.bahan !== 'nyala';

/** Jumlah titik tiap benda kecil. Harus sama dengan cahaya.json, kalau tidak cahayanya milik denah lama. */
export const sidikCahaya = (catatan: Catatan[]): number[] => catatan.filter(berCahaya).map(c => c.mesh.geometry.attributes.position.count);

function pasangCahaya(d: Denah, catatan: Catatan[], p: Panggang): void {
  if (sidikDenah(d) !== p.sidik || sidikCahaya(catatan).join() !== p.jumlah.join()) throw new Error('Cahaya dihitung untuk denah lain. Jalankan npm run cahaya.');
  let geser = 0;
  for (const c of catatan.filter(berCahaya)) {
    const n = c.mesh.geometry.attributes.position.count;
    c.mesh.geometry.setAttribute('aCahaya', new BufferAttribute(p.titik.subarray(geser * 4, (geser + n) * 4), 4, true));
    geser += n;
  }
}

/**
 * Orang tidak ikut hitungan cahaya Blender. Terangnya diambil dari permukaan kursi dan benda kecil
 * di sekitar tempat duduknya, jadi tetap cocok di siang, atap terbuka, maupun lantai 2.
 */
function terangiOrang(d: Denah, lantai: 1 | 2, orang: Group, catatan: Catatan[]): void {
  const daftar = tempatOrang(d).filter(o => o.lantai === lantai), JARAK = [0.55, 1.6];
  const jumlah = daftar.map(() => JARAK.map(() => [0, 0, 0, 0, 0]));
  for (const c of catatan) {
    const g = c.mesh.geometry, cahaya = g.attributes.aCahaya, p = g.attributes.position, n = g.attributes.normal;
    if (c.suasana !== String(lantai) || c.atap || c.bahan === 'daun' || !cahaya) continue;
    for (let i = 0; i < p.count; i++) {
      if (n.getY(i) < 0.4 || p.getY(i) < 0.3 || p.getY(i) > 1.4) continue;
      for (let k = 0; k < daftar.length; k++) {
        const jauh = Math.hypot(p.getX(i) - daftar[k].x, p.getZ(i) - daftar[k].y);
        for (let j = 0; j < 2; j++) if (jauh < JARAK[j]) {
          const s = jumlah[k][j];
          s[0] += cahaya.getX(i); s[1] += cahaya.getY(i); s[2] += cahaya.getZ(i); s[3] += cahaya.getW(i); s[4]++;
        }
      }
    }
  }
  const rata = jumlah.map(([dekat, jauh]) => { const s = dekat[4] > 20 ? dekat : jauh; return s[4] ? s.slice(0, 4).map(v => v / s[4]) : [0.5, 0.5, 0.5, 0.5]; });
  for (const m of orang.children as Mesh[]) {
    const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, isi = new Uint8Array(p.count * 4);
    for (let i = 0; i < p.count; i++) {
      let k = 0, dekat = Infinity;
      daftar.forEach((o, j) => { const q = Math.hypot(p.getX(i) - o.x, p.getZ(i) - o.y); if (q < dekat) { dekat = q; k = j; } });
      // Sisi atas lebih terang daripada sisi bawah. Nilainya disimpan sebagai akar, jadi pengalinya juga.
      const a = 0.88 + 0.2 * n.getY(i);
      isi.set([rata[k][0] * a, rata[k][1], rata[k][2] * a, rata[k][3]].map(v => Math.round(Math.min(1, v) * 255)), i * 4);
    }
    m.geometry.setAttribute('aCahaya', new BufferAttribute(isi, 4, true));
  }
}

export function bangunRuang(d: Denah, tekstur?: Tekstur, panggang?: Panggang, benda: Benda = {}): Ruang {
  pindaian = benda;
  const akar = new Group(), catatan: Catatan[] = [], atlas1 = new Atlas(), atlas2 = new Atlas();
  const [l1, l2] = [1, 2].map(n => d.lantai.find(l => l.nomor === n)!);
  const t = d.taman, T = 0.2;

  // Alas dan lantai 1
  const alas = new Pahat(atlas1).kotak('batu', '#b9b9b1', -T, -0.32, -T, l1.w + 2 * T, 0.3, l1.h + 2 * T);
  if (l1.pintuMasuk) alas.kotak('paving', '#c4c3ba', l1.pintuMasuk.x - 0.6, -0.32, l1.h + T, l1.pintuMasuk.w + 1.2, 0.29, 2.4);

  const p1 = isiLantai(d, l1, atlas1);
  const dapur = l1.area.filter(a => a.jenis === 'servis').at(-1)!;
  if (l1.bar) {
    dapurDanBar(p1, l1.bar, dapur);
    p1.kotak('ubin', '#5d8c84', dapur.x + 0.001, 0.93, dapur.y + 0.75, 0.012, 1.5, dapur.h - 0.95);
    p1.kotak('ubin', '#5d8c84', dapur.x + 1.7, 0.93, dapur.y + 0.061, 2.2, 1.5, 0.012);
  }
  tangga(p1, d.tangga);
  panelAkustik(p1, d, 1);
  gambarDinding(p1, 17.995, 1.75, 5.9, 0.7, 0.95, ['#c9774f', '#7d95a5', '#d9b45e'], -1);
  gambarDinding(p1, 0.005, 1.7, 5.55, 0.8, 1.05, ['#d9b45e', '#6f8c72', '#41606f'], 1);
  const meeting = l1.area.find(a => a.jenis === 'meeting');
  if (meeting) p1.kotak('polos', W.gelap, meeting.x + 0.9, 1.15, meeting.y + 0.01, 1.6, 0.9, 0.05, 0.015);
  if (l1.pintuMasuk) {
    const m = l1.pintuMasuk, daun = new Pahat().kotak('kaca', W.logam, 0.05, 0.05, -0.01, m.w - 0.1, 2.25, 0.02);
    for (const x of [0, m.w - 0.06]) daun.kotak('logam', W.rangka, x, 0, -0.025, 0.06, 2.36, 0.05);
    for (const y of [0, 2.3]) daun.kotak('logam', W.rangka, 0, y, -0.025, m.w, 0.06, 0.05);
    daun.kotak('kayu', W.kayuTua, m.w - 0.16, 0.8, -0.06, 0.035, 0.7, 0.12);
    p1.tempel(daun, letak(m.x + 0.02, 0, m.y + 0.1, Math.PI / 2 - 0.12));
    p1.kotak('kain', '#5c6468', m.x, 0, m.y - 1.25, m.w, 0.012, 1.1);
  }
  for (const pot of POT.filter(q => q.lantai === 1)) tanamanPot(p1, pot);
  for (const [x, z, w, h] of [[t.x, t.y, t.w, 0], [t.x, t.y + t.h, t.w, 0], [t.x, t.y, 0, t.h], [t.x + t.w, t.y, 0, t.h]]) {
    p1.kotak('kaca', W.logam, x - 0.01, 0, z - 0.01, w || 0.02, PLAFON, h || 0.02);
    const n = 3, panjang = w || h;
    for (let i = 0; i <= n; i++) p1.kotak('logam', W.rangka, x - 0.025 + (w ? w * i / n : 0), 0, z - 0.025 + (h ? h * i / n : 0), 0.05, PLAFON, 0.05);
    for (const y of [0, PLAFON - 0.06]) p1.kotak('logam', W.rangka, x - 0.03, y, z - 0.03, w ? panjang : 0.06, 0.06, h ? panjang : 0.06);
  }
  const dinding1 = susunDinding(d, l1), pd1 = dinding1.bangun(atlas1);

  // Taman: satu kelompok per pohon supaya bisa tumbuh dari pangkalnya
  const tanah = new Pahat(atlas1).kotak('polos', W.tanah, t.x, -0.02, t.y, t.w, 0.14, t.h);
  for (const [x, z, s] of [[1.7, 1.8, 0.2], [2.05, 1.6, 0.13], [1.5, 2.15, 0.11], [3.2, 1.9, 0.16], [0.4, 1.9, 0.14]]) tanah.tambah('polos', new SphereGeometry(s, 14, 9), '#a5a69c', new Matrix4().makeScale(1.2, 0.6, 1).setPosition(t.x + x, 0.14, t.y + z));
  const r = acak(31), semak: [number, number, number, number][] = [];
  for (let i = 0; i < 26; i++) semak.push([t.x + 0.3 + r() * (t.w - 0.6), 0.2 + r() * 0.16, t.y + 0.3 + r() * (t.h - 0.6), 0.2 + r() * 0.14]);
  const pSemak = new Pahat();
  rumpun(pSemak, semak, pindaian.pakis1 ? 1100 : 1900, 0.1, 5, { x: t.x + 0.2, y: t.y + 0.2, w: t.w - 0.4, h: t.h - 0.4 });
  for (const [i, [x, z, s]] of [[0.75, 0.7, 0.85], [1.85, 0.65, 0.7], [2.85, 1.1, 0.8], [0.7, 2.0, 0.75], [2.8, 2.55, 0.85], [1.15, 3.1, 0.75], [2.05, 3.15, 0.7]].entries()) taruh(pSemak, i % 2 ? 'pakis2' : 'pakis1', t.x + x, 0.1, t.y + z, i * 2.1, s);
  for (const [x, z] of [[1.55, 1.3], [2.3, 2.3]]) taruh(pSemak, 'semak', t.x + x, 0.1, t.y + z, x * 3, 0.6);

  // Lantai 2: pelat, isi, serta lampu dan balok lantai 1 yang menempel di pelat
  const p2 = isiLantai(d, l2, atlas2);
  for (const k of lubangi({ x: -T, y: -T, w: l2.w + 2 * T, h: l2.h + 2 * T }, [t, d.tangga])) p2.kotak('plester', W.plafon, k.x, -TEBAL_LANTAI, k.y, k.w, TEBAL_LANTAI - 0.02, k.h);
  balok(p2, l2.w, l2.h, -TINGGI, [t, d.tangga]);
  const gantung = (p: Pahat, m: Meja, geser: number) => {
    if (m.zona === 'bilik' || m.zona === 'teras') return;
    const mendatar = m.w > m.h, n = Math.max(1, Math.round(Math.max(m.w, m.h) / 1.3)), sub = new Pahat();
    for (let i = 0; i < n; i++) { const b = (i + 0.5) / n; lampuGantung(sub, m.x + m.w * (mendatar ? b : 0.5), m.y + m.h * (mendatar ? 0.5 : b), PLAFON); }
    p.tempel(sub, letak(0, geser, 0));
  };
  d.meja.filter(m => m.lantai === 1).forEach(m => gantung(p2, m, -TINGGI));
  panelAkustik(p2, d, 2);
  gambarDinding(p2, 0.005, 1.7, 7.4 - 1.1, 0.7, 0.95, ['#6f8c72', '#c9774f', '#41606f'], 1);
  if (l2.rak) rakBuku(p2, l2.rak);
  for (const m of d.meja.filter(m => m.zona === 'baca')) p2.tabung('kain', '#d9c3ac', m.x + m.w / 2, 0, m.y + m.h / 2, 0.98, 0.98, 0.014, 40);
  for (const [x1, z1, x2, z2] of [[t.x, t.y, t.x + t.w, t.y], [t.x, t.y + t.h, t.x + t.w, t.y + t.h], [t.x, t.y, t.x, t.y + t.h], [t.x + t.w, t.y, t.x + t.w, t.y + t.h]]) pagar(p2, x1, z1, x2, z2);
  const teras = areaTeras(l2);
  if (teras) { pagar(p2, teras.x - 0.08, teras.y, teras.x - 0.08, teras.y + teras.h + 0.08); pagar(p2, teras.x - 0.08, teras.y + teras.h + 0.08, teras.x + teras.w, teras.y + teras.h + 0.08); }
  for (const pot of POT.filter(q => q.lantai === 2)) tanamanPot(p2, pot);
  const dinding2 = susunDinding(d, l2), pd2 = dinding2.bangun(atlas2);

  // Atap dengan kaca di atas taman, terbuka di atas teras
  const pa = new Pahat(atlas2), lubangAtap = [t, ...(teras ? [{ x: teras.x - 1, y: teras.y, w: teras.w + 1, h: teras.h + 1 }] : [])];
  for (const k of lubangi({ x: -T, y: -T, w: l2.w + 2 * T, h: l2.h + 2 * T }, lubangAtap)) pa.kotak('plester', W.plafon, k.x, PLAFON, k.y, k.w, 0.2, k.h);
  balok(pa, l2.w, l2.h, 0, lubangAtap);
  pa.kotak('kaca', W.logam, t.x, PLAFON + 0.12, t.y, t.w, 0.02, t.h);
  for (let i = 0; i <= 3; i++) pa.kotak('logam', W.rangka, t.x + (t.w - 0.05) * i / 3, PLAFON + 0.08, t.y, 0.05, 0.1, t.h).kotak('logam', W.rangka, t.x, PLAFON + 0.08, t.y + (t.h - 0.05) * i / 3, t.w, 0.1, 0.05);
  d.meja.filter(m => m.lantai === 2).forEach(m => gantung(pa, m, 0));

  const bahan = pabrikBahan(tekstur, panggang, { 1: dinding1.kendali, 2: dinding2.kendali, luar: dinding1.kendali }, benda);
  const pt1 = new Pahat(atlas1), pt2 = new Pahat();
  tirai(pt1, l1);
  tirai(pt2, l2);
  fasad(pt1, l1);
  // Letak tiap sisi di gambar cahaya harus selesai sebelum bentuk digabung.
  atlas1.susun();
  atlas2.susun();
  const perabot1 = p1.selesai('1', bahan, catatan);
  const taman = [pSemak.selesai('1', bahan, catatan)];
  POHON.forEach(([x, z, s], i) => { const g = pohon(s, 40 + i * 17, 1500, { x: 0.2 - x, y: 0.2 - z, w: t.w - 0.4, h: t.h - 0.4 }).selesai('1', bahan, catatan); g.position.set(t.x + x, 0.1, t.y + z); taman.push(g); });
  const tinggi1 = pt1.selesai('1', bahan, catatan, { atap: true }), tinggi2 = pt2.selesai('2', bahan, catatan, { atap: true });
  const lantai2 = new Group().add(tinggi2, p2.selesai('2', bahan, catatan), pd2.selesai('2', bahan, catatan, { dinding: true }));
  const atap = pa.selesai('2', bahan, catatan, { atap: true });
  lantai2.position.y = atap.position.y = TINGGI;
  const luar = halaman(d).selesai('luar', bahan, catatan);
  akar.add(alas.selesai('1', bahan, catatan), tanah.selesai('1', bahan, catatan), perabot1, pd1.selesai('1', bahan, catatan, { dinding: true }), ...taman, tinggi1, lantai2, atap, luar);
  if (panggang) pasangCahaya(d, catatan, panggang);
  // Catatannya dibuang: orang tidak dihitung cahayanya, jadi tidak mengubah sidik.
  const orang = { 1: new Group(), 2: new Group() };
  for (const [n, induk] of [[1, perabot1], [2, lantai2]] as const) {
    orang[n] = pahatOrang(d, n).selesai(String(n) as Suasana, bahan, []);
    if (panggang) terangiOrang(d, n, orang[n], catatan);
    induk.add(orang[n]);
  }
  return { akar, catatan, perabot1, tinggi1, tinggi2, lantai2, atap, luar, taman, dinding1, dinding2, orang };
}
