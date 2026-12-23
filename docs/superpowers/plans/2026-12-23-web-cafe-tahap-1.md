# Web Cafe Tahap 1 (Denah 2D, Cari Meja, Menu, Info) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Web cafe yang sudah bisa dipakai tanpa 3D: beranda, pencari meja di denah dua lantai, menu dengan meja putar, dan info.

**Architecture:** Web statis empat halaman. Semua isi ada di tiga file JSON. Fungsi murni (validasi, filter, putaran) dipisah dari tampilan supaya bisa dites. Denah digambar sebagai SVG dari `denah.json`, file yang sama yang nanti dipakai ruang 3D.

**Tech Stack:** Vite 8, TypeScript 7, Vitest 5 + jsdom 31, `@fontsource-variable/bricolage-grotesque`, `@fontsource-variable/figtree`. Tanpa framework UI.

**Spec:** `docs/superpowers/specs/2026-12-23-web-cafe-design.md`. Koordinat: `docs/superpowers/specs/2026-12-23-denah-final.html`.

## Cakupan

Rencana ini mencakup **tahap 1** dari bagian 11 spec. Tahap 2 sampai 5 (ruang 3D, tur, pembuka, penyesuaian akhir) mendapat rencana sendiri setelah pemilik melihat tahap 1, karena bergantung pada data dan tampilan yang disetujui di sini.

Yang sengaja belum ada di tahap 1: pembuka, kamera tur, dan tombol "Lihat di 3D". Beranda menampilkan denah 2D dan sembilan teks tur. Tampilan ini nanti tetap dipakai sebagai cadangan kalau 3D gagal dimuat.

## Global Constraints

- Semua teks di layar berbahasa Indonesia, lugas, tanpa slogan. Judul beranda hanya nama cafe.
- Nama sementara persis `[nama cafe]`. Status persis `Segera hadir`.
- Data kosong tampil `Belum dihitung` (gizi), `Belum ditentukan` (harga), atau `Diumumkan menjelang buka` (info). Tidak ada angka karangan.
- Item dengan `contoh: true` selalu berlabel `Contoh`.
- Warna: latar `#D5DDDF`, panel `#E9EDEC`, tulisan `#1C2B33`, sekunder `#46575F`, aksen `#17597A`, colokan `#E6A817`, hening `#B3C9D8`, kerja `#DFCEA3`, bilik dan meeting `#C6BBD5`, baca `#DEBDAE`, taman dan teras `#A1BE9C`, kayu `#C4A274`. Tidak ada latar putih murni.
- Judul Bricolage Grotesque, isi Figtree, keduanya dari paket lokal. Tidak ada permintaan ke server luar.
- Lebar minimal 360 px tanpa scroll menyamping. Kontras tulisan minimal 4,5:1. Semua fungsi bisa dipakai lewat keyboard.
- `prefers-reduced-motion` dihormati. Tidak ada suara.
- Tidak ada Three.js di tahap ini.
- Git hanya lokal. Tidak ada push atau pemasangan ke internet.

## Review Focus

1. Tautan yang dibagikan berisi nilai asing (`?orang=99&meja=999&lantai=7`): nilai itu diabaikan dan halaman tetap terbuka normal. Dites di Task 2 dan 5.
2. Meja sedang dipilih lalu filter membuatnya tidak cocok: kartunya tetap terbuka dengan keterangan `Meja ini tidak cocok dengan filter`. Dites di Task 5.
3. Angka gizi `0` berbeda dari kosong: `0` tampil `0 g`, kosong tampil `Belum dihitung`. Dites di Task 6.
4. Nama menu atau cafe berisi `&`, `<`, atau tanda kutip: tampil apa adanya, tidak merusak halaman. Dites di Task 3 dan 6.
5. Nama cafe panjang (30 huruf) di layar 360 px: turun baris, tidak keluar layar. Dicek di Task 4.

## Struktur File

```
package.json, tsconfig.json, vite.config.ts, .gitignore
index.html, meja/index.html, menu/index.html, info/index.html
src/data/{cafe,denah,menu}.json   isi yang bisa diganti pemilik
src/data/tipe.ts                  semua tipe
src/data/index.ts                 ekspor cafe, denah, menu bertipe
src/lib/meja.ts                   nilai turunan dan label meja
src/lib/validasi.ts               pemeriksaan denah
src/lib/filterMeja.ts             filter meja dan alamat halaman
src/lib/menu.ts                   filter dan format menu
src/lib/putar.ts                  hitungan meja putar
src/lib/html.ts                   esc()
src/tampilan/denahSvg.ts          gambar denah
src/tampilan/kerangka.ts          kepala dan kaki halaman
src/tampilan/kartuMeja.ts         kartu detail meja
src/halaman/{beranda,meja,menu,info}.ts
src/gaya/{dasar,denah,meja,menu}.css
public/menu/*.svg                 12 ilustrasi
tests/*.test.ts
```

