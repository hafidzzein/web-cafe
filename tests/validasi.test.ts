import { expect, test } from 'vitest';
import { cafe, denah, menu } from '../src/data';
import { periksaCafe, periksaDenah, periksaMenu } from '../src/lib/validasi';

// Salinan bebas tipe: yang diperiksa justru data yang salah tulis.
const salinan = (v: unknown): any => structuredClone(v);

function meja(id: number, ubah: (m: any) => void) {
  const d = salinan(denah);
  ubah(d.meja.find((m: any) => m.id === id));
  return periksaDenah(d);
}

test('lantai, zona, dan cahaya yang salah terdeteksi', () => {
  expect(meja(104, m => { m.lantai = 3; })).toEqual(['denah.json, meja 104: lantai harus 1 atau 2']);
  expect(meja(104, m => { m.zona = 'Hening'; })).toEqual(['denah.json, meja 104: zona harus salah satu dari kerja, hening, bilik, meeting, baca, teras']);
  expect(meja(104, m => { m.cahaya = 'redup'; })).toEqual(['denah.json, meja 104: cahaya harus salah satu dari terang, sedang, lampu']);
});

test('bagian meja yang hilang atau salah jenis terdeteksi', () => {
  for (const nama of ['id', 'lantai', 'zona', 'x', 'y', 'w', 'h', 'kursi', 'colokan', 'jenisKursi', 'cahaya', 'tepiTaman', 'contoh']) {
    const pesan = meja(104, m => { delete m[nama]; });
    expect(pesan, nama).toHaveLength(1);
    expect(pesan[0]).toMatch(new RegExp(`^denah\\.json, meja .+: ${nama} `));
  }
  expect(meja(104, m => { m.x = '0.4'; })).toEqual(['denah.json, meja 104: x harus angka']);
  expect(meja(104, m => { m.kursi = { depan: 1 }; })[0]).toContain('meja 104: kursi ');
  expect(meja(101, m => { delete m.pintu; })[0]).toContain('meja 101: pintu ');
});

test('meja atau kursi yang menembus dinding dalam terdeteksi', () => {
  const tembus = 'denah.json: Meja 105 menembus dinding (periksa x, y, w, h, lantai)';
  // melintang di dinding ruang hening (x = 6.4)
  expect(meja(105, m => { m.x = 5.8; m.y = 2; })).toContain(tembus);
  // mejanya di dalam ruang, kursinya (bawah) melewati dinding y = 4.6
  expect(meja(105, m => { m.x = 2; m.y = 3.6; })).toContain(tembus);
});

function item(ubah: (m: any) => void) {
  const d = salinan(menu);
  ubah(d[0]);
  return periksaMenu(d);
}

test('menu asli lolos, dan harga atau gizi boleh diisi angka', () => {
  expect(periksaMenu(menu)).toEqual([]);
  expect(item(m => { m.harga = 25000; m.gula = 0; })).toEqual([]);
});

test('bagian menu yang hilang terdeteksi', () => {
  const id = menu[0].id;
  for (const nama of ['jenis', 'nama', 'gambar', 'bahan', 'alergen', 'vegetarian', 'tanpaGulaTambahan', 'harga', 'kalori', 'protein', 'gula', 'kafein', 'contoh']) {
    const pesan = item(m => { delete m[nama]; });
    expect(pesan, nama).toHaveLength(1);
    expect(pesan[0]).toMatch(new RegExp(`^menu\\.json, ${id}: ${nama} `));
  }
  expect(item(m => { delete m.id; })[0]).toMatch(/^menu\.json, item ke-1: id /);
});

test('isi menu yang salah jenis terdeteksi', () => {
  const id = menu[0].id;
  expect(item(m => { m.harga = '25.000'; })).toEqual([`menu.json, ${id}: harga harus angka atau null`]);
  expect(item(m => { m.jenis = 'Makanan'; })).toEqual([`menu.json, ${id}: jenis harus "makanan" atau "minuman"`]);
  expect(item(m => { m.id = menu[1].id; })).toEqual([`menu.json: id "${menu[1].id}" dipakai lebih dari sekali`]);
});

test('bagian cafe.json yang hilang terdeteksi', () => {
  expect(periksaCafe(cafe)).toEqual([]);
  expect(periksaCafe({ ...cafe, jam: '08.00', media: [{ nama: 'IG', url: 'https://example.com' }] })).toEqual([]);
  for (const nama of ['nama', 'penjelas', 'status', 'jam', 'alamat', 'kontak', 'media']) {
    const c = salinan(cafe);
    delete c[nama];
    const pesan = periksaCafe(c);
    expect(pesan, nama).toHaveLength(1);
    expect(pesan[0]).toMatch(new RegExp(`^cafe\\.json: ${nama} `));
  }
  expect(periksaCafe({ ...cafe, media: [{ nama: 'IG' }] })[0]).toContain('cafe.json: media ');
});
