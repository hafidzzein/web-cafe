import { expect, test } from 'vitest';
import { cafe, denah, menu } from '../src/data';
import { isiMenu } from '../src/halaman/menu';
import { bagianMenu, kakiMenu } from '../src/halaman/menuCerita';

const pasang = (c = cafe, m = menu) => {
  document.body.innerHTML = '<main></main>';
  const main = document.querySelector('main')!;
  isiMenu(main, m, bagianMenu(c, denah, m));
  main.insertAdjacentHTML('afterend', kakiMenu(c));
  return main;
};

test('urutan bagian: pembuka, cerita, meja putar, daftar, pilihan, suasana, mampir', () => {
  const main = pasang();
  expect(main.querySelectorAll('h1').length).toBe(1);
  expect([...main.children].map(e => e.id || e.className.split(' ')[0]))
    .toEqual(['sampul', 'pita', 'cerita', 'meja-putar', 'daftar-menu', 'sajian', 'suasana', 'berdua']);
});
test('data cafe yang kosong tidak dikarang, yang terisi tampil aman', () => {
  expect(pasang().querySelector('.alamat')!.textContent!.match(/Diumumkan menjelang buka/g)!.length).toBe(3);
  const main = pasang({ ...cafe, jam: '08.00 <b>' });
  expect(main.querySelector('.alamat b')).toBeNull();
  expect(main.textContent).toContain('08.00 <b>');
});
test('tombol sajian pilihan membuka item di daftar walau sedang tersaring', () => {
  const main = pasang();
  main.querySelector<HTMLButtonElement>('[data-kategori="minuman"]')!.click();
  const item = main.querySelector<HTMLElement>('#menu-gado-gado')!;
  expect(item.hidden).toBe(true);
  main.querySelector<HTMLButtonElement>('[data-lihat="gado-gado"]')!.click();
  expect(item.hidden).toBe(false);
  expect(document.activeElement).toBe(item);
});
test('tanpa sajian pilihan, bagiannya tidak tampil', () => {
  expect(pasang(cafe, menu.map(m => ({ ...m, pilihan: undefined }))).querySelector('.sajian')).toBeNull();
});
