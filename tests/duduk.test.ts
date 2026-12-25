import { Vector3 } from 'three';
import { expect, test } from 'vitest';
import { denah } from '../src/data';
import { jumlahKursi } from '../src/lib/meja';
import { bangunRuang, POT } from '../src/ruang/benda';
import { diDalam, dindingPenuh, jarakKeGaris, terhalang, TINGGI } from '../src/ruang/bangunan';
import { arahKini, ARAH, batasiTunduk, kursiKena, kursiMeja, kursiTerbaik, pandangKe, putarTerdekat, titikLihat } from '../src/ruang/duduk';
import { kosongkanKursi, tempatOrang } from '../src/ruang/orang';

const semua = denah.meja.flatMap(m => kursiMeja(m, denah).map((k, i) => ({ m, k, nama: `meja ${m.id} kursi ${i + 1}` })));

test('tiap kursi di denah punya satu tempat duduk', () => {
  for (const m of denah.meja) expect(kursiMeja(m, denah).length, `meja ${m.id}`).toBe(jumlahKursi(m));
});
test('mata setinggi orang duduk, di lantai mejanya, dan tidak menembus apa pun', () => {
  const orang = tempatOrang(denah), salah: string[] = [];
  for (const { m, k, nama } of semua) {
    const p = { x: k.mata.x, y: k.mata.z }, tinggi = k.mata.y - (m.lantai === 2 ? TINGGI : 0), l = denah.lantai.find(x => x.nomor === m.lantai)!;
    if (tinggi < 1.05 || tinggi > 1.3) salah.push(`${nama}: tinggi ${tinggi}`);
    if (!diDalam(p, { x: 0, y: 0, w: l.w, h: l.h })) salah.push(`${nama}: di luar gedung`);
    if (dindingPenuh(denah, m.lantai).some(g => jarakKeGaris(p, g) < 0.25)) salah.push(`${nama}: dinding`);
    if (terhalang(p, { x: m.x + m.w / 2, y: m.y + m.h / 2 }, dindingPenuh(denah, m.lantai))) salah.push(`${nama}: terpisah dari mejanya`);
    if ([denah.taman, denah.tangga, l.bar, l.rak].some(b => b && diDalam(p, b, 0.15))) salah.push(`${nama}: benda besar`);
    if (denah.meja.some(x => x.lantai === m.lantai && x.zona !== 'bilik' && diDalam(p, x, 0.1))) salah.push(`${nama}: di atas meja`);
    if (POT.some(x => x.lantai === m.lantai && Math.hypot(x.x - p.x, x.y - p.y) < 0.35)) salah.push(`${nama}: tanaman`);
    if (orang.some(o => o.lantai === m.lantai && Math.hypot(o.x - p.x, o.y - p.y) < 0.45) !== k.terisi) salah.push(`${nama}: orang`);
  }
  expect(salah).toEqual([]);
});
test('pandangan awal menghadap ke mejanya', () => {
  for (const { m, k, nama } of semua) {
    const arah = titikLihat(k.mata, pandangKe('depan', k.putar)).sub(k.mata);
    const x = Math.max(m.x, Math.min(m.x + m.w, k.mata.x)) - k.mata.x, z = m.zona === 'bilik' ? -0.4 : Math.max(m.y, Math.min(m.y + m.h, k.mata.z)) - k.mata.z;
    expect((arah.x * x + arah.z * z) / Math.hypot(arah.x, arah.z) / Math.hypot(x, z), nama).toBeGreaterThan(0.99);
    expect(arah.y, nama).toBeLessThan(0);
  }
});
test('meja 114 menghadap taman; kanan, kiri, belakang, dan bawah sesuai posisi duduk', () => {
  const m = denah.meja.find(x => x.id === 114)!, k = kursiMeja(m, denah)[kursiTerbaik(m, denah)];
  const ke = (a: (typeof ARAH)[number]) => titikLihat(k.mata, pandangKe(a, k.putar)).sub(k.mata).normalize();
  expect(ke('depan').x).toBeLessThan(-0.9);
  expect(ke('kanan').z).toBeLessThan(-0.9);
  expect(ke('kiri').z).toBeGreaterThan(0.9);
  expect(ke('belakang').x).toBeGreaterThan(0.9);
  expect(ke('bawah').y).toBeLessThan(-0.85);
});
test('kursi awal memilih yang kosong kalau ada', () => {
  for (const m of denah.meja) {
    const k = kursiMeja(m, denah), i = kursiTerbaik(m, denah);
    if (k.some(x => !x.terisi)) expect(k[i].terisi, `meja ${m.id}`).toBe(false);
  }
});
test('arah yang disorot mengikuti pandangan, juga setelah berputar lebih dari satu kali', () => {
  for (const a of ARAH) {
    const p = pandangKe(a, 1.2);
    expect(arahKini({ ...p, putar: p.putar + 4 * Math.PI }, 1.2)).toBe(a);
  }
});
test('berputar lewat jalan terdekat dan tidak bisa jungkir balik', () => {
  expect(putarTerdekat(6 * Math.PI + 0.1, 0)).toBeCloseTo(6 * Math.PI);
  expect(putarTerdekat(-3, 3)).toBeCloseTo(3 - 2 * Math.PI);
  expect(batasiTunduk(-9)).toBeGreaterThan(-Math.PI / 2);
  expect(batasiTunduk(9)).toBeLessThan(Math.PI / 2);
});
test('orang di kursi yang dipakai pengunjung disembunyikan, lalu kembali', () => {
  const { orang } = bangunRuang(denah), o = tempatOrang(denah).find(x => x.lantai === 1 && !x.berdiri)!;
  const bentuk = orang[1].children.map(c => (c as import('three').Mesh).geometry.attributes.position);
  const dekat = () => bentuk.reduce((n, p) => { for (let i = 0; i < p.count; i++) if (p.getY(i) > 0 && Math.hypot(p.getX(i) - o.x, p.getZ(i) - o.y) < 0.3) n++; return n; }, 0);
  const awal = dekat(), total = bentuk.map(p => Array.from(p.array));
  expect(awal).toBeGreaterThan(50);
  kosongkanKursi(orang[1], denah, 1, o);
  expect(dekat()).toBe(0);
  kosongkanKursi(orang[1], denah, 1, null);
  expect(bentuk.map(p => Array.from(p.array))).toEqual(total);
});
test('klik di kursi atau meja mengenai tempat duduk yang benar, dan tidak tembus dinding', () => {
  const m = denah.meja.find(x => x.id === 114)!, k = kursiMeja(m, denah), mata = new Vector3(12.45, 1.65, 4.6);
  const klik = (x: number, y: number, z: number, dari = mata) => kursiKena(dari, new Vector3(x, y, z).sub(dari), denah, 1);
  k.forEach((q, i) => expect(klik(q.x, 0.46, q.y, new Vector3(12.9, 1.65, q.y))).toEqual({ meja: m, kursi: i }));
  expect(klik(m.x + 0.2, 0.75, m.y + 1.6)).toEqual({ meja: m, kursi: null });
  expect(klik(12.4, 3, 9)).toBeNull();
  const hening = kursiMeja(denah.meja.find(x => x.id === 104)!, denah)[0];
  expect(klik(hening.x, 0.46, hening.y)?.meja.id).not.toBe(104);
});