---

### Task 1: Proyek dan data denah

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`, `src/data/tipe.ts`, `src/data/denah.json`, `src/data/index.ts`, `src/lib/validasi.ts`
- Test: `tests/denah.test.ts`

**Interfaces:**
- Produces:

```ts
export type Zona = 'kerja' | 'hening' | 'bilik' | 'meeting' | 'baca' | 'teras';
export type Sisi = 'atas' | 'bawah' | 'kiri' | 'kanan';
export type Cahaya = 'terang' | 'sedang' | 'lampu';
export interface Kotak { x: number; y: number; w: number; h: number }
export interface Garis { x1: number; y1: number; x2: number; y2: number }
export interface Meja extends Kotak {
  id: number; lantai: 1 | 2; zona: Zona;
  kursi: Partial<Record<Sisi, number>>;
  colokan: number; jenisKursi: string; cahaya: Cahaya;
  tepiTaman: boolean; contoh: boolean;
  pintu?: Sisi;              // hanya bilik
}
export interface Area extends Kotak { jenis: Zona | 'servis' | 'taman' }
export interface Label { teks: string; x: number; y: number; tegak?: boolean }
export interface Lantai {
  nomor: 1 | 2; w: number; h: number;
  area: Area[]; dinding: Garis[]; jendela: Garis[]; label: Label[];
  bar?: Kotak; rak?: Kotak; pintuMasuk?: { x: number; y: number; w: number };
}
export interface Denah { taman: Kotak; tangga: Kotak; lantai: Lantai[]; meja: Meja[] }
// src/data/index.ts
export const denah: Denah;
// src/lib/validasi.ts
export function periksaDenah(d: Denah): string[];   // kosong berarti benar
```

- [ ] **Step 1: Siapkan proyek.** `git init`. Pasang paket di Tech Stack dengan `npm install`. Skrip: `dev`, `build` (`tsc --noEmit && vite build`), `test` (`vitest run`). `vite.config.ts` memakai empat file HTML sebagai masukan dan `environment: 'jsdom'` untuk tes. `.gitignore`: `node_modules`, `dist`, `.superpowers`, `*.mp4`, `*.zip`.

- [ ] **Step 2: Tulis tes yang gagal**

```ts
const jumlah = (l: number, z: string) => denah.meja
  .filter(m => m.lantai === l && m.zona === z)
  .reduce((a, m) => a + Object.values(m.kursi).reduce((x, y) => x + y, 0), 0);

