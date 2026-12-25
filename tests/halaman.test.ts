import { beforeEach, expect, test } from 'vitest';
import { cafe, denah, menu } from '../src/data';
import { isiBeranda } from '../src/halaman/beranda';
import { isiInfo } from '../src/halaman/info';
import { pasangKerangka } from '../src/tampilan/kerangka';

beforeEach(() => { document.body.innerHTML = ''; });

const beranda = () => isiBeranda(pasangKerangka('beranda', cafe), cafe, denah, menu);

test('judul beranda hanya nama cafe', () => {
  beranda();
  expect(document.querySelector('h1')!.textContent).toBe('Janji Manis');
  expect(document.querySelectorAll('#tur li').length).toBe(9);
  expect(document.body.textContent).toContain('Denah konsep');
});
test('beranda mengajak ke media sosial di pembuka dan penutup, hanya kalau ada', () => {
  const c = { ...cafe, media: [{ nama: 'Instagram', url: 'https://example.com/akun' }] };
  isiBeranda(pasangKerangka('beranda', c), c, denah, menu);
  for (const tempat of ['.pembuka', '#titik-9']) {
    const tautan = document.querySelector(`${tempat} a[href="https://example.com/akun"]`)!;
    expect(tautan.textContent).toBe('Ikuti di Instagram');
  }
  const kosong = { ...cafe, media: [] };
  isiBeranda(pasangKerangka('beranda', kosong), kosong, denah, menu);
  expect(document.body.textContent).not.toContain('Ikuti di');
});
test('denah dua lantai berlabel contoh dan bisa digeser lewat keyboard', () => {
  beranda();
  expect(document.querySelector('.label-contoh')!.textContent).toBe('Contoh');
  const bingkai = [...document.querySelectorAll('.bingkai-denah')];
  expect(bingkai.map(b => b.getAttribute('aria-label'))).toEqual(['Geser denah lantai 1', 'Geser denah lantai 2']);
  expect(bingkai.every(b => b.getAttribute('tabindex') === '0' && b.querySelector('svg.denah'))).toBe(true);
});
test('navigasi menandai halaman aktif dan status terlihat', () => {
  pasangKerangka('meja', cafe);
  expect(document.querySelector('[aria-current="page"]')!.textContent).toBe('Cari meja');
  expect(document.querySelector('header')!.textContent).toContain('Segera hadir');
});
test('info kosong tidak dikarang', () => {
  isiInfo(pasangKerangka('info', cafe), cafe);
  expect(document.body.textContent!.match(/Diumumkan menjelang buka/g)!.length).toBe(3);
});
test('isi info yang sudah ada tampil apa adanya dan aman', () => {
  const c = { ...cafe, jam: '08.00 <b>', media: [{ nama: 'Instagram', url: 'https://example.com/a?b=1&c="2"' }] };
  isiInfo(pasangKerangka('info', c), c);
  expect(document.querySelector('main b')).toBeNull();
  expect(document.body.textContent).toContain('08.00 <b>');
  expect(document.querySelector('main a[href^="https:"]')!.getAttribute('href')).toBe('https://example.com/a?b=1&c="2"');
});
test('jawaban "Sudah buka?" mengikuti status', () => {
  const jawaban = (status: string) => {
    const c = { ...cafe, status };
    isiInfo(pasangKerangka('info', c), c);
    return [...document.querySelectorAll('h3')].find(h => h.textContent === 'Sudah buka?')!.nextElementSibling!.textContent!;
  };
  expect(jawaban('Segera hadir')).toContain('Belum.');
  expect(jawaban('Buka')).toBe('Status saat ini: "Buka".');
});
test('judul tab diambil dari nama cafe', () => {
  const c = { ...cafe, nama: 'Teduh' };
  pasangKerangka('beranda', c);
  expect(document.title).toBe('Teduh');
  for (const [halaman, judul] of [['meja', 'Cari meja'], ['menu', 'Menu'], ['info', 'Info']] as const) {
    pasangKerangka(halaman, c);
    expect(document.title).toBe(`${judul} | Teduh`);
  }
});

test('halaman info berfoto dan mengajak ke Cari meja', () => {
  isiInfo(pasangKerangka('info', cafe), cafe);
  const foto = [...document.querySelectorAll<HTMLImageElement>('main img')];
  expect(foto.length).toBe(2);
  expect(foto.every(f => f.alt && f.width && f.height)).toBe(true);
  expect([...document.querySelectorAll('main .tombol')].filter(a => a.textContent === 'Cari meja').length).toBe(2);
});
