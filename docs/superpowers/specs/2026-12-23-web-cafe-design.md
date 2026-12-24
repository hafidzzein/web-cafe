# Rancangan web cafe + denah 3D

Tanggal: 23 Desember 2026
Status: menunggu persetujuan

Tanda **[usulan]** berarti pilihan perancang, bukan permintaan pemilik. Semuanya boleh diganti.

## 1. Tujuan dan alasan

Pemilik mau membuka cafe sungguhan yang tenang untuk nugas, WFO, dan WFA. Alasannya, banyak cafe punya meja dan kursi yang tidak nyaman, tidak ada colokan, serta makanan dan minuman yang kurang bergizi.

Web ini menggabungkan denah dan profil cafe. Customer bisa melihat isi cafe sampai detail tiap meja, lalu melihat makanan, minuman, dan info lain.

Tempatnya belum ada. Versi pertama menampilkan **denah konsep** dengan status "Segera hadir".

**Berhasil kalau:**
- Pengunjung baru bisa menemukan meja yang cocok (misalnya sendiri, hening, ada colokan) tanpa harus menonton tur.
- Pengunjung paham pembagian zona: hening, kerja biasa, dan bilik telepon.
- Pembukaan 3D berkesan, tapi tidak menghalangi orang yang cuma butuh info.

## 2. Batasan isi

**Masuk versi pertama:** pembuka denah menjadi 3D, tur 3D, pencari meja, menu, dan info.

**Belum masuk:** booking, pesan online, pembayaran, akun, status meja kosong secara langsung, halaman admin, dan versi bahasa Inggris.

**Yang harus dihindari:**
- Pengunjung mengira cafe sudah buka.
- Data contoh terlihat seperti fakta.
- Info meja atau menu hanya bisa dicapai lewat tur 3D.
- Klaim kesehatan yang belum terbukti.
- Meniru nama, logo, warna, tulisan, atau ruangan "Kopi Sela" dari video. Yang diambil hanya idenya.

## 3. Pendekatan

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| A. Semua di dalam 3D | Paling berkesan | Berat di HP, info praktis lama ditemukan |
| B. Denah 2D + gambar jadi | Paling ringan | Tidak bisa dijelajahi, gambar dibuat ulang tiap denah berubah |
| **C. Gabungan (dipilih)** | Berkesan dan info cepat ditemukan | Dua tampilan denah harus dirawat |

C dipilih pemilik setelah direkomendasikan. Denah 2D dan ruang 3D membaca **file data yang sama** supaya selalu cocok.

### Referensi video dari pemilik

| Video | Yang diambil | Yang tidak diambil |
|---|---|---|
| Kopi Sela (gustcodeit) | Denah menjadi 3D, tur scroll, detail meja | Nama, warna, ruangan |
| Galeri interior (samanastudio) | Rasa berjalan menyusuri ruangan, titik penanda kecil, lampu sorot pada bahan | Suasana kuning gelap |
| Web cafe (sitebuilt.tiktok) | Menu berkelompok, sajian pilihan dengan gambar besar | Tema hitam, slogan, gambar yang tidak cocok dengan menunya |
| Restoran Nordhavn (webdesigndorsten) | Meja bundar berputar, teks berganti sesuai piring | Tema gelap, tata letak persis |

Semua halaman memakai satu tema warna di `src/gaya/dasar.css` (permintaan pemilik). Halaman Menu mengikuti susunan video Web cafe, ditambah meja kayu berputar dari video Nordhavn. Perangkat lemah, HP maupun laptop, otomatis mendapat beranda tanpa 3D.

## 4. Denah (dikunci pemilik)

Dua lantai, 18 × 13 m per lantai, total 468 m². Acuan posisi dan ukuran: [sketsa final](2026-12-23-denah-final.html). Kalau tulisan di sini berbeda dari sketsa, sketsa yang dipakai.

| Lantai | Isi | Kursi |
|---|---|---|
| 1 | Kerja biasa | 30 |
| 1 | Ruang hening kecil, bisa dicapai tanpa tangga | 6 |
| 1 | Ruang meeting | 6 |
| 1 | Bilik telepon | 3 |
| 1 | Bar, dapur terbuka, toilet, taman tengah | - |
| 2 | Area hening, 6 di antaranya di tepi taman | 44 |
| 2 | Pojok baca | 4 |
| 2 | Teras | 4 |
| 2 | Bilik telepon | 2 |
| 2 | Musala, toilet, bukaan taman | - |

