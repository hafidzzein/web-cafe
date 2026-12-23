import { expect, test } from 'vitest';
import { denah } from '../src/data';
import { esc } from '../src/lib/html';
import { denahSvg, type OpsiDenah } from '../src/tampilan/denahSvg';

const gambar = (l: 1 | 2, o: OpsiDenah = {}) => { document.body.innerHTML = denahSvg(denah, l, o); return document.body; };
const meja = (b: HTMLElement, id: number) => b.querySelector(`[data-meja="${id}"]`)!;

test('semua meja lantai itu tergambar', () => {
  expect(gambar(1).querySelectorAll('[data-meja]').length).toBe(16);
  expect(gambar(2).querySelectorAll('[data-meja]').length).toBe(18);
});
test('meja tidak cocok meredup', () => {
  const b = gambar(1, { cocok: new Set([104]) });
  expect(meja(b, 104).classList.contains('redup')).toBe(false);
  expect(b.querySelectorAll('.redup').length).toBe(15);
});
test('meja terpilih ditandai', () => {
  const b = gambar(1, { bisaKlik: true, terpilih: 104 });
  expect(b.querySelectorAll('.terpilih').length).toBe(1);
  expect(meja(b, 104).classList.contains('terpilih')).toBe(true);
  expect(meja(b, 104).getAttribute('aria-pressed')).toBe('true');
  expect(meja(b, 105).getAttribute('aria-pressed')).toBe('false');
});
test('meja bisa dipakai lewat keyboard', () => {
  const m = meja(gambar(1, { bisaKlik: true }), 104);
  expect(m.getAttribute('role')).toBe('button');
  expect(m.getAttribute('tabindex')).toBe('0');
  expect(m.getAttribute('aria-label')).toBe('Meja 104, Hening, 1 kursi');
});
test('tanpa bisaKlik meja bukan tombol', () => {
  const b = gambar(1);
  expect(b.querySelector('[role="button"], [tabindex], [aria-pressed]')).toBeNull();
});
test('gambar punya nama', () => {
  expect(gambar(1).querySelector('svg')!.getAttribute('aria-label')).toBe('Denah lantai 1');
  expect(gambar(2).querySelector('svg')!.getAttribute('aria-label')).toBe('Denah lantai 2');
});
test('titik colokan per posisi duduk di sisi terpanjang', () => {
  const b = gambar(1);
  const titik = (id: number) => meja(b, id).querySelectorAll('.colokan').length;
  expect([titik(101), titik(104), titik(110), titik(113), titik(115)]).toEqual([1, 1, 3, 4, 1]);
});
test('teras tanpa titik colokan', () =>
  expect(gambar(2).querySelectorAll('[data-meja="217"] .colokan').length).toBe(0));
test('kursi bilik ada di dalam bilik', () => {
  const b = gambar(2);
  const kursi = meja(b, 201).querySelectorAll('.kursi');
  expect(kursi.length).toBe(1);
  expect(Number(kursi[0].getAttribute('x'))).toBeGreaterThan(16.4);
  expect(Number(kursi[0].getAttribute('y'))).toBeLessThan(2.8 + 1.5);
});
test('pintu masuk, bar, dan rak hanya di lantai yang punya', () => {
  const ada = (l: 1 | 2) => { const b = gambar(l); return ['.pintu-masuk', '.bar', '.rak'].map(s => b.querySelector(s) !== null); };
  expect(ada(1)).toEqual([true, true, false]);
  expect(ada(2)).toEqual([false, false, true]);
});
test('label aman', () => {
  const d = structuredClone(denah); d.lantai[0].label[0].teks = 'A & <b>B</b>';
  document.body.innerHTML = denahSvg(d, 1);
  expect(document.querySelector('text b')).toBeNull();
  expect(document.body.textContent).toContain('A & <b>B</b>');
});
test('esc mengganti lima karakter', () =>
  expect(esc(`& < > " '`)).toBe('&amp; &lt; &gt; &quot; &#39;'));
test('meja bersofa menampilkan satu sofa, kursi di seberang, dan jalur colokan', () => {
  const m = meja(gambar(1), 113);
  expect(['.sofa', '.kursi', '.jalur-colokan'].map(s => m.querySelectorAll(s).length)).toEqual([1, 4, 1]);
  expect(meja(gambar(1), 104).querySelector('.sofa, .jalur-colokan')).toBeNull();
});
