# Rencana tahap 2 sampai 5: ruang 3D, tur, pembuka, pemolesan

Rancangan: [2026-12-23-web-cafe-design.md](../specs/2026-12-23-web-cafe-design.md). Pemilik meminta semua tahap diselesaikan tanpa berhenti di tiap tahap. Dikerjakan langsung di satu sesi karena bagian-bagiannya saling bergantung, lalu ditinjau sekali di akhir.

## Keputusan

- Beranda memakai tata letak "Contoh A": ruang besar di pembuka, teks tur bergantian mengikuti scroll.
- Pembuka berhenti di pandangan atas seluruh lantai 1 dan nama cafe muncul di sana. Turun ke pintu masuk terjadi saat halaman digulir (rancangan 5.1 menaruhnya di dalam pembuka). Alasannya: ruangan terlihat utuh dan nama cafe terbaca di latar polos.
- Lantai 2 dan atap turun ke tempatnya saat kamera menuju pintu, supaya lantai 1 terlihat di pembuka.
- Dinding depan dipotong rendah selama pandangan atas.
- Dinding ruang meeting dan pintu bilik dari kaca, supaya isinya terlihat dari koridor. Ini tafsiran tampilan, bukan isi denah.
- Denah 2D di beranda hanya tampil kalau 3D tidak jalan. Denah 2D lengkap tetap ada di Cari meja.
- Three.js dimuat terpisah dan hanya di beranda.

## Berkas

| Berkas | Tugas |
|---|---|
| `src/ruang/bangunan.ts` | Hitungan murni: lubang lantai, celah pintu, potongan dinding, garis pandang |
| `src/ruang/jalur.ts` | Titik tur, jalur kamera, kamera tiap meja |
| `src/ruang/benda.ts` | Bentuk dan bahan 3D dari `denah.json` |
| `src/ruang/panggung.ts` | Layar 3D: cahaya, kamera, pembuka, mutu otomatis |
| `src/halaman/tur.ts` | Menghubungkan scroll, tombol, dan kartu meja ke panggung |

## Pemeriksaan otomatis

- Lubang lantai: luas sisa benar dan tidak menutup taman atau tangga.
- Kamera tur tidak pernah lebih dekat dari 18 cm ke dinding, dan tidak masuk ke meja, bilik, bar, atau kaca taman.
- Semua meja punya sudut kamera yang bebas dari dinding.
- Jumlah meja, kursi, dan posisinya di 3D sama dengan `denah.json`.
