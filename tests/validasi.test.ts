import { describe, expect, test } from 'vitest';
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
  expect(item(m => { m.harga = '25.000'; })).toEqual([`menu.json, ${id}: harga harus angka rupiah tanpa titik (misalnya 25000), atau null`]);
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

describe('harga dan bentuk denah', () => {
  const salinDenah = () => structuredClone(denah) as any;
  const salinMenu = (harga: unknown) => [{ ...structuredClone(menu[0]), harga }];

  test('harga yang ditulis pakai titik (terbaca 25) ditolak', () => {
    // JSON membaca 25.000 sebagai 25
    for (const salah of [JSON.parse('25.000'), 25.5, 99, -1000, '25000']) {
      expect(periksaMenu(salinMenu(salah)).join(), String(salah)).toContain('harga harus');
    }
    for (const benar of [null, 0, 100, 25000]) expect(periksaMenu(salinMenu(benar)), String(benar)).toEqual([]);
  });

  test.each<[string, (d: any) => void, string]>([
    ['taman salah ketik', d => { d.Taman = d.taman; delete d.taman; }, 'taman'],
    ['x taman berupa teks', d => { d.taman.x = '7,2'; }, 'taman: x'],
    ['tangga tanpa h', d => { delete d.tangga.h; }, 'tangga: h'],
    ['lantai bukan daftar', d => { d.lantai = {}; }, 'lantai harus'],
    ['nomor lantai berupa teks', d => { d.lantai[0].nomor = '1'; }, 'nomor harus'],
    ['nomor lantai kembar', d => { d.lantai[1].nomor = 1; }, 'lantai 1 dan 2'],
    ['lebar lantai hilang', d => { delete d.lantai[0].w; }, 'lantai 1: w'],
    ['dinding salah ketik', d => { d.lantai[0].Dinding = d.lantai[0].dinding; delete d.lantai[0].dinding; }, 'lantai 1: dinding'],
    ['label tanpa teks', d => { delete d.lantai[1].label[0].teks; }, 'lantai 2: label'],
    ['jenis area salah', d => { d.lantai[0].area[0].jenis = 'Kerja'; }, 'lantai 1: area'],
    ['garis jendela tidak lengkap', d => { delete d.lantai[0].jendela[0].x2; }, 'lantai 1: jendela'],
    ['bar tanpa w', d => { delete d.lantai[0].bar.w; }, 'lantai 1: bar'],
    ['pintu masuk berupa teks', d => { d.lantai[0].pintuMasuk.x = 'tengah'; }, 'lantai 1: pintuMasuk'],
  ])('%s', (_nama, rusak, bagian) => {
    const d = salinDenah();
    rusak(d);
    expect(periksaDenah(d).join('\n')).toContain(bagian);
  });
});
