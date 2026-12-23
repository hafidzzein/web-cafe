import { expect, test } from 'vitest';
import { alamat } from '../src/lib/alamat';

test('alamat tidak berubah di situs biasa', () => expect(alamat('/meja/?meja=3')).toBe('/meja/?meja=3'));
test.each([
  ['/', 'https://a.id/x/', 'https://a.id/x/index.html'],
  ['/#tur', 'https://a.id/x/meja/index.html', 'https://a.id/x/index.html#tur'],
  ['/?meja=203', 'https://a.id/x/meja/?lantai=2', 'https://a.id/x/index.html?meja=203'],
  ['/meja/?meja=3', 'https://a.id/x/index.html', 'https://a.id/x/meja/index.html?meja=3'],
  ['/menu/gado-gado.webp', 'https://a.id/x/menu/index.html', 'https://a.id/x/menu/gado-gado.webp'],
  ['/ruang/benda.json', 'https://a.id/x/', 'https://a.id/x/ruang/benda.json'],
])('alamat relatif %s dari %s', (tujuan, dasar, hasil) => expect(alamat(tujuan, true, dasar)).toBe(hasil));
