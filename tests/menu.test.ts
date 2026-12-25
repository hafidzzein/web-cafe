import { beforeEach, expect, test } from 'vitest';
import { menu } from '../src/data';
import type { ItemMenu } from '../src/data/tipe';
import { isiMenu } from '../src/halaman/menu';
import { bisaDisaring, saringMenu, tampilGizi, tampilHarga } from '../src/lib/menu';

const contoh = (u: Partial<ItemMenu>): ItemMenu => ({ ...menu[0], ...u });

beforeEach(() => { document.body.innerHTML = '<main></main>'; });

function pasang(m: ItemMenu[] = menu) {
  const main = document.querySelector('main')!;
  isiMenu(main, m);
  const tombol = (s: string) => main.querySelector<HTMLButtonElement>(`[data-saring="${s}"]`)!;
  const tampak = () => [...main.querySelectorAll<HTMLElement>('li[id^="menu-"]')]
    .filter(li => !li.closest('[hidden]')).map(li => li.id.slice(5));
  return { main, tombol, tampak };
}

test('7 makanan dan 6 minuman, semuanya contoh', () => {
  expect(menu.filter(m => m.jenis === 'makanan').length).toBe(7);
  expect(menu.filter(m => m.jenis === 'minuman').length).toBe(6);
  expect(menu.every(m => m.contoh && m.harga! > 0 && m.kalori !== null && m.protein !== null && m.gula !== null)).toBe(true);
});

test('nol berbeda dari kosong', () => {
  expect(tampilGizi(0, 'g')).toBe('±0 g');
  expect(tampilGizi(null, 'g')).toBe('Belum dihitung');
  expect(tampilHarga(null)).toBe('Belum ditentukan');
  expect(tampilHarga(25000)).toBe('Rp25.000');
});

test('filter hanya memakai data yang terisi', () => {
  const a = contoh({ id: 'a', protein: 20 }), b = contoh({ id: 'b', protein: 19 }), c = contoh({ id: 'c', protein: null });
  expect(saringMenu([a, b, c], new Set(['protein'])).map(m => m.id)).toEqual(['a']);
  expect(saringMenu(menu, new Set(['kafein'])).map(m => m.id)).toEqual(['jus-jambu', 'susu-kedelai-jahe', 'air-lemon-timun']);
  expect(bisaDisaring(menu, 'protein')).toBe(true);
  expect(bisaDisaring(menu, 'kafein')).toBe(true);
});

test('filter digabung dengan DAN', () => {
  expect(saringMenu(menu, new Set(['gula', 'vegetarian', 'kafein'])).map(m => m.id))
    .toEqual(['jus-jambu', 'susu-kedelai-jahe', 'air-lemon-timun']);
});

test('filter tanpa data dimatikan dengan alasan', () => {
  const { tombol } = pasang([contoh({ protein: null })]);
  expect(tombol('protein').disabled).toBe(true);
  expect(tombol('gula').disabled).toBe(false);
  expect(tombol('vegetarian').disabled).toBe(false);
  expect(document.body.textContent).toContain('Filter protein aktif setelah gizinya dihitung');
});

test('kafein hanya di minuman, alergen kosong tidak disebut bebas', () => {
  const { main } = pasang();
  expect(main.querySelector('#menu-kopi-hitam')!.textContent).toContain('Kafein');
  expect(main.querySelector('#menu-gado-gado')!.textContent).not.toContain('Kafein');
  expect(main.querySelector('#menu-kopi-hitam')!.textContent).toContain('Belum ada yang tercatat');
  expect(main.querySelectorAll('#daftar-menu .label-contoh').length).toBe(13);
});

test('tombol filter menyaring daftar dan bisa dilepas', () => {
  const { main, tombol, tampak } = pasang();
  expect(tampak().length).toBe(13);
  tombol('kafein').click();
  expect(tombol('kafein').getAttribute('aria-pressed')).toBe('true');
  expect(tampak()).toEqual(['jus-jambu', 'susu-kedelai-jahe', 'air-lemon-timun']);
  expect(main.querySelector<HTMLElement>('[data-jenis="makanan"]')!.hidden).toBe(true);
  tombol('kafein').click();
  expect(tampak().length).toBe(13);
});

test('hasil kosong punya tombol hapus filter', () => {
  const { main, tombol, tampak } = pasang([contoh({ vegetarian: false })]);
  tombol('vegetarian').click();
  expect(tampak()).toEqual([]);
  expect(main.textContent).toContain('Tidak ada menu yang cocok');
  main.querySelector<HTMLButtonElement>('#hapus-filter')!.click();
  expect(tampak().length).toBe(1);
  expect(tombol('vegetarian').getAttribute('aria-pressed')).toBe('false');
  expect(main.querySelector('#hapus-filter')).toBeNull();
  expect(document.activeElement).toBe(tombol('protein'));
});

test('nama aneh aman', () => {
  pasang([contoh({ nama: 'Kopi & <i>Roti</i> "pagi"' })]);
  expect(document.querySelector('#daftar-menu i')).toBeNull();
  expect(document.body.textContent).toContain('Kopi & <i>Roti</i> "pagi"');
});

test('filter tanpa gula tambahan membuang item yang bergula', () => {
  const a = contoh({ id: 'a', tanpaGulaTambahan: true }), b = contoh({ id: 'b', tanpaGulaTambahan: false });
  expect(saringMenu([a, b], new Set(['gula'])).map(m => m.id)).toEqual(['a']);
});

test('setiap data gizi yang kosong tampil sebagai kosong, bukan angka', () => {
  const kosong = contoh({ id: 'k', jenis: 'minuman', harga: null, kalori: null, protein: null, gula: null, kafein: null });
  const { main } = pasang([kosong]);
  const isi = Object.fromEntries([...main.querySelectorAll('#menu-k dl div')]
    .map(d => [d.querySelector('dt')!.textContent, d.querySelector('dd')!.textContent]));
  expect(isi).toMatchObject({
    Harga: 'Belum ditentukan', Kalori: 'Belum dihitung', Protein: 'Belum dihitung',
    Gula: 'Belum dihitung', Kafein: 'Belum dihitung',
  });
  expect(saringMenu([kosong], new Set(['kafein']))).toEqual([]);
  expect(bisaDisaring([kosong], 'kafein')).toBe(false);
});

test('tab kategori menyaring dan digabung dengan filter', () => {
  const { main, tombol, tampak } = pasang();
  const tab = (k: string) => main.querySelector<HTMLButtonElement>(`[data-kategori="${k}"]`)!;
  expect(tab('').getAttribute('aria-pressed')).toBe('true');
  tab('minuman').click();
  expect(tampak().length).toBe(6);
  expect(tab('minuman').getAttribute('aria-pressed')).toBe('true');
  expect(tab('').getAttribute('aria-pressed')).toBe('false');
  expect(main.querySelector('.jumlah')!.textContent).toBe('6 menu');
  tombol('kafein').click();
  expect(tampak()).toEqual(['jus-jambu', 'susu-kedelai-jahe', 'air-lemon-timun']);
  tab('makanan').click();
  expect(tampak()).toEqual([]);
  main.querySelector<HTMLButtonElement>('#hapus-filter')!.click();
  expect(tampak().length).toBe(7);
});

test('alergen tetap tampak, tidak ikut dilipat bersama gizi', () => {
  const { main } = pasang();
  const kartu = main.querySelector('#menu-gado-gado')!;
  expect(kartu.querySelector('details')!.textContent).not.toContain('Alergen');
  expect(kartu.textContent).toContain('kacang tanah, kedelai, telur');
});