Total 99 kursi: 88 kursi umum, 6 kursi meeting, dan 5 bilik.

**Perubahan dari pemilik (23 Desember 2026):** meja kecil yang berdekatan digabung menjadi meja panjang bersama. Satu sisi memakai sofa setinggi kursi makan, sisi seberangnya kursi empuk putih berangka besi hitam. Kaki meja panjang berupa bingkai besi hitam dengan jeruji tegak (contoh foto dari pemilik), dan colokannya di jalur tengah meja. Untuk letak meja, `src/data/denah.json` menggantikan sketsa.

**Aturan zona [usulan]:**
- Hening dan pojok baca: tidak untuk meeting online.
- Kerja biasa dan teras: boleh, suara pelan.
- Bilik dan ruang meeting: boleh, pintu ditutup.

**Colokan [usulan]:** 2 per kursi, kecuali teras.

Denah ini konsep, bukan gambar kerja bangunan. Struktur, bukaan taman, saluran air, jalur darurat, dan arah kiblat harus diperiksa ahlinya.

## 5. Halaman

Navigasi tetap di semua halaman: nama cafe, Tur, Cari meja, Menu, Info, dan label "Segera hadir".

### 5.1 Beranda: pembuka dan tur (`/`)

**Pembuka**, sekitar 4,5 detik, dengan tombol "Lewati" sejak awal:
1. Denah datar lantai 1 tergambar di layar.
2. Dinding dan meja terangkat menjadi bentuk 3D polos.
3. Warna dan bahan muncul, lalu tanaman di taman tumbuh.
4. Kamera turun ke pintu masuk dan judul muncul.

Pembuka diputar sekali per kunjungan. Ada tombol "Putar ulang".

Judul (dipilih pemilik): **nama cafe saja**, ditulis besar, tanpa slogan. Nama dari pemilik: `Janji Manis`.
Kalimat kecil di bawahnya **[usulan]**: "Cafe untuk nugas dan kerja, dengan area hening dan colokan di tiap meja kerja."

Gaya bahasa di seluruh web: lugas dan menyebut hal nyata. Tidak memakai slogan puitis atau permainan kata.

**Tur**, digerakkan oleh scroll biasa. Setiap titik punya judul dan satu atau dua kalimat:

| No | Titik | Yang ditunjukkan |
|---|---|---|
| 1 | Pintu masuk | Pandangan ke taman |
| 2 | Bar dan dapur terbuka | Makanan dibuat dari bahan segar, tautan ke Menu |
| 3 | Kerja biasa | Meja lega, kursi kerja, colokan |
| 4 | Taman | Cahaya yang masuk ke dua lantai |
| 5 | Meeting dan bilik | Tempat untuk bicara |
| 6 | Tangga ke area hening | Perpindahan lantai |
| 7 | Meja tepi taman, lantai 2 | Klik meja untuk detail |
| 8 | Pojok baca dan teras | Tempat istirahat |
| 9 | Penutup | Tombol "Cari meja" dan "Lihat menu" |

- Perpindahan antar titik terasa seperti berjalan menyusuri ruangan, tidak meloncat.
- Lampu sorot lembut dan bayangan menonjolkan kayu, dinding, dan tanaman, supaya ruangan tidak terlihat seperti model kosong.
- Penanda meja berupa titik kecil yang tidak menutupi ruangan, dan bisa diklik. Kamera mendekat dan kartu detail terbuka.
- Ada daftar titik di samping untuk melompat.
- Kamera tidak boleh menembus dinding, lantai, atau perabot.
- Setiap teks titik adalah teks halaman biasa, jadi tetap terbaca kalau 3D gagal dimuat.

### 5.2 Cari meja (`/meja`)

Denah 2D dengan tombol Lantai 1 dan Lantai 2.

