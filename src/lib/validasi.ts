import type { Denah, Kotak, Meja, Sisi } from '../data/tipe';

const KURSI = 0.44;       // sisi kursi (m)
const JARAK = 0.33;       // pusat kursi dari sisi meja (m)
const TOLERANSI = 1e-6;   // benda yang bersentuhan tidak dianggap bertumpuk

function kotakKursi(m: Meja): Kotak[] {
  return (Object.entries(m.kursi) as [Sisi, number][]).flatMap(([sisi, n]) =>
    Array.from({ length: n }, (_, i) => {
      const cx = sisi === 'kiri' ? m.x - JARAK
        : sisi === 'kanan' ? m.x + m.w + JARAK
        : m.x + m.w * (i + 0.5) / n;
      const cy = sisi === 'atas' ? m.y - JARAK
        : sisi === 'bawah' ? m.y + m.h + JARAK
        : m.y + m.h * (i + 0.5) / n;
      return { x: cx - KURSI / 2, y: cy - KURSI / 2, w: KURSI, h: KURSI };
    }));
}

const bertumpuk = (a: Kotak, b: Kotak) =>
  a.x + a.w - b.x > TOLERANSI && b.x + b.w - a.x > TOLERANSI &&
  a.y + a.h - b.y > TOLERANSI && b.y + b.h - a.y > TOLERANSI;

/** Daftar kesalahan denah. Kosong berarti benar. */
export function periksaDenah(d: Denah): string[] {
  const pesan: string[] = [];

  const terpakai = new Set<number>();
  const ganda = new Set<number>();
  for (const m of d.meja) (terpakai.has(m.id) ? ganda : terpakai).add(m.id);
  for (const id of ganda) pesan.push(`Nomor ${id} dipakai lebih dari sekali`);

  for (const l of d.lantai) {
    // Bilik adalah satu kotak; kursinya ada di dalam.
    const benda = d.meja
      .filter(m => m.lantai === l.nomor)
      .sort((a, b) => a.id - b.id)
      .map(m => ({ id: m.id, kotak: [m, ...(m.zona === 'bilik' ? [] : kotakKursi(m))] as Kotak[] }));
    const tetap: [string, Kotak | undefined][] = [['taman', d.taman], ['tangga', d.tangga], ['bar', l.bar]];

    benda.forEach((a, i) => {
      const keluar = a.kotak.some(k =>
        k.x < -TOLERANSI || k.y < -TOLERANSI ||
        k.x + k.w > l.w + TOLERANSI || k.y + k.h > l.h + TOLERANSI);
      if (keluar) pesan.push(`Meja ${a.id} keluar dari lantai ${l.nomor}`);

      for (const [nama, t] of tetap) {
        if (t && a.kotak.some(k => bertumpuk(k, t))) pesan.push(`Meja ${a.id} bertumpuk dengan ${nama}`);
      }
      for (const b of benda.slice(i + 1)) {
        if (a.kotak.some(p => b.kotak.some(q => bertumpuk(p, q)))) {
          pesan.push(`Meja ${a.id} bertumpuk dengan meja ${b.id}`);
        }
      }
    });
  }
  return pesan;
}
