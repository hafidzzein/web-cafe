import { expect, test } from 'vitest';
import { cafe, denah, menu } from '../src/data';
import { isiBeranda } from '../src/halaman/beranda';
import { lemah, pilihMode } from '../src/lib/perangkat';

test('HP dan laptop lemah dikenali, yang tidak diketahui tidak dianggap lemah', () => {
  expect(lemah({})).toBe(false);
  expect(lemah({ memori: 8, inti: 8, jaringan: '4g', grafis: 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics)' })).toBe(false);
  expect(lemah({ grafis: 'Apple GPU' })).toBe(false);
  expect(lemah({ grafis: 'Adreno (TM) 740' })).toBe(false);
  for (const p of [{ memori: 4 }, { inti: 2 }, { inti: 4, memori: 8 }, { hematData: true }, { jaringan: '3g' }, { pernahLambat: true },
    { grafis: 'ANGLE (Intel, Intel(R) HD Graphics 4000 Direct3D11)' }, { grafis: 'ANGLE (Google, SwiftShader driver)' },
    { grafis: 'Adreno (TM) 506' }, { grafis: 'Mali-T830' }]) expect(lemah(p), JSON.stringify(p)).toBe(true);
});
test('pilihan pengunjung mengalahkan tebakan', () => {
  expect(pilihMode('', true, false)).toBe('3d');
  expect(pilihMode('', true, true)).toBe('ringan');
  expect(pilihMode('?3d=1', true, true)).toBe('3d');
  expect(pilihMode('?meja=3', true, true)).toBe('3d');
  expect(pilihMode('?3d=0', true, false)).toBe('ringan');
  expect(pilihMode('?3d=1', false, false)).toBe('ringan');
});
test('ajakan membuka 3D hanya ada kalau perangkat bisa', () => {
  document.body.innerHTML = '<main></main>';
  const main = document.querySelector('main')!;
  isiBeranda(main, cafe, denah, menu);
  expect(main.querySelector('.ajak-3d')).toBeNull();
  isiBeranda(main, cafe, denah, menu, true);
  expect(main.querySelector('.ajak-3d a')!.getAttribute('href')).toBe('/?3d=1');
});