test('jumlah kursi sama dengan spec bagian 4', () => {
  expect([jumlah(1,'kerja'), jumlah(1,'hening'), jumlah(1,'meeting'), jumlah(1,'bilik')]).toEqual([23, 6, 6, 3]);
  expect([jumlah(2,'hening'), jumlah(2,'baca'), jumlah(2,'teras'), jumlah(2,'bilik')]).toEqual([32, 4, 4, 2]);
});
test('nomor meja mengikuti sketsa', () => {
  expect(denah.meja.filter(m => m.lantai === 1).map(m => m.id)).toEqual(Array.from({ length: 22 }, (_, i) => 101 + i));
  expect(denah.meja.filter(m => m.lantai === 2).map(m => m.id)).toEqual(Array.from({ length: 34 }, (_, i) => 201 + i));
});
test('meja tepi taman', () => {
  expect(denah.meja.filter(m => m.tepiTaman).map(m => m.id)).toEqual([117, 217, 218]);
});
test('denah asli lolos pemeriksaan', () => expect(periksaDenah(denah)).toEqual([]));
test('kesalahan terdeteksi', () => {
  const ubah = (f: (d: Denah) => void) => { const d = structuredClone(denah); f(d); return periksaDenah(d).join('\n'); };
  expect(ubah(d => { d.meja[1].id = 101; })).toContain('Nomor 101 dipakai lebih dari sekali');
  expect(ubah(d => { d.meja.find(m => m.id === 105)!.x = 0.5; })).toContain('Meja 104 bertumpuk dengan meja 105');
  expect(ubah(d => { d.meja.find(m => m.id === 112)!.x = 17.8; })).toContain('Meja 112 keluar dari lantai 1');
});
```

- [ ] **Step 3: Jalankan** `npm test`. Harus gagal karena `denah` belum ada.

- [ ] **Step 4: Buat `denah.json`** dengan mengubah objek `L`, `G`, dan `ST` dari sketsa memakai skrip sekali pakai di luar proyek. Urutan per lantai: bilik dulu, lalu isi `d` sesuai urutannya. Pemetaan:
  - Zona: `quiet`→`hening`, `work`→`kerja`, `meet`→`meeting`, `read`→`baca`, `teras`→`teras`. Area `bar`→`servis`, `garden`→`teras`, zona lain sama.
  - Sisi: `t`→`atas`, `b`→`bawah`, `l`→`kiri`, `r`→`kanan`. Bilik: `kursi: { bawah: 1 }`, huruf kelima menjadi `pintu`.
  - `colokan`: 2 × jumlah kursi, teras 0.
  - `jenisKursi`: baca `Kursi santai`, teras `Kursi luar ruang`, lainnya `Kursi kerja dengan sandaran`.
  - `cahaya`: `terang` untuk `tepiTaman`, teras, dan meja jendela depan (`y` = 12,1); `lampu` untuk bilik dan meeting; lainnya `sedang`.
  - Semua `contoh: true`.

- [ ] **Step 5: Implementasikan `periksaDenah`.** Periksa nomor ganda, meja dan kursi keluar lantai, serta tumpukan antar meja, kursi, taman, tangga, dan bar di lantai yang sama. Kursi berukuran 0,44 m dengan pusat 0,33 m dari sisi meja, tersebar rata di sisi itu. Bilik diperiksa sebagai satu kotak tanpa kursi. Toleransi 1e-6 m supaya benda yang bersentuhan tidak dianggap bertumpuk. Pesan persis seperti di tes, dengan nomor kecil disebut dulu.

- [ ] **Step 6: Jalankan** `npm test`. Semua lolos.
- [ ] **Step 7: Commit** `feat: proyek dan data denah dua lantai`

---

### Task 2: Nilai turunan dan filter meja

**Files:**
- Create: `src/lib/meja.ts`, `src/lib/filterMeja.ts`
- Test: `tests/filterMeja.test.ts`

**Interfaces:**
- Consumes: `Meja`, `Zona`, `denah` (Task 1)
- Produces:

```ts
// meja.ts
export const NAMA_ZONA: Record<Zona, string>; // Kerja biasa, Hening, Bilik telepon, Ruang meeting, Pojok baca, Teras
export const ATURAN_MEETING: Record<Zona, string>;
export function jumlahKursi(m: Meja): number;
export function bolehMeeting(m: Meja): boolean;   // bukan hening dan bukan baca
export function tanpaTangga(m: Meja): boolean;    // lantai 1
export function ukuranMeja(m: Meja): string;      // sisi panjang dulu: "130 × 70 cm", bilik: "Bilik 160 × 150 cm"
// filterMeja.ts
export type Syarat =
  | { kunci: 'orang'; nilai: '1' | '2' | '3-4' | '5-6' }
  | { kunci: 'zona'; nilai: Zona }
  | { kunci: 'meeting' | 'taman' | 'tanpatangga' | 'colokan'; nilai: '1' };
export type Filter = Syarat[];                    // urutan = urutan dipasang
export function pasang(f: Filter, s: Syarat): Filter;      // kunci sama diganti dan pindah ke akhir
export function lepas(f: Filter, kunci: Syarat['kunci']): Filter;
export function cocok(m: Meja, f: Filter): boolean;
export interface Keadaan { filter: Filter; lantai: 1 | 2; meja: number | null }
export function bacaAlamat(search: string, d: Denah): Keadaan;
export function tulisAlamat(k: Keadaan): string;  // "" atau "?orang=1&zona=hening&lantai=2"
```

`ATURAN_MEETING`: hening dan baca `Tidak, pindah ke bilik`; kerja dan teras `Boleh, suara pelan`; bilik dan meeting `Boleh, pintu ditutup`.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
const id = (f: Filter) => denah.meja.filter(m => cocok(m, f)).map(m => m.id);
test('jumlah orang memakai batas atas kelompok', () => {
  expect(id([{ kunci: 'orang', nilai: '5-6' }])).toEqual([110, 116]);
  expect(id([{ kunci: 'orang', nilai: '3-4' }])).toEqual([110, 116]);
  expect(id([{ kunci: 'orang', nilai: '2' }])).toEqual([110, 116, 117, 118, 119, 217, 218, 231, 232, 233, 234]);
});
test('ruang meeting tidak ditawarkan untuk satu orang', () =>
  expect(id([{ kunci: 'orang', nilai: '1' }])).not.toContain(110));
test('gabungan filter', () => {
  expect(id([{ kunci: 'zona', nilai: 'hening' }, { kunci: 'tanpatangga', nilai: '1' }])).toEqual([104,105,106,107,108,109]);
  expect(id([{ kunci: 'taman', nilai: '1' }, { kunci: 'meeting', nilai: '1' }])).toEqual([117]);
  expect(id([{ kunci: 'zona', nilai: 'teras' }, { kunci: 'colokan', nilai: '1' }])).toEqual([]);
});
test('memasang ulang memindah syarat ke akhir', () => {
  const f = pasang([{ kunci: 'orang', nilai: '1' }, { kunci: 'taman', nilai: '1' }], { kunci: 'orang', nilai: '2' });
  expect(f).toEqual([{ kunci: 'taman', nilai: '1' }, { kunci: 'orang', nilai: '2' }]);
});
test('alamat bolak-balik sama', () => {
  const a = '?zona=hening&orang=1&lantai=2&meja=203';
  expect(tulisAlamat(bacaAlamat(a, denah))).toBe(a);
});
test('nilai asing di alamat diabaikan', () =>
  expect(bacaAlamat('?orang=99&zona=dapur&meja=999&lantai=7&x=1', denah)).toEqual({ filter: [], lantai: 1, meja: null }));
test('meja menentukan lantai', () => expect(bacaAlamat('?meja=203', denah).lantai).toBe(2));
test('ukuran', () => {
  const m = (n: number) => denah.meja.find(x => x.id === n)!;
  expect(ukuranMeja(m(108))).toBe('120 × 70 cm');
  expect(ukuranMeja(m(101))).toBe('Bilik 160 × 150 cm');
});
```

