import { afterEach, expect, test, vi } from 'vitest';
import { denah } from '../src/data';
import { isiMeja } from '../src/halaman/meja';

const buka = (cari = '') => { document.body.innerHTML = '<main></main>'; history.replaceState(null, '', '/meja/' + cari); isiMeja(document.querySelector('main')!, denah); };
const teks = () => document.body.textContent!;
const satu = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const klik = (s: string) => satu(s).dispatchEvent(new MouseEvent('click', { bubbles: true }));
const tekan = (s: string, key: string) => {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  satu(s).dispatchEvent(e);
  return e;
};

afterEach(() => vi.restoreAllMocks());

// jsdom tidak menghitung tata letak. Bingkai: 300px mulai x=16; meja ada di titik 900px isi denah (lebar 40px).
function tiruTataLetak() {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (this.classList.contains('bingkai-denah')) return { left: 16, width: 300 } as DOMRect;
    if (this.hasAttribute('data-meja')) return { left: 16 + 900 - (this.closest('.bingkai-denah')!.scrollLeft || 0), width: 40 } as DOMRect;
    return { left: 0, width: 0, top: 0, bottom: 0 } as DOMRect;
  });
}
const TENGAH = 900 + 20 - 150;

test('meja dari daftar digeser ke tengah bingkai', () => {
  tiruTataLetak();
  buka();
  satu('.bingkai-denah').scrollLeft = 200;
  klik('[data-pilih="115"]');
  expect(satu('.bingkai-denah').scrollLeft).toBe(TENGAH);
});
test('meja dari alamat digeser ke tengah bingkai', () => {
  tiruTataLetak();
  buka('?meja=115');
  expect(satu('.bingkai-denah').scrollLeft).toBe(TENGAH);
});
test('meja yang diklik atau ditekan di denah tidak menggeser denah', () => {
  tiruTataLetak();
  buka();
  satu('.bingkai-denah').scrollLeft = 200;
  klik('[data-meja="115"]');
  expect(satu('.bingkai-denah').scrollLeft).toBe(200);
  tekan('[data-meja="114"]', 'Enter');
  expect(satu('.bingkai-denah').scrollLeft).toBe(200);
});
test('denah bisa diperbesar ke meja terpilih lalu dikecilkan lagi', () => {
  tiruTataLetak();
  buka();
  klik('[data-meja="115"]');
  expect(satu('.denah-lantai').classList.contains('diperbesar')).toBe(false);
  klik('#perbesar');
  expect(satu('.denah-lantai').classList.contains('diperbesar')).toBe(true);
  expect(satu('#perbesar').textContent).toBe('Kecilkan denah');
  expect(satu('.bingkai-denah').scrollLeft).toBe(TENGAH);
  klik('#perbesar');
  expect(satu('.denah-lantai').classList.contains('diperbesar')).toBe(false);
  expect(satu('#perbesar').textContent).toBe('Perbesar denah');
});
test('jumlah hasil per lantai', () => {
  buka('?zona=hening');
  expect(document.querySelector('[data-lantai="1"]')!.textContent).toBe('Lantai 1 (6 meja)');
  expect(document.querySelector('[data-lantai="2"]')!.textContent).toBe('Lantai 2 (12 meja)');
});
test('klik meja membuka kartu dan mengubah alamat', () => {
  buka(); klik('[data-meja="104"]');
  expect(document.querySelector('#kartu')!.textContent).toContain('Meja 104');
  expect(document.querySelector('#kartu')!.textContent).toContain('Contoh');
  expect(location.search).toBe('?meja=104');
});
test('tanpa hasil, syarat terakhir bisa dilepas', () => {
  buka('?zona=teras&colokan=1');
  expect(teks()).toContain('Belum ada meja yang pas');
  klik('#lepas-terakhir');
  expect(location.search).toBe('?zona=teras');
  expect(teks()).not.toContain('Belum ada meja yang pas');
});
test('meja terpilih yang tidak cocok diberi keterangan', () => {
  buka('?zona=kerja&meja=104');
  expect(document.querySelector('#kartu')!.textContent).toContain('Meja ini tidak cocok dengan filter');
});
test('alamat asing tetap terbuka', () => { buka('?orang=99&meja=999&lantai=7'); expect(document.querySelectorAll('[data-meja]').length).toBeGreaterThan(0); });
test('daftar hasil sama dengan filter', () => { buka('?taman=1&meeting=1'); expect(document.querySelectorAll('#daftar li').length).toBe(1); });

