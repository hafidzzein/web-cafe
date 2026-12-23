import { expect, test } from 'vitest';
import { denah } from '../src/data';
import { bacaAlamat, cocok, pasang, tulisAlamat, type Filter } from '../src/lib/filterMeja';
import { ukuranMeja } from '../src/lib/meja';

const id = (f: Filter) => denah.meja.filter(m => cocok(m, f)).map(m => m.id);
test('jumlah orang memakai batas atas kelompok', () => {
  expect(id([{ kunci: 'orang', nilai: '5-6' }])).toEqual([110, 112, 113, 116, 203, 210, 213, 214]);
  expect(id([{ kunci: 'orang', nilai: '3-4' }])).toEqual([110, 112, 113, 116, 203, 210, 213, 214]);
  expect(id([{ kunci: 'orang', nilai: '2' }])).toEqual([110, 112, 113, 114, 115, 116, 203, 210, 211, 212, 213, 214, 215, 216, 217, 218]);
});
test('ruang meeting tidak ditawarkan untuk satu orang', () =>
  expect(id([{ kunci: 'orang', nilai: '1' }])).not.toContain(110));
test('gabungan filter', () => {
  expect(id([{ kunci: 'zona', nilai: 'hening' }, { kunci: 'tanpatangga', nilai: '1' }])).toEqual([104,105,106,107,108,109]);
  expect(id([{ kunci: 'taman', nilai: '1' }, { kunci: 'meeting', nilai: '1' }])).toEqual([114]);
  expect(id([{ kunci: 'zona', nilai: 'teras' }, { kunci: 'colokan', nilai: '1' }])).toEqual([]);
});
test('memasang ulang memindah syarat ke akhir', () => {
  const f = pasang([{ kunci: 'orang', nilai: '1' }, { kunci: 'taman', nilai: '1' }], { kunci: 'orang', nilai: '2' });
  expect(f).toEqual([{ kunci: 'taman', nilai: '1' }, { kunci: 'orang', nilai: '2' }]);
});
test('alamat bolak-balik sama', () => {
  const a = '?zona=hening&orang=1&lantai=2&meja=203';
  expect(tulisAlamat(bacaAlamat(a, denah))).toBe(a);
});
test('nilai asing di alamat diabaikan', () =>
  expect(bacaAlamat('?orang=99&zona=dapur&meja=999&lantai=7&x=1', denah)).toEqual({ filter: [], lantai: 1, meja: null }));
test('meja menentukan lantai', () => expect(bacaAlamat('?meja=203', denah).lantai).toBe(2));
test('lantai meja mengalahkan lantai di alamat', () => {
  expect(bacaAlamat('?meja=203&lantai=1', denah).lantai).toBe(2);
  expect(bacaAlamat('?lantai=2&meja=104', denah).lantai).toBe(1);
});
test('kunci berulang: nilai sah terakhir yang dipakai', () =>
  expect(tulisAlamat(bacaAlamat('?orang=1&taman=1&orang=2&orang=99', denah))).toBe('?taman=1&orang=2'));
test('ukuran', () => {
  const m = (n: number) => denah.meja.find(x => x.id === n)!;
  expect(ukuranMeja(m(108))).toBe('120 × 70 cm');
  expect(ukuranMeja(m(101))).toBe('Bilik 160 × 150 cm');
});