**Filter:** jumlah orang (1, 2, 3–4, 5–6), zona, boleh meeting online, tepi taman, tanpa tangga, dan ada colokan.
- Meja yang cocok menyala dan sisanya meredup. Jumlah hasil per lantai tertulis di tombol lantai.
- Filter tersimpan di alamat halaman supaya bisa dibagikan.
- Kalau tidak ada yang cocok, tampil "Belum ada meja yang pas" dan tombol untuk melepas filter terakhir.
- Jumlah orang dibandingkan dengan jumlah kursi meja. Meja bersama cocok untuk semua jumlah sampai kapasitasnya.

**Kartu detail meja:** nomor, zona, jumlah kursi, colokan, ukuran meja, jenis kursi, pencahayaan, aturan meeting, dan tombol "Lihat di 3D". Tombol itu membuka tur langsung di dekat meja tersebut.

Selain denah, hasil juga tersedia sebagai daftar untuk layar kecil dan pembaca layar.

### 5.3 Menu (`/menu`)

**Bagian atas: meja putar.** Meja kayu bundar dilihat dari atas, berisi 6 makanan. Saat meja digeser, di-scroll, atau dipindah lewat tombol panah, meja berputar dan nama, bahan, serta gizi makanan di depan ikut berganti. Klik piring untuk detail lengkap.
- Ada tombol "Lihat semua menu" sejak awal, dan putaran tidak menahan scroll halaman.
- Di HP, meja tampil setengah di atas dan teksnya di bawah.
- Kalau gerakan dikurangi, piring berganti tanpa putaran.

**Di bawahnya: daftar menu lengkap.**
- Dua kelompok: Makanan dan Minuman.
- Tiap item: gambar, nama, harga, bahan utama, alergen, kalori, protein, gula, dan kafein untuk minuman.
- Filter: tinggi protein, tanpa gula tambahan, tanpa kafein, dan vegetarian. Filter hanya memakai data yang sudah terisi.
- Data kosong tampil "Belum dihitung" atau "Belum ditentukan", bukan angka karangan.
- Versi pertama memakai 6 makanan dan 6 minuman contoh **[usulan]**, dengan ilustrasi piring tampak atas. Foto asli menggantikannya nanti, dan harus dipotret tegak lurus dari atas dengan latar polos supaya pas di meja putar. Gambar harus sesuai dengan nama menunya.

### 5.4 Info (`/info`)

Cerita cafe, aturan tiap zona, fasilitas, jam buka, lokasi, kontak, dan pertanyaan umum. Data yang belum ada tampil "Diumumkan menjelang buka". Tidak ada peta sampai alamatnya pasti.

## 6. Gaya: Pagi terang (dikunci pemilik)

Bersih, sejuk, dan terang yang lembut. Pemilik minta web-nya tidak terlalu terang, jadi latar dan panel tidak memakai putih murni.

| Peran | Warna |
|---|---|
| Latar | `#D5DDDF` |
| Panel | `#E9EDEC` |
| Tulisan | `#1C2B33` |
| Tulisan sekunder | `#46575F` |
| Aksen dan tombol | `#17597A` |
| Lampu dan colokan | `#E6A817` |
| Zona hening | `#B3C9D8` |
| Zona kerja biasa | `#DFCEA3` |
| Bilik dan meeting | `#C6BBD5` |
| Pojok baca | `#DEBDAE` |
| Taman dan teras | `#A1BE9C` |
| Kayu | `#C4A274` |

- Judul: Bricolage Grotesque. Isi: Figtree. File font disimpan di web sendiri **[usulan]**.
- Ruang 3D: cahaya pagi yang lembut, kayu hangat, dinding abu sejuk, tanaman hijau. Jendela dan dinding tidak boleh tampak putih menyilaukan. Cahaya tetap pagi sepanjang tur.
- Zona selalu diberi nama, tidak dibedakan dengan warna saja.

## 7. Data

Semua isi yang bisa berubah dipisah dari tampilan:

- `cafe.json`: nama, kalimat penjelas, status, jam, alamat, kontak, dan media sosial. Nama: `Janji Manis`.
- `denah.json`: ukuran lantai, dinding, pintu, jendela, tangga, taman, area, dan semua meja.
- `menu.json`: semua makanan dan minuman.

