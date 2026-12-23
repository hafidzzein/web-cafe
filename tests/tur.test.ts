import { expect, test } from 'vitest';
import info from '../public/ruang/cahaya.json';
import { cafe, denah, menu } from '../src/data';
import { isiBeranda } from '../src/halaman/beranda';
import { posisiTur } from '../src/halaman/tur';
import { bangunRuang, POT, sidikCahaya } from '../src/ruang/benda';
import { bacaBenda } from '../alat/bacaBenda';
import { diDalam, sidikDenah, TINGGI } from '../src/ruang/bangunan';
import { JUMLAH_TITIK, pandanganTur } from '../src/ruang/jalur';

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