- [ ] **Step 2: Jalankan** `npm test`. Tes baru gagal.
- [ ] **Step 3: Implementasikan** kedua file. `lantai` ditulis di alamat hanya kalau bukan 1. Urutan di alamat: filter, lantai, meja.
- [ ] **Step 4: Jalankan** `npm test`. Semua lolos.
- [ ] **Step 5: Commit** `feat: filter meja dan alamat yang bisa dibagikan`

---

### Task 3: Gambar denah 2D

**Files:**
- Create: `src/lib/html.ts`, `src/tampilan/denahSvg.ts`, `src/gaya/denah.css`
- Test: `tests/denahSvg.test.ts`

**Interfaces:**
- Consumes: `Denah`, `denah`, `NAMA_ZONA`, `jumlahKursi`
- Produces:

```ts
export function esc(s: string): string;           // & < > " '
export interface OpsiDenah { cocok?: Set<number>; terpilih?: number | null; bisaKlik?: boolean }
export function denahSvg(d: Denah, lantai: 1 | 2, o?: OpsiDenah): string;
```

Tiap meja menjadi `<g data-meja="104" class="meja">`. Kelas tambahan: `redup` kalau `cocok` diisi dan meja tidak termasuk, `terpilih` kalau dipilih. Dengan `bisaKlik`, meja mendapat `role="button"`, `tabindex="0"`, `aria-pressed`, dan `aria-label="Meja 104, Hening, 1 kursi"`.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
const gambar = (l: 1 | 2, o = {}) => { document.body.innerHTML = denahSvg(denah, l, o); return document.body; };
test('semua meja lantai itu tergambar', () => {
  expect(gambar(1).querySelectorAll('[data-meja]').length).toBe(22);
  expect(gambar(2).querySelectorAll('[data-meja]').length).toBe(34);
});
test('meja tidak cocok meredup', () => {
  const b = gambar(1, { cocok: new Set([104]) });
  expect(b.querySelector('[data-meja="104"]')!.classList.contains('redup')).toBe(false);
  expect(b.querySelectorAll('.redup').length).toBe(21);
});
test('meja bisa dipakai lewat keyboard', () => {
  const m = gambar(1, { bisaKlik: true }).querySelector('[data-meja="104"]')!;
  expect(m.getAttribute('tabindex')).toBe('0');
  expect(m.getAttribute('aria-label')).toBe('Meja 104, Hening, 1 kursi');
});
test('teras tanpa titik colokan', () =>
  expect(gambar(2).querySelectorAll('[data-meja="233"] .colokan').length).toBe(0));
