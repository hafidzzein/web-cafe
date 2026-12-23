import type { Meja, Zona } from '../data/tipe';

export const NAMA_ZONA: Record<Zona, string> = {
  kerja: 'Kerja biasa',
  hening: 'Hening',
  bilik: 'Bilik telepon',
  meeting: 'Ruang meeting',
  baca: 'Pojok baca',
  teras: 'Teras',
};

export const ATURAN_MEETING: Record<Zona, string> = {
  kerja: 'Boleh, suara pelan',
  hening: 'Tidak, pindah ke bilik',
  bilik: 'Boleh, pintu ditutup',
  meeting: 'Boleh, pintu ditutup',
  baca: 'Tidak, pindah ke bilik',
  teras: 'Boleh, suara pelan',
};

export function jumlahKursi(m: Meja): number {
  return Object.values(m.kursi).reduce((a, n) => a + n, 0);
}

export function bolehMeeting(m: Meja): boolean {
  return m.zona !== 'hening' && m.zona !== 'baca';
}

export function tanpaTangga(m: Meja): boolean {
  return m.lantai === 1;
}

export function ukuranMeja(m: Meja): string {
  const cm = (meter: number) => Math.round(meter * 100);
  const ukuran = `${cm(Math.max(m.w, m.h))} × ${cm(Math.min(m.w, m.h))} cm`;
  return m.zona === 'bilik' ? `Bilik ${ukuran}` : ukuran;
}
