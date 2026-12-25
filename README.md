# Web cafe

Web empat halaman untuk cafe yang masih direncanakan: Beranda, Cari meja, Menu, dan Info.
Semua isinya masih **data contoh**. Web ini belum dipasang di internet.

## Menjalankan web di komputer

Yang dibutuhkan: [Node.js](https://nodejs.org) versi LTS terbaru (minimal 24.15).

1. Buka terminal di folder proyek ini.
2. Pertama kali saja, ketik `npm install` (butuh internet).
3. Ketik `npm run dev`.
4. Buka alamat yang muncul di terminal, biasanya `http://localhost:5173`.
5. Untuk berhenti, tekan `Ctrl+C` di terminal.

Selama `npm run dev` berjalan, perubahan berkas langsung tampil di peramban.

Halaman lain ada di `/meja/`, `/menu/`, dan `/info/`, misalnya `http://localhost:5173/menu/`.
Garis miring di akhir wajib ditulis.

Untuk melihat versi jadi (yang nanti dipasang di internet):

1. `npm run build` membuat folder `dist`.
2. `npm run preview` menjalankannya, biasanya di `http://localhost:4173`.

Membuka `dist/index.html` dengan klik dua kali tidak akan jalan. Pakai `npm run preview`.

## Sebelum mengubah data

Berkas `.json` peka terhadap tanda baca. Ubah hanya isi di antara tanda kutip atau angkanya,
jangan sampai koma, kurung, atau tanda kutip hilang. Simpan salinan berkas sebelum mengubah.
Setelah mengubah, jalankan `npm run cek`. Perintah ini memeriksa `cafe.json`, `menu.json`, dan
`denah.json`: bagian yang hilang atau salah tulis (misalnya nama zona), nomor kembar, meja yang
bertumpuk, keluar lantai, atau menembus dinding, dan foto menu yang tidak ada. Pesannya menyebut
berkas, item, dan bagian yang salah, misalnya `menu.json, kopi-susu: gula harus angka atau null`.
Kalau pesannya menyebut tanda baca (misalnya `JSON` atau `parse`), periksa koma, kurung, dan tanda
kutip di berkas yang disebut.

`npm run build` menjalankan pemeriksaan yang sama lebih dulu dan berhenti kalau ada yang salah.
Pemeriksaan ini tidak tahu apakah isinya benar (harga, alergen, ejaan nama), jadi lihat juga
hasilnya di peramban.

## Ruang 3D di beranda

Ruang 3D dibuat langsung dari `src/data/denah.json`. Cahaya dan bayangannya dihitung lebih dulu di
[Blender](https://www.blender.org) lalu disimpan di `public/ruang`, supaya tetap ringan di HP.

Setelah mengubah meja, dinding, jendela, atau ruangan di `denah.json`:

1. Jalankan `npm run cek`.
2. Jalankan `npm run cahaya` (butuh Blender 5.3 dan Python dengan `numpy` dan `pillow`; sekitar 10 menit).
   Kalau Blender dipasang di folder lain, isi alamat `blender.exe` di variabel `BLENDER`.
3. Jalankan `npm test`. Tes ini juga memeriksa apakah jalur kamera menabrak dinding atau perabot.
   Kalau gagal, setel ulang titik jalannya di `src/ruang/jalur.ts`.

Selama langkah 2 belum dijalankan, ruang 3D tetap tampil dengan lampu biasa yang lebih sederhana dan lebih berat.

Beranda punya versi ringan tanpa 3D: gambar ruangan, teks tur, dan denah 2D. Versi ini dipakai otomatis di HP
atau laptop yang lemah (RAM 4 GB ke bawah, prosesor 4 inti ke bawah, kartu grafis lama), saat internet lambat
atau hemat data aktif, dan di perangkat yang ruang 3D-nya pernah tersendat. Pengunjung tetap bisa menekan
"Lihat ruang 3D". Batasnya ada di `src/lib/perangkat.ts`. Untuk melihatnya sendiri, buka
`http://localhost:5173/?3d=0` (ringan) atau `/?3d=1` (3D).

## Mengganti warna

Warna semua halaman ada di bagian paling atas `src/gaya/dasar.css`. Sekali diganti di sana, seluruh web ikut berubah.

## Mengganti nama cafe

Buka `src/data/cafe.json`.

| Bagian | Isinya |
|---|---|
| `nama` | Nama cafe. Dipakai di judul beranda, navigasi, judul tab, dan halaman Info. |
| `penjelas` | Kalimat di bawah judul beranda. |
| `status` | Sekarang `Segera hadir`. |
| `jam`, `alamat`, `kontak` | Ganti `null` dengan teks dalam tanda kutip, misalnya `"08.00 sampai 22.00"`. |
| `media` | Daftar media sosial, misalnya `[{"nama": "Instagram", "url": "https://instagram.com/namaakun"}]`. |

Ikon tab ada di `public/ikon.svg` dan `public/ikon-180.png`, gambar pratinjau link (yang muncul saat link
dibagikan di WhatsApp) di `public/pratinjau.jpg`, 1200 x 630 piksel. Nama cafe tertulis di gambar pratinjau, jadi
ganti gambarnya kalau namanya berubah. Kalau alamat web berubah, ganti `SITUS` di `vite.config.ts`.

Selama isinya `null`, halaman Info menampilkan "Diumumkan menjelang buka".

## Mengganti meja

Buka `src/data/denah.json`, bagian `meja`. Satu baris adalah satu meja:

| Bagian | Isinya |
|---|---|
| `id` | Nomor meja, tidak boleh kembar. |
| `lantai` | `1` atau `2`. |
| `zona` | `kerja`, `hening`, `bilik`, `meeting`, `baca`, atau `teras`. |
| `x`, `y` | Jarak meja dari sisi kiri dan sisi atas denah, dalam meter. |
| `w`, `h` | Lebar dan panjang meja, dalam meter. |
| `kursi` | Jumlah kursi di sisi `atas`, `bawah`, `kiri`, `kanan`. |
| `sofa` | Boleh dikosongkan. Sisi yang memakai sofa panjang, misalnya `"kanan"`. Meja bersofa punya jalur colokan di tengah. |
| `colokan` | Jumlah colokan. `0` berarti tidak ada. |
| `jenisKursi` | Teks bebas. |
| `cahaya` | `terang`, `sedang`, atau `lampu`. |
| `tepiTaman` | `true` atau `false`. |
| `contoh` | `true` menampilkan label "Contoh". |
| `pintu` | Hanya untuk bilik: sisi pintunya. |

Angka desimal ditulis dengan titik (`0.7`, bukan `0,7`).

Setelah mengubah meja, jalankan `npm run cek`.

Dinding, jendela, taman, tangga, bar, dan tulisan nama ruang ada di berkas yang sama,
di bagian `taman`, `tangga`, dan `lantai`.

## Mengganti menu

Buka `src/data/menu.json`. Satu baris adalah satu makanan atau minuman:

| Bagian | Isinya |
|---|---|
| `id` | Kode unik tanpa spasi, misalnya `nasi-goreng`. |
| `jenis` | `makanan` atau `minuman`. Enam baris makanan pertama tampil di meja putar; semua makanan tetap ada di daftar. |
| `nama` | Nama yang tampil. |
| `gambar` | Lokasi foto, lihat bagian berikutnya. |
| `pilihan` | Boleh dikosongkan. `true` menampilkan item ini besar di bagian Sajian pilihan, paling banyak 3. |
| `kredit` | Boleh dikosongkan. Nama fotografer dan lisensi, wajib untuk foto berlisensi CC BY. Hapus kalau fotonya diganti foto sendiri. |
| `bahan`, `alergen` | Daftar, misalnya `["telur", "susu"]`. |
| `vegetarian`, `tanpaGulaTambahan` | `true` atau `false`. |
| `harga` | Angka rupiah tanpa titik, misalnya `25000`. Angka 1 sampai 99 ditolak, karena `25.000` terbaca sebagai 25. |
| `kalori`, `protein`, `gula`, `kafein` | Angka (kkal, gram, gram, miligram). |
| `contoh` | Ganti ke `false` kalau datanya sudah asli. |

Kalau harga atau gizi belum ada, biarkan `null`. Web menampilkan "Belum ditentukan" atau
"Belum dihitung". Jangan isi angka perkiraan.

Filter "Tinggi protein" (20 gram ke atas) aktif setelah ada `protein` yang terisi.

## Mengganti foto

1. Potret tegak lurus dari atas, dipotong **persegi** (lebar sama dengan tinggi), supaya tidak gepeng.
2. Paling pas kalau latar di luar piring dibuat transparan (PNG atau WebP). Kalau tidak,
   latarnya tampak sebagai kotak di atas meja putar.
3. Kecilkan sekitar 800 × 800 piksel supaya web tetap cepat.
4. Simpan di folder `public/menu/`, misalnya `public/menu/nasi-goreng.webp`.
5. Di `src/data/menu.json`, isi `"gambar": "/menu/nasi-goreng.webp"` (tanpa kata `public`).

Foto harus sesuai dengan nama menunya. Supaya web tetap ringan, pakai foto persegi sekitar 560 x 560 piksel
berformat `.webp`, di bawah 50 KB. Gambar ruangan di semua halaman ada di `public/suasana/`.

## Wajib diganti sebelum cafe dibuka

- [ ] `src/data/cafe.json`: nama, kalimat penjelas, status, jam, alamat, kontak, media sosial.
- [ ] `src/data/menu.json`: semua 6 makanan dan 6 minuman, termasuk bahan, alergen, harga, dan gizi.
      Periksa alergen dengan teliti.
- [ ] `public/menu/`: foto contoh dari internet (CC0 atau CC BY, lihat `kredit` di menu.json) dan beberapa ilustrasi. Ganti dengan foto menu asli.
- [ ] `src/data/denah.json`: ukuran ruang, letak meja, kursi, dan colokan sesuai tempat asli.
      Setelah itu ubah `contoh` menjadi `false`.
- [ ] `src/halaman/beranda.ts`: teks tur (jumlah kursi, bilik, colokan) dan kalimat
      "Denah konsep" serta "Tempatnya belum ada".
- [ ] `src/halaman/info.ts`: cerita, daftar fasilitas, dan pertanyaan umum.
- [ ] `src/halaman/meja.ts`: judul "Denah konsep".
- [ ] Aturan meeting tiap zona. Mengganti kata-katanya saja cukup di `ATURAN_MEETING` pada
      `src/lib/meja.ts`. Mengganti **aturannya** (boleh atau tidak) berarti mengubah `ATURAN_MEETING`
      dan `bolehMeeting` di `src/lib/meja.ts`, serta pertanyaan umum di `src/halaman/info.ts`.
- [ ] Logo: ikon tab masih kosong (baris `rel="icon"` di keempat berkas `index.html`).
- [ ] Keempat berkas `index.html`, `meja/index.html`, `menu/index.html`, `info/index.html`:
      hapus baris `<meta name="robots" content="noindex">` supaya web bisa ditemukan di Google,
      dan perbarui kalimat di baris `name="description"` (beberapa masih menyebut rencana atau denah konsep).

Teks tur dan fasilitas ditulis terpisah dari denah, jadi **tidak ikut berubah** saat meja diubah.

## Untuk programmer

`npm test` menjalankan semua pemeriksaan, termasuk pemeriksaan kode. Sebagian mencocokkan data contoh (jumlah meja,
jumlah kursi tiap zona, isi menu, nama `[nama cafe]`). Setelah data diganti dengan data asli,
pemeriksaan itu akan gagal dan angkanya perlu disesuaikan.
`npm run cek` (`tests/data.test.ts`) tidak mematok isi contoh, jadi tetap berlaku untuk data asli.

## Salinan untuk dibagikan

`npm run link` membangun situs di `.superpowers/link/` dengan alamat relatif, jadi bisa ditaruh di folder mana saja.

## Bahan 3D dari internet

Orang berasal dari [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (lisensi MIT). Lisensinya ikut terbit di `public/ruang/LISENSI-orang.txt` dan jangan dihapus selama orangnya dipakai.

Benda, permukaan, dan foto taman di luar jendela berasal dari [Poly Haven](https://polyhaven.com) (CC0, bebas dipakai tanpa kredit). Berkas aslinya tidak disimpan di git. Kalau mau mengolah ulang:

- `python alat/permukaan.py <folder permukaan>` menulis tekstur di `public/ruang/`.
- `blender -b --factory-startup --python alat/model.py -- <folder model>` menulis `public/ruang/benda*`.
- `blender -b --factory-startup --python alat/orang.py -- <folder rocketbox>` menulis `public/ruang/orang*`.
- `python alat/gambar.py` menulis isi layar, poster, papan menu, dan papan tulis. Jalankan lagi setelah nama menu berubah.
- `blender -b --factory-startup --python alat/langit.py -- <berkas .hdr>` menulis `public/ruang/langit.webp`.
- `python alat/daun.py <folder textures island_tree_02>` menulis ranting daun dan kulit pohon di `public/ruang/`.
- `python alat/foto.py <folder foto>` memotong foto menu jadi persegi di `public/menu/`.

Orang tidak ikut hitungan cahaya, jadi boleh diganti tanpa menghitung ulang. Setelah mengganti benda, jalankan `npm run cahaya` lagi.