test('label aman', () => {
  const d = structuredClone(denah); d.lantai[0].label[0].teks = 'A & <b>B</b>';
  document.body.innerHTML = denahSvg(d, 1);
  expect(document.querySelector('text b')).toBeNull();
  expect(document.body.textContent).toContain('A & <b>B</b>');
});
```

- [ ] **Step 2: Jalankan** `npm test`. Tes baru gagal.
- [ ] **Step 3: Implementasikan.** Ikuti gambar sketsa: 1 satuan SVG = 1 meter, urutan area, taman, bar dan rak, meja, tangga, dinding, jendela, pintu, label. Lantai 2 menggambar bukaan taman dengan warna panel. Meja terpilih memakai warna aksen dan garis tebal, meja redup `opacity: .3`. Warna lewat variabel CSS.
- [ ] **Step 4: Jalankan** `npm test`. Semua lolos.
- [ ] **Step 5: Commit** `feat: gambar denah 2D`

---

### Task 4: Kerangka, gaya, Beranda, dan Info

**Files:**
- Create: `src/data/cafe.json`, `src/tampilan/kerangka.ts`, `src/gaya/dasar.css`, `src/halaman/beranda.ts`, `src/halaman/info.ts`, empat file HTML
- Modify: `src/data/tipe.ts`, `src/data/index.ts`
- Test: `tests/halaman.test.ts`

**Interfaces:**
- Produces:

```ts
export interface Cafe {
  nama: string; penjelas: string; status: string;
  jam: string | null; alamat: string | null; kontak: string | null;
  media: { nama: string; url: string }[];
}
export const cafe: Cafe;                                     // src/data/index.ts
export type Halaman = 'beranda' | 'meja' | 'menu' | 'info';
export function pasangKerangka(aktif: Halaman, c: Cafe): HTMLElement;  // mengembalikan <main>
export function isiBeranda(main: HTMLElement, c: Cafe, d: Denah): void;
export function isiInfo(main: HTMLElement, c: Cafe): void;
```

Navigasi: nama cafe (`/`), Tur (`/#tur`), Cari meja (`/meja/`), Menu (`/menu/`), Info (`/info/`), lalu label status. Ada tautan "Langsung ke isi" untuk keyboard. Di bawah 640 px navigasi menjadi baris yang turun, tanpa menu tersembunyi.

Kalimat penjelas persis: `Cafe untuk nugas dan kerja, dengan area hening dan colokan di tiap meja kerja.`

Teks tur, persis:

| Judul | Isi |
|---|---|
| Pintu masuk | Begitu masuk, taman tengah langsung terlihat. Bar ada di kiri, meja kerja di kanan. |
| Bar dan dapur terbuka | Makanan disiapkan di dapur yang bisa kamu lihat dari bar. |
| Kerja biasa | Ada meja sendiri, meja berdua, dan meja bersama untuk delapan orang. Setiap kursi punya dua colokan. |
| Taman | Taman berkaca di tengah membawa cahaya ke dua lantai. |
| Meeting dan bilik | Satu ruang meeting untuk enam orang dan tiga bilik telepon di lantai 1. |
| Tangga ke area hening | Lantai 2 khusus untuk fokus. Ruang hening kecil juga ada di lantai 1. |
| Meja tepi taman | Enam kursi di lantai 2 menghadap langsung ke taman. |
| Pojok baca dan teras | Tempat istirahat dari layar, dengan rak buku dan udara luar. |
| Cari tempat dudukmu | Pilih meja sesuai jumlah orang dan cara kamu bekerja. |

- [ ] **Step 1: Tulis tes yang gagal**

```ts
beforeEach(() => { document.body.innerHTML = ''; });
test('judul beranda hanya nama cafe', () => {
  isiBeranda(pasangKerangka('beranda', cafe), cafe, denah);
  expect(document.querySelector('h1')!.textContent).toBe('[nama cafe]');
  expect(document.querySelectorAll('#tur li').length).toBe(9);
  expect(document.body.textContent).toContain('Denah konsep');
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
```

- [ ] **Step 2: Jalankan** `npm test`. Tes baru gagal.
- [ ] **Step 3: Implementasikan.** Beranda: nama besar, penjelas, tombol "Cari meja" dan "Lihat menu", denah kedua lantai dengan label "Denah konsep", lalu tur. Info: cerita singkat dari spec bagian 1, tabel aturan zona dari `ATURAN_MEETING`, fasilitas, jam, alamat, kontak, dan tiga pertanyaan umum: "Sudah buka?", "Boleh meeting online?", "Ada area hening tanpa tangga?".
- [ ] **Step 4: Jalankan** `npm test` dan `npm run build`. Keduanya berhasil.
- [ ] **Step 5: Lihat di browser** lewat `npm run dev` pada lebar 360 dan 1280. Tidak ada scroll menyamping. Ubah sementara nama menjadi `Ruang Kerja dan Dapur Nusantara`: nama turun baris dan tidak keluar layar. Kembalikan ke `[nama cafe]`.
- [ ] **Step 6: Commit** `feat: kerangka, beranda, dan info`

---

### Task 5: Halaman Cari meja

