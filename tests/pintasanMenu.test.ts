import { afterEach, expect, test, vi } from 'vitest';
import { cafe, denah, menu } from '../src/data';
import { isiMenu } from '../src/halaman/menu';
import { bagianMenu } from '../src/halaman/menuCerita';
import { pasangPintasan } from '../src/tampilan/pintasanMenu';

afterEach(() => vi.unstubAllGlobals());

test('tombol daftar menu hanya tampil saat daftar dan tombol sejenis tidak kelihatan', () => {
  let lapor!: (c: { target: Element; isIntersecting: boolean }[]) => void;
  const diamati: Element[] = [];
  vi.stubGlobal('IntersectionObserver', class { constructor(f: typeof lapor) { lapor = f; } observe(e: Element) { diamati.push(e); } });
  document.body.innerHTML = '<main></main>';
  const main = document.querySelector('main')!;
  isiMenu(main, menu, bagianMenu(cafe, denah, menu));
  pasangPintasan(main);
  const a = document.querySelector<HTMLAnchorElement>('.pintasan')!;
  expect(a.getAttribute('href')).toBe('#daftar-menu');
  expect(diamati.length).toBe(3); // daftar, tombol pembuka, tombol meja putar
  expect(a.hidden).toBe(true);
  lapor(diamati.map(target => ({ target, isIntersecting: false })));
  expect(a.hidden).toBe(false);
  lapor([{ target: main.querySelector('#daftar-menu')!, isIntersecting: true }]);
  expect(a.hidden).toBe(true);
});
