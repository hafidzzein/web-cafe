import { expect, test } from 'vitest';
import info from '../public/ruang/cahaya.json';
import { cafe, denah, menu } from '../src/data';
import { isiBeranda } from '../src/halaman/beranda';
import { posisiTur } from '../src/halaman/tur';
import { bangunRuang, POT, sidikCahaya } from '../src/ruang/benda';
import { bacaBenda } from '../alat/bacaBenda';
import { diDalam, sidikDenah, TINGGI } from '../src/ruang/bangunan';
import { bingkaiAwal, JUMLAH_TITIK, pandanganMeja, pandanganTur } from '../src/ruang/jalur';
import { labelRuang, pilihLabel } from '../src/ruang/label';
import { tempatOrang } from '../src/ruang/orang';

test('scroll berhenti sebentar di tiap titik dan tidak pernah mundur', () => {
  const tengah = [0, 1000, 2000, 3000];
  expect([-50, 0, 1000, 2000, 3000, 9999].map(y => posisiTur(tengah, y))).toEqual([0, 0, 1, 2, 3, 3]);
  expect(posisiTur(tengah, 1100)).toBe(1);
  expect(posisiTur(tengah, 1500)).toBeCloseTo(1.5);
  let lama = 0;
  for (let y = 0; y <= 3000; y += 10) { const s = posisiTur(tengah, y); expect(s).toBeGreaterThanOrEqual(lama); lama = s; }
});
test('jumlah teks tur sama dengan jumlah titik kamera', () => {
  document.body.innerHTML = '<main></main>';
  isiBeranda(document.querySelector('main')!, cafe, denah, menu);
  expect(document.querySelectorAll('[data-langkah]').length).toBe(JUMLAH_TITIK);
  expect(document.querySelectorAll('.daftar-titik a').length).toBe(JUMLAH_TITIK - 1);
});
test('kamera tidak melewati tanaman pot', () => {
  for (let s = 0.9; s < 8.8; s += 0.005) {
    const { mata } = pandanganTur(s), lantai = mata.y > TINGGI + 0.4 ? 2 : 1;
    if (mata.y > TINGGI + 3) continue;
    for (const p of POT.filter(p => p.lantai === lantai)) {
      expect(diDalam({ x: mata.x, y: mata.z }, { x: p.x - 0.3, y: p.y - 0.3, w: 0.6, h: 0.6 }), `titik ${s.toFixed(2)}, pot ${p.x},${p.y}`).toBe(false);
    }
  }
});
test('cahaya hasil hitungan cocok dengan denah sekarang (kalau gagal: npm run cahaya)', () => {
  expect(info.sidik).toBe(sidikDenah(denah));
  expect(sidikCahaya(bangunRuang(denah, undefined, undefined, bacaBenda()).catatan)).toEqual(info.titik);
});

test('ruang di halaman awal tidak menimpa teks di layar laptop', () => {
  for (const [lebar, tinggi, teks] of [[1024, 768, 490], [1280, 720, 500], [1211, 908, 500], [1920, 1080, 540]]) {
    const { jauh, geser } = bingkaiAwal(lebar, tinggi, teks);
    const ruang = 1.15 * tinggi / jauh;
    expect(lebar / 2 + geser - ruang / 2).toBeGreaterThanOrEqual(teks);
    expect(lebar / 2 + geser + ruang / 2).toBeLessThanOrEqual(lebar);
  }
  expect(bingkaiAwal(1920, 1080, 500).jauh).toBe(1);
});

test('orang tidak menghalangi kamera tur maupun pandangan meja', () => {
  const orang = tempatOrang(denah), kamera: { lantai: number; x: number; y: number; nama: string }[] = [];
  expect(orang.length).toBeGreaterThan(15);
  expect(orang.length).toBeLessThan(45);
  for (let s = 0.9; s < 8.8; s += 0.01) {
    const { mata } = pandanganTur(s), lantai = mata.y > TINGGI + 0.4 ? 2 : 1;
    if (mata.y - (lantai === 2 ? TINGGI : 0) < 2) kamera.push({ lantai, x: mata.x, y: mata.z, nama: `titik ${s.toFixed(2)}` });
  }
  for (const m of denah.meja) { const { mata } = pandanganMeja(m, denah); kamera.push({ lantai: m.lantai, x: mata.x, y: mata.z, nama: `meja ${m.id}` }); }
  expect(kamera.filter(k => orang.some(o => o.lantai === k.lantai && Math.hypot(o.x - k.x, o.y - k.y) < 0.45)).map(k => k.nama)).toEqual([]);
});
test('label area lengkap dan tidak saling menutupi', () => {
  const teks = (n: 1 | 2) => labelRuang(denah, n).map(l => l.teks);
  expect(teks(1)).toEqual(expect.arrayContaining(['Ruang hening', 'Meeting', 'Bar', 'Taman', 'Bilik telepon']));
  expect(teks(2)).not.toContain('Bukaan taman');
  const k = (x: number, y: number) => ({ x, y, w: 80, h: 24 });
  expect(pilihLabel([k(100, 100), k(140, 110), k(300, 100), k(10, 100)], [k(300, 110)], 800, 600)).toEqual([true, false, false, false]);
});
