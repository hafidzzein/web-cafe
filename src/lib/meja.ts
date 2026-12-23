import type { Kotak, Meja, Sisi, Zona } from '../data/tipe';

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

/** Titik tengah tiap kursi dan sisi meja tempatnya berada. Dipakai denah 2D dan ruang 3D. */
export function posisiKursi(m: Meja): { x: number; y: number; sisi: Sisi }[] {
  if (m.zona === 'bilik') return [{ x: m.x + m.w / 2, y: m.y + 0.97, sisi: 'bawah' }];
  return (Object.entries(m.kursi) as [Sisi, number][]).flatMap(([sisi, jumlah]) =>
    Array.from({ length: jumlah }, (_, i) => {
      const sejajarX = sisi === 'atas' || sisi === 'bawah';
      return {
        sisi,
        x: sejajarX ? m.x + m.w * (i + 0.5) / jumlah : sisi === 'kiri' ? m.x - 0.33 : m.x + m.w + 0.33,
        y: sejajarX ? (sisi === 'atas' ? m.y - 0.33 : m.y + m.h + 0.33) : m.y + m.h * (i + 0.5) / jumlah,
      };
    }));
}

/** Letak sofa panjang di sepanjang satu sisi meja. */
export function kotakSofa(m: Meja): Kotak | null {
  const celah = 0.05, dalam = 0.6;
  switch (m.sofa) {
    case 'atas': return { x: m.x, y: m.y - celah - dalam, w: m.w, h: dalam };
    case 'bawah': return { x: m.x, y: m.y + m.h + celah, w: m.w, h: dalam };
    case 'kiri': return { x: m.x - celah - dalam, y: m.y, w: dalam, h: m.h };
    case 'kanan': return { x: m.x + m.w + celah, y: m.y, w: dalam, h: m.h };
    default: return null;
  }
}

/** Jalur colokan bersama di tengah meja panjang. */
export function jalurColokan(m: Meja): Kotak | null {
  if (!m.sofa || m.colokan === 0) return null;
  const tebal = 0.12, ujung = 0.25;
  return m.w > m.h
    ? { x: m.x + ujung, y: m.y + (m.h - tebal) / 2, w: m.w - 2 * ujung, h: tebal }
    : { x: m.x + (m.w - tebal) / 2, y: m.y + ujung, w: tebal, h: m.h - 2 * ujung };
}

/** Titik colokan di permukaan meja. */
export function posisiColokan(m: Meja): { x: number; y: number }[] {
  if (m.colokan === 0) return [];
  if (m.zona === 'bilik') return [{ x: m.x + m.w / 2, y: m.y + 0.37 }];
  const mendatar = m.w > m.h, banyak = Math.max(...Object.values(m.kursi));
  return Array.from({ length: banyak }, (_, i) => {
    const bagian = (i + 0.5) / banyak;
    return { x: m.x + m.w * (mendatar ? bagian : 0.5), y: m.y + m.h * (mendatar ? 0.5 : bagian) };
  });
}
