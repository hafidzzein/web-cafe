import { afterEach, expect, test, vi } from 'vitest';
import { menu } from '../src/data';
import { isiMenu } from '../src/halaman/menu';
import { indeksDariProgres, progresDariIndeks, sudutMeja, sudutPiring } from '../src/lib/putar';
import { pasangMejaPutar } from '../src/tampilan/mejaPutar';

afterEach(() => vi.unstubAllGlobals());

const makanan = menu.filter(m => m.jenis === 'makanan').slice(0, 6); // isi meja putar
const satu = <T extends Element = HTMLButtonElement>(s: string) => document.querySelector<T & HTMLElement>(s)!;
const teks = () => satu<HTMLElement>('.putar-teks').textContent!;
const tanpaGerakan = () => vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {} }));

function pasang() {
  document.body.innerHTML = '<div></div>';
  pasangMejaPutar(satu<HTMLElement>('div'), makanan);
}
function seret(dx: number, dy = 0) {
  const panggung = satu<HTMLElement>('.putar-panggung');
  const kirim = (jenis: string, x: number, y: number) =>
    panggung.dispatchEvent(new MouseEvent(jenis, { bubbles: true, clientX: x, clientY: y }));
  kirim('pointerdown', 200, 200);
  kirim('pointerup', 200 + dx, 200 + dy);
}

test('progres dan indeks', () => {
  expect([0, .09, .11, .5, 1].map(p => indeksDariProgres(p, 6))).toEqual([0, 0, 1, 3, 5]);
  expect([-1, 2].map(p => indeksDariProgres(p, 6))).toEqual([0, 5]);
  for (let i = 0; i < 6; i++) expect(indeksDariProgres(progresDariIndeks(i, 6), 6)).toBe(i);
  expect(progresDariIndeks(0, 1)).toBe(0);
});

test('piring terpilih selalu di depan', () => {
  for (let i = 0; i < 6; i++)
    expect((sudutMeja(progresDariIndeks(i, 6), 6) + sudutPiring(i, 6)) % 360).toBeCloseTo(0);
});

test('tampilan', () => {
  pasang();
  expect(document.querySelectorAll('.piring').length).toBe(6);
  expect(teks()).toContain('Nasi ayam panggang');
  expect(satu('[data-arah="mundur"]').getAttribute('aria-disabled')).toBe('true');
  expect(satu('[data-arah="mundur"]').disabled).toBe(false);
  expect(satu('a[href="#daftar-menu"]').textContent).toBe('Lihat semua menu');
  expect([...document.querySelectorAll<HTMLElement>('.piring')].map(p => p.tabIndex)).toEqual([0, -1, -1, -1, -1, -1]);
});

test('tanpa gerakan, tombol langsung mengganti piring', () => {
  tanpaGerakan();
  pasang();
  satu('[data-arah="maju"]').click();
  expect(teks()).toContain('Ikan kembung sambal matah');
});

test('di ujung, fokus tetap di tombol yang ditandai tidak aktif', () => {
  tanpaGerakan();
  pasang();
  const maju = satu('[data-arah="maju"]');
  maju.focus();
  for (let i = 0; i < 6; i++) maju.click(); // satu klik lebih dari yang dibutuhkan
  expect(teks()).toContain(makanan[5].nama);
  expect(maju.getAttribute('aria-disabled')).toBe('true');
  expect(document.activeElement).toBe(maju);
  satu('[data-arah="mundur"]').click();
  expect(maju.getAttribute('aria-disabled')).toBe('false');
});

test('geser mendatar pindah satu piring, geser tegak atau pendek tidak', () => {
  tanpaGerakan();
  pasang();
  seret(-30);
  seret(-50, 90);
  expect(teks()).toContain('Nasi ayam panggang');
  seret(-50);
  expect(teks()).toContain('Ikan kembung sambal matah');
  seret(50);
  expect(teks()).toContain('Nasi ayam panggang');
});

test('klik setelah menggeser diabaikan, klik piring lain menuju piring itu', () => {
  tanpaGerakan();
  pasang();
  const piring = [...document.querySelectorAll<HTMLButtonElement>('.piring')];
  seret(-50);
  piring[3].dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  expect(teks()).toContain('Ikan kembung sambal matah');
  piring[3].click(); // dari keyboard: detail 0
  expect(teks()).toContain(makanan[3].nama);
});

test('dengan gerakan, tombol menggulir ke piring tujuan dan scroll menentukan isi', async () => {
  const gulir = vi.fn();
  vi.stubGlobal('scrollTo', gulir);
  pasang();
  const bagian = satu<HTMLElement>('.putar');
  Object.defineProperty(bagian, 'offsetHeight', { value: 3250 });
  Object.defineProperty(satu('.putar-isi'), 'offsetHeight', { value: 1000 });
  let atas = 0;
  bagian.getBoundingClientRect = () => ({ top: atas }) as DOMRect;
  satu('[data-arah="maju"]').click();
  expect(gulir).toHaveBeenLastCalledWith({ top: 450, behavior: 'smooth' });
  atas = -900;
  window.dispatchEvent(new Event('scroll'));
  await new Promise(r => requestAnimationFrame(r));
  expect(teks()).toContain(makanan[2].nama);
});

test('meja putar memuat paling banyak 6 makanan, daftar memuat semuanya', () => {
  document.body.innerHTML = '<main></main>';
  isiMenu(satu<HTMLElement>('main'), [...menu, { ...makanan[0], id: 'tambahan', nama: 'Makanan tambahan' }]);
  expect(document.querySelectorAll('.piring').length).toBe(6);
  expect(document.querySelectorAll('[data-jenis="makanan"] li').length).toBe(8);
});

test('klik piring depan melepas filter lalu membuka item di daftar', () => {
  document.body.innerHTML = '<main></main>';
  isiMenu(satu<HTMLElement>('main'), menu);
  satu('[data-saring="kafein"]').click();
  satu('[data-kategori="minuman"]').click();
  const item = satu<HTMLElement>('#menu-nasi-ayam-panggang');
  expect(item.hidden).toBe(true);
  satu('.piring').click();
  expect(item.hidden).toBe(false);
  expect(satu('[data-saring="kafein"]').getAttribute('aria-pressed')).toBe('false');
  expect(document.activeElement).toBe(item);
});