**Files:**
- Create: `src/tampilan/kartuMeja.ts`, `src/halaman/meja.ts`, `src/gaya/meja.css`
- Test: `tests/halamanMeja.test.ts`

**Interfaces:**
- Consumes: semua dari Task 2, `denahSvg` (Task 3), `pasangKerangka` (Task 4)
- Produces: `kartuMeja(m: Meja, cocok: boolean): string` dan `isiMeja(main: HTMLElement, d: Denah): void`

- [ ] **Step 1: Tulis tes yang gagal**

```ts
const buka = (cari = '') => { document.body.innerHTML = '<main></main>'; history.replaceState(null, '', '/meja/' + cari); isiMeja(document.querySelector('main')!, denah); };
const teks = () => document.body.textContent!;
const klik = (s: string) => (document.querySelector(s) as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));

test('jumlah hasil per lantai', () => {
  buka('?zona=hening');
  expect(document.querySelector('[data-lantai="1"]')!.textContent).toBe('Lantai 1 (6 meja)');
  expect(document.querySelector('[data-lantai="2"]')!.textContent).toBe('Lantai 2 (28 meja)');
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
```

- [ ] **Step 2: Jalankan** `npm test`. Tes baru gagal.
- [ ] **Step 3: Implementasikan.** Filter memakai tombol dengan `aria-pressed`; menekan tombol aktif melepasnya. Daftar `#daftar` berisi hasil di kedua lantai, dan mengklik item memindah lantai serta memilih meja. Enter dan Spasi memilih meja di denah. Setelah gambar diperbarui, fokus kembali ke meja atau tombol yang sama. Alamat diperbarui dengan `history.replaceState`. Jumlah hasil dibacakan lewat `aria-live="polite"`. Kartu berisi nomor, zona, kursi, colokan (`Tidak ada` untuk teras), ukuran, jenis kursi, cahaya, aturan meeting, dan label Contoh. Di HP kartu muncul di bawah denah dan digulir ke tampilan.
- [ ] **Step 4: Jalankan** `npm test`. Semua lolos.
- [ ] **Step 5: Lihat di browser** pada 360 dan 1280: pilih meja dengan klik dan keyboard, coba setiap filter. Pada 360 px denah boleh digeser di dalam bingkainya supaya meja minimal selebar 24 px, tapi halaman tidak ikut bergeser.
- [ ] **Step 6: Commit** `feat: halaman cari meja`

---

### Task 6: Data dan daftar menu

**Files:**
- Create: `src/data/menu.json`, `src/lib/menu.ts`, `src/halaman/menu.ts`, `src/gaya/menu.css`, 12 file `public/menu/<id>.svg`
- Modify: `src/data/tipe.ts`, `src/data/index.ts`
- Test: `tests/menu.test.ts`

**Interfaces:**
- Produces:

```ts
export interface ItemMenu {
  id: string; jenis: 'makanan' | 'minuman'; nama: string; gambar: string;
  bahan: string[]; alergen: string[]; vegetarian: boolean; tanpaGulaTambahan: boolean;
  harga: number | null; kalori: number | null; protein: number | null;
  gula: number | null; kafein: number | null; contoh: boolean;
}
export const menu: ItemMenu[];
export type SaringMenu = 'protein' | 'gula' | 'kafein' | 'vegetarian';
export const BATAS_PROTEIN = 20;                                   // gram per porsi
export function saringMenu(m: ItemMenu[], s: Set<SaringMenu>): ItemMenu[];
export function bisaDisaring(m: ItemMenu[], s: SaringMenu): boolean; // false kalau semua datanya kosong
export function tampilGizi(n: number | null, satuan: 'g' | 'kkal' | 'mg'): string;
export function tampilHarga(n: number | null): string;             // "Rp25.000"
export function isiMenu(main: HTMLElement, m: ItemMenu[]): void;
```

Isi contoh. Harga dan semua angka gizi `null`, kecuali kafein `0` pada minuman bertanda *.

| id | Nama | Bahan | Alergen | Veg |
|---|---|---|---|---|
| nasi-ayam-panggang | Nasi ayam panggang | nasi merah, ayam, buncis, wortel, telur | telur | tidak |
| ikan-sambal-matah | Ikan kembung sambal matah | nasi merah, ikan kembung, sambal matah, timun | ikan | tidak |
| gado-gado | Gado-gado telur | kol, kacang panjang, tahu, tempe, telur, bumbu kacang | kacang tanah, kedelai, telur | ya |
| sup-ayam-jagung | Sup ayam jagung | ayam, jagung, wortel, seledri | - | tidak |
| roti-telur-alpukat | Roti gandum telur alpukat | roti gandum, telur, alpukat, tomat | gluten, telur | ya |
| oat-pisang | Oat pisang kacang | oat, pisang, susu, kacang tanah | gluten, susu, kacang tanah | ya |
| kopi-susu | Kopi susu tanpa gula | kopi, susu | susu | ya |
| kopi-hitam | Kopi hitam | kopi, air | - | ya |
| teh-hijau | Teh hijau | teh hijau, air | - | ya |
| jus-jambu* | Jus jambu | jambu biji merah, air | - | ya |
| susu-kedelai-jahe* | Susu kedelai jahe | kedelai, jahe, air | kedelai | ya |
| air-lemon-timun* | Air lemon timun | air, lemon, timun | - | ya |

