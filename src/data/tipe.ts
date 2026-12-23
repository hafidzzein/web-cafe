export type Zona = 'kerja' | 'hening' | 'bilik' | 'meeting' | 'baca' | 'teras';
export type Sisi = 'atas' | 'bawah' | 'kiri' | 'kanan';
export type Cahaya = 'terang' | 'sedang' | 'lampu';
export interface Kotak { x: number; y: number; w: number; h: number }
export interface Garis { x1: number; y1: number; x2: number; y2: number }
export interface Meja extends Kotak {
  id: number; lantai: 1 | 2; zona: Zona;
  kursi: Partial<Record<Sisi, number>>;
  sofa?: Sisi;               // sisi yang memakai sofa panjang, sisanya kursi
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
export interface Cafe {
  nama: string; penjelas: string; status: string;
  jam: string | null; alamat: string | null; kontak: string | null;
  media: { nama: string; url: string }[];
}
export interface ItemMenu {
  id: string; jenis: 'makanan' | 'minuman'; nama: string; gambar: string;
  bahan: string[]; alergen: string[]; vegetarian: boolean; tanpaGulaTambahan: boolean;
  harga: number | null; kalori: number | null; protein: number | null;
  gula: number | null; kafein: number | null; contoh: boolean;
  pilihan?: boolean;         // tampil besar di bagian Sajian pilihan, paling banyak 3
  kredit?: string;           // wajib untuk foto berlisensi CC BY
}