test('tombol filter dipasang lalu dilepas', () => {
  buka();
  const tombol = satu('[data-kunci="zona"][data-nilai="hening"]');
  klik('[data-kunci="zona"][data-nilai="hening"]');
  expect(tombol.getAttribute('aria-pressed')).toBe('true');
  expect(location.search).toBe('?zona=hening');
  expect(document.querySelectorAll('.meja.redup').length).toBeGreaterThan(0);
  klik('[data-kunci="zona"][data-nilai="hening"]');
  expect(tombol.getAttribute('aria-pressed')).toBe('false');
  expect(location.search).toBe('');
});
test('tanpa filter tidak ada yang diredupkan dan jumlahnya semua meja', () => {
  buka();
  expect(document.querySelector('.redup')).toBeNull();
  expect(document.querySelectorAll('#daftar li').length).toBe(denah.meja.length);
  const lantai1 = denah.meja.filter(m => m.lantai === 1).length;
  expect(satu('[data-lantai="1"]').textContent).toBe(`Lantai 1 (${lantai1} meja)`);
  expect(satu('#kartu').textContent).toBe('Pilih meja di denah atau di daftar.');
});
test('jumlah hasil dibacakan', () => {
  buka('?zona=hening');
  expect(satu('[aria-live="polite"]').textContent).toBe('18 meja cocok: 6 di lantai 1, 12 di lantai 2.');
});
test('Enter dan Spasi memilih meja, fokus tetap di meja itu', () => {
  buka();
  for (const [id, key] of [['104', 'Enter'], ['105', ' ']]) {
    satu<SVGElement>(`[data-meja="${id}"]`).focus();
    expect(tekan(`[data-meja="${id}"]`, key).defaultPrevented).toBe(true);
    expect(location.search).toBe(`?meja=${id}`);
    expect(document.activeElement).toBe(satu(`[data-meja="${id}"]`));
  }
});
test('cincin fokus digambar di lapisan paling atas', () => {
  buka();
  satu<SVGElement>('[data-meja="104"]').focus();
  const atas = satu('svg.denah > :last-child');
  const asli = satu('[data-meja="104"] .cincin');
  expect(atas.classList.contains('cincin-atas')).toBe(true);
  for (const a of ['x', 'y', 'width', 'height']) expect(atas.getAttribute(a)).toBe(asli.getAttribute(a));
});
test('item daftar memindah lantai dan memilih meja', () => {
  buka();
  satu('[data-pilih="201"]').focus();
  klik('[data-pilih="201"]');
  expect(location.search).toBe('?lantai=2&meja=201');
  expect(satu('[data-lantai="2"]').getAttribute('aria-pressed')).toBe('true');
  expect(satu('[data-meja="201"]').getAttribute('aria-pressed')).toBe('true');
  expect(document.activeElement).toBe(satu('[data-pilih="201"]'));
});
test('pindah lantai melepas meja dari lantai lain', () => {
  buka('?meja=104');
  klik('[data-lantai="2"]');
  expect(location.search).toBe('?lantai=2');
  expect(satu('#kartu').textContent).toBe('Pilih meja di denah atau di daftar.');
  expect(satu('.bingkai-denah').getAttribute('aria-label')).toBe('Geser denah lantai 2');
});
test('posisi geser denah tetap setelah digambar ulang', () => {
  buka();
  // Seperti peramban: posisi geser hilang saat isi bingkai diganti.
  const bingkai = satu('.bingkai-denah');
  const isi = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML')!;
  let geser = 0;
  Object.defineProperty(bingkai, 'scrollLeft', { get: () => geser, set: (v: number) => { geser = v; } });
  Object.defineProperty(bingkai, 'innerHTML', { set(v: string) { isi.set!.call(this, v); geser = 0; } });
  bingkai.scrollLeft = 200;
  klik('[data-meja="104"]');
  expect(bingkai.scrollLeft).toBe(200);
});
test('fokus pindah ke filter yang dilepas', () => {
  buka('?zona=teras&colokan=1');
  expect(satu('#lepas-terakhir').textContent).toBe('Lepas "Ada colokan"');
  klik('#lepas-terakhir');
  expect(document.activeElement).toBe(satu('[data-kunci="colokan"]'));
});
test('kartu meja teras menyebut colokan tidak ada', () => {
  const teras = denah.meja.find(m => m.zona === 'teras')!;
  buka(`?meja=${teras.id}`);
  expect(satu('#kartu').textContent).toContain('ColokanTidak ada');
});
test('masih kosong: fokus pindah ke tombol lepas berikutnya', () => {
  buka('?zona=teras&colokan=1&taman=1');
  klik('#lepas-terakhir');
  expect(location.search).toBe('?zona=teras&colokan=1');
  expect(document.activeElement).toBe(satu('#lepas-terakhir'));
});