`tanpaGulaTambahan`: benar untuk semua minuman, salah untuk semua makanan sampai resepnya pasti.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
const contoh = (u: Partial<ItemMenu>): ItemMenu => ({ ...menu[0], ...u });
test('6 makanan dan 6 minuman, semuanya contoh', () => {
  expect(menu.filter(m => m.jenis === 'makanan').length).toBe(6);
  expect(menu.filter(m => m.jenis === 'minuman').length).toBe(6);
  expect(menu.every(m => m.contoh && m.harga === null && m.protein === null)).toBe(true);
});
test('nol berbeda dari kosong', () => {
  expect(tampilGizi(0, 'g')).toBe('0 g');
  expect(tampilGizi(null, 'g')).toBe('Belum dihitung');
  expect(tampilHarga(null)).toBe('Belum ditentukan');
  expect(tampilHarga(25000)).toBe('Rp25.000');
});
test('filter hanya memakai data yang terisi', () => {
  const a = contoh({ id: 'a', protein: 20 }), b = contoh({ id: 'b', protein: 19 }), c = contoh({ id: 'c', protein: null });
  expect(saringMenu([a, b, c], new Set(['protein'])).map(m => m.id)).toEqual(['a']);
  expect(saringMenu(menu, new Set(['kafein'])).map(m => m.id)).toEqual(['jus-jambu', 'susu-kedelai-jahe', 'air-lemon-timun']);
  expect(bisaDisaring(menu, 'protein')).toBe(false);
});
test('filter tanpa data dimatikan dengan alasan', () => {
  document.body.innerHTML = '<main></main>'; isiMenu(document.querySelector('main')!, menu);
  expect((document.querySelector('[data-saring="protein"]') as HTMLButtonElement).disabled).toBe(true);
  expect(document.body.textContent).toContain('Filter protein aktif setelah gizinya dihitung');
});
test('nama aneh aman', () => {
  document.body.innerHTML = '<main></main>'; isiMenu(document.querySelector('main')!, [contoh({ nama: 'Kopi & <i>Roti</i> "pagi"' })]);
  expect(document.querySelector('#daftar-menu i')).toBeNull();
  expect(document.body.textContent).toContain('Kopi & <i>Roti</i> "pagi"');
});
test('setiap gambar ada', () => menu.forEach(m => expect(existsSync('public' + m.gambar)).toBe(true)));
```

- [ ] **Step 2: Jalankan** `npm test`. Tes baru gagal.
- [ ] **Step 3: Implementasikan** data, fungsi, dan daftar `#daftar-menu` dengan dua kelompok. Kafein hanya tampil di minuman. Kalau alergen kosong, tulis `Belum ada yang tercatat`, bukan "bebas alergen". Kalau hasil saringan kosong, tulis `Tidak ada menu yang cocok` dengan tombol `Hapus filter`.
- [ ] **Step 4: Gambar 12 ilustrasi SVG** 400 × 400, latar transparan, tampak lurus dari atas: piring atau mangkuk untuk makanan, bibir gelas untuk minuman. Semua bahan utama yang terlihat harus muncul dan cocok dengan namanya.
- [ ] **Step 5: Jalankan** `npm test`, lalu lihat ke-12 gambar di browser. Setiap makanan bisa dikenali.
- [ ] **Step 6: Commit** `feat: data dan daftar menu`

---

### Task 7: Meja putar

**Files:**
- Create: `src/lib/putar.ts`, `src/tampilan/mejaPutar.ts`, `tests/siapkan.ts`
- Modify: `src/halaman/menu.ts`, `src/gaya/menu.css`, `vite.config.ts`
- Test: `tests/putar.test.ts`

**Interfaces:**
- Consumes: `ItemMenu`, `tampilGizi`, `tampilHarga`, `esc`
- Produces:

```ts
export function indeksDariProgres(p: number, n: number): number;  // p dibatasi 0..1
export function progresDariIndeks(i: number, n: number): number;  // n = 1 menghasilkan 0
export function sudutMeja(p: number, n: number): number;          // derajat
export function sudutPiring(i: number, n: number): number;        // posisi awal piring
export function pasangMejaPutar(wadah: HTMLElement, makanan: ItemMenu[]): void;
```