Isi satu meja: `id`, `lantai`, `zona`, posisi dan ukuran dalam meter, kursi per sisi, `colokan`, `jenisKursi`, `cahaya`, `tepiTaman`, dan `contoh`. Nomor meja mengikuti sketsa: 101 dan seterusnya untuk lantai 1, 201 dan seterusnya untuk lantai 2.

Nilai seperti "tanpa tangga" dan "boleh meeting" dihitung dari lantai dan zona, tidak ditulis dua kali.

Item dengan `contoh: true` selalu diberi label "Contoh" di layar. Sebelum cafe dibuka untuk umum, tidak boleh ada label contoh yang tersisa.

Kalau meja dipindah, denah 2D dan 3D ikut berubah. Kalau bentuk ruangan berubah, jalur kamera tur harus disetel ulang.

## 8. Teknis [usulan]

- Web statis dengan Vite, TypeScript, dan Three.js. Tidak perlu server atau database.
- Ruangan, meja, dan kursi 3D dibentuk lewat kode dari `denah.json`. Benda berulang digambar sebagai satu kelompok supaya ringan.
- Mesin kopi, tanaman, dan benda khas lain dibuat sederhana lewat kode dulu. Model Blender dipakai hanya kalau hasilnya kurang bagus.
- Panduan gerak: skill `3d-floorplan-intro` untuk pembuka dan `scroll-3d-scene-tour` untuk tur, dari repo MengTo/Skills. Keduanya dibaca dan disesuaikan. Lisensinya MIT, jadi potongan kodenya boleh dipakai asal pemberitahuan lisensinya ikut disertakan.
- Dari skill tur, perubahan suasana waktu semula tidak dipakai. Sejak 24 Desember 2026 ada tombol suasana malam; bawaannya tetap siang.
- Halaman Cari meja, Menu, dan Info tidak memuat Three.js. Meja putar memakai gambar dan CSS biasa.

## 9. HP, kecepatan, dan akses

- Dirancang untuk lebar mulai 360 px. Komposisi kamera untuk layar tegak dibuat tersendiri.
- Target: isi halaman non-3D terbaca di bawah 2,5 detik pada jaringan 4G. Tur berjalan minimal 30 fps di HP kelas menengah dan 60 fps di laptop.
- Kualitas 3D turun otomatis kalau gerakannya tersendat.
- Kalau 3D tidak didukung atau gagal dimuat, Beranda menampilkan denah 2D dan teks tur, tanpa layar kosong.
- Kalau perangkat meminta gerakan dikurangi, pembuka dilewati dan kamera berpindah tanpa animasi.
- Semua tombol dan meja bisa dipakai lewat keyboard. Kontras tulisan minimal 4,5:1.
- Tidak ada suara otomatis.

## 10. Pemeriksaan sebelum dianggap selesai

- Data: nomor meja unik, tidak ada meja yang bertumpuk atau keluar dinding, dan jumlah kursi sama dengan tabel di bagian 4.
- Filter: setiap filter, gabungan filter, dan keadaan tanpa hasil.
- Denah 2D dan 3D menampilkan meja yang sama di posisi yang sama.
- Setiap titik tur dilihat di layar HP dan laptop. Tidak ada kamera yang menembus benda dan tidak ada teks yang tertutup.
- Pembuka bisa dilewati, diputar ulang, dan berakhir tanpa loncatan kamera.
- Meja putar bisa dipakai lewat geser, tombol, dan keyboard, serta teksnya selalu cocok dengan piring di depan.
- Web tetap berguna saat 3D dimatikan.
- Tidak ada galat di browser.

## 11. Urutan pengerjaan

1. Data, denah 2D, Cari meja, Menu dengan meja putar, dan Info. Sudah berguna walau belum ada 3D.
2. Ruang 3D dua lantai.
3. Tur scroll dan klik meja.
4. Pembuka denah menjadi 3D.
5. Penyesuaian HP, kecepatan, dan pemeriksaan akhir.

Pemilik melihat hasil di akhir setiap tahap sebelum lanjut.

## 12. Yang masih dibutuhkan dari pemilik

Tidak menghalangi mulai, karena semua punya isi sementara:
- Nama cafe dan logo.
- Menu, harga, resep, dan foto asli.
- Alamat, jam buka, dan kontak.

Web dipasang di internet hanya setelah pemilik menyetujuinya secara terpisah.
