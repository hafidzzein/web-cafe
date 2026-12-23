// Pemeriksaan isi berkas data (`npm run cek`). Tidak boleh mematok nilai contoh:
// pemilik mengganti isinya dengan data asli.
import { expect, test } from 'vitest';
import { cafe, denah, menu } from '../src/data';
import { periksaCafe, periksaDenah, periksaMenu } from '../src/lib/validasi';

test('cafe.json', () => expect(periksaCafe(cafe)).toEqual([]));
test('denah.json', () => expect(periksaDenah(denah)).toEqual([]));
test('menu.json', () => expect(periksaMenu(menu)).toEqual([]));
test('foto menu ada di folder public/menu', () => {
  const berkas = new Set(Object.keys(import.meta.glob('/public/menu/**/*')));
  const hilang = menu
    .filter(m => !berkas.has('/public' + m.gambar))
    .map(m => `menu.json, ${m.id}: gambar "${m.gambar}" tidak ada di folder public/menu`);
  expect(hilang).toEqual([]);
});