**Cara kerja:** posisi scroll adalah satu-satunya sumber keadaan. Bagian ini setinggi `100svh + (n - 1) × 45svh` dengan isi `position: sticky`. Scroll halaman tetap scroll biasa dan tidak dicegat. Tombol panah, klik piring, dan geseran memindah posisi scroll ke piring tujuan. Geser mendatar minimal 40 px pindah satu piring; geser tegak tetap menggulir halaman (`touch-action: pan-y`).

Dengan `prefers-reduced-motion`, bagian ini setinggi isinya, tidak sticky, dan tombol langsung mengganti piring.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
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
  document.body.innerHTML = '<div></div>';
  pasangMejaPutar(document.querySelector('div')!, menu.filter(m => m.jenis === 'makanan'));
  expect(document.querySelectorAll('.piring').length).toBe(6);
  expect(document.querySelector('.putar-teks')!.textContent).toContain('Nasi ayam panggang');
  expect((document.querySelector('[data-arah="mundur"]') as HTMLButtonElement).disabled).toBe(true);
  expect(document.querySelector('a[href="#daftar-menu"]')!.textContent).toBe('Lihat semua menu');
});
test('tanpa gerakan, tombol langsung mengganti piring', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {} }));
  document.body.innerHTML = '<div></div>';
  pasangMejaPutar(document.querySelector('div')!, menu.filter(m => m.jenis === 'makanan'));
  (document.querySelector('[data-arah="maju"]') as HTMLElement).click();
  expect(document.querySelector('.putar-teks')!.textContent).toContain('Ikan kembung sambal matah');
});
```

Tambahkan `matchMedia` tiruan (`matches: false`) di `tests/siapkan.ts` dan daftarkan sebagai `setupFiles` di `vite.config.ts`, karena jsdom tidak memilikinya dan tes Task 6 ikut memuat meja putar. Panggil `vi.unstubAllGlobals()` setelah tes tanpa gerakan.

- [ ] **Step 2: Jalankan** `npm test`. Tes baru gagal.
- [ ] **Step 3: Implementasikan.** Meja memakai `transform: rotate()`, dan tiap piring diputar balik supaya gambarnya tetap tegak. Posisi depan: sisi kiri meja di layar lebar, sisi bawah di HP. Di layar lebar meja terpotong di tepi kanan dan teks di kiri; di HP setengah meja di atas dan teks di bawah. Teks berganti saat indeks berubah, dengan `aria-live="polite"`. Klik piring depan menuju item yang sama di `#daftar-menu`. Pembaruan scroll lewat `requestAnimationFrame`.
- [ ] **Step 4: Jalankan** `npm test`. Semua lolos.
- [ ] **Step 5: Lihat di browser** pada 360 dan 1280. Scroll, tombol, geser, dan keyboard semuanya menampilkan teks yang cocok dengan piring depan. Scroll bisa keluar dari bagian ini ke atas dan bawah. Ulangi dengan mode gerakan dikurangi.
- [ ] **Step 6: Commit** `feat: meja putar di halaman menu`

---

### Task 8: Pemeriksaan tahap 1

**Files:**
- Create: `README.md`
- Modify: file mana pun yang perlu diperbaiki

- [ ] **Step 1: Jalankan** `npm test` dan `npm run build`. Keduanya berhasil tanpa peringatan tipe.
- [ ] **Step 2: Buka hasil build** dengan `npm run preview`. Periksa keempat halaman pada 360 × 800, 768 × 1024, dan 1280 × 800: tidak ada galat di konsol, tidak ada scroll menyamping, dan tidak ada permintaan ke server luar.
- [ ] **Step 3: Ukur kecepatan** dengan jaringan 4G tiruan. Isi utama tiap halaman terbaca di bawah 2,5 detik. Catat angkanya.
- [ ] **Step 4: Periksa akses.** Selesaikan alur "cari meja hening untuk satu orang" hanya dengan keyboard. Hitung kontras semua pasangan warna tulisan, minimal 4,5:1.
- [ ] **Step 5: Tulis `README.md`** berbahasa Indonesia: cara menjalankan web, cara mengganti nama cafe, meja, menu, dan foto, serta daftar data contoh yang wajib diganti sebelum buka.
- [ ] **Step 6: Commit** `docs: cara memakai dan mengganti isi web`
- [ ] **Step 7: Tunjukkan ke pemilik** dan tunggu persetujuannya sebelum menulis rencana tahap 2 (ruang 3D).
