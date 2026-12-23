import { expect, test } from 'vitest';
import { denah } from '../src/data';
import type { Denah } from '../src/data/tipe';
import { periksaDenah } from '../src/lib/validasi';

const jumlah = (l: number, z: string) => denah.meja
  .filter(m => m.lantai === l && m.zona === z)
  .reduce((a, m) => a + Object.values(m.kursi).reduce((x, y) => x + y, 0), 0);

test('jumlah kursi sama dengan spec bagian 4', () => {
  expect([jumlah(1,'kerja'), jumlah(1,'hening'), jumlah(1,'meeting'), jumlah(1,'bilik')]).toEqual([30, 6, 6, 3]);
  expect([jumlah(2,'hening'), jumlah(2,'baca'), jumlah(2,'teras'), jumlah(2,'bilik')]).toEqual([44, 4, 4, 2]);
});
test('nomor meja berurutan', () => {
  expect(denah.meja.filter(m => m.lantai === 1).map(m => m.id)).toEqual(Array.from({ length: 16 }, (_, i) => 101 + i));
  expect(denah.meja.filter(m => m.lantai === 2).map(m => m.id)).toEqual(Array.from({ length: 18 }, (_, i) => 201 + i));
});
test('meja tepi taman', () => {
  expect(denah.meja.filter(m => m.tepiTaman).map(m => m.id)).toEqual([114, 211, 212]);
});
test('kesalahan terdeteksi', () => {
  const ubah = (f: (d: Denah) => void) => { const d = structuredClone(denah); f(d); return periksaDenah(d).join('\n'); };
  expect(ubah(d => { d.meja[1].id = 101; })).toContain('Nomor 101 dipakai lebih dari sekali (periksa id)');
  expect(ubah(d => { d.meja.find(m => m.id === 105)!.x = 0.5; })).toContain('Meja 104 bertumpuk dengan meja 105');
  expect(ubah(d => { d.meja.find(m => m.id === 112)!.x = 17.8; })).toContain('Meja 112 keluar dari lantai 1');
});
test('tumpukan dengan taman, tangga, bar, dan kursi terdeteksi', () => {
  const ubah = (id: number, isi: Partial<Denah['meja'][number]>) => {
    const d = structuredClone(denah); Object.assign(d.meja.find(m => m.id === id)!, isi); return periksaDenah(d);
  };
  expect(ubah(114, { x: 10.7 })).toContain('denah.json: Meja 114 bertumpuk dengan taman (periksa x, y, w, h)');
  expect(ubah(112, { x: 16.2, y: 7.5 })).toContain('denah.json: Meja 112 bertumpuk dengan tangga (periksa x, y, w, h)');
  expect(ubah(115, { x: 4.5, y: 10 })).toContain('denah.json: Meja 115 bertumpuk dengan bar (periksa x, y, w, h)');
  // meja di dalam lantai, tetapi kursinya (sisi atas) tidak
  expect(ubah(116, { y: 0.2, x: 5 })).toContain('denah.json: Meja 116 keluar dari lantai 1 (periksa x, y, w, h)');
});
test('sofa ikut diperiksa', () => {
  const ubah = (id: number, isi: object) => { const d = structuredClone(denah); Object.assign(d.meja.find(m => m.id === id)!, isi); return periksaDenah(d).join('\n'); };
  expect(ubah(112, { x: 16.7 })).toContain('Meja 112 keluar dari lantai 1');
  expect(ubah(112, { sofa: 'atas' })).toContain('meja 112: sofa harus sisi yang jumlah kursinya sudah diisi');
  expect(ubah(112, { sofa: 'tengah' })).toContain('meja 112: sofa harus sisi yang jumlah kursinya sudah diisi');
});
test('meja bersofa: dua colokan per orang dan jarak duduk minimal 90 cm', () => {
  const sofa = denah.meja.filter(m => m.sofa);
  expect(sofa.map(m => m.id)).toEqual([112, 113, 116, 203, 210, 213, 214]);
  for (const m of sofa) {
    expect(m.colokan).toBe(2 * Object.values(m.kursi).reduce((a, b) => a + b, 0));
    expect(Math.max(m.w, m.h) / m.kursi[m.sofa!]!).toBeGreaterThanOrEqual(0.9);
  }
});
