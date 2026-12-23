import type { Denah, Garis, Kotak, Lantai } from '../data/tipe';

/** Meter. x dan y denah menjadi x dan z di ruang 3D. */
export const TINGGI = 3.2;
export const TEBAL_LANTAI = 0.25;
export const PLAFON = TINGGI - TEBAL_LANTAI;
export const TINGGI_PINTU = 2.15;
export const TEBAL = 0.12;

/** Membagi kotak menjadi kotak-kotak kecil yang tidak menutup lubang. */
export function lubangi(k: Kotak, lubang: Kotak[]): Kotak[] {
  let sisa = [k];
  for (const l of lubang) {
    sisa = sisa.flatMap(s => {
      const x1 = Math.max(s.x, l.x), x2 = Math.min(s.x + s.w, l.x + l.w);
      const y1 = Math.max(s.y, l.y), y2 = Math.min(s.y + s.h, l.y + l.h);
      if (x2 - x1 < 1e-6 || y2 - y1 < 1e-6) return [s];
      return [
        { x: s.x, y: s.y, w: s.w, h: y1 - s.y },
        { x: s.x, y: y2, w: s.w, h: s.y + s.h - y2 },
        { x: s.x, y: y1, w: x1 - s.x, h: y2 - y1 },
        { x: x2, y: y1, w: s.x + s.w - x2, h: y2 - y1 },
      ].filter(b => b.w > 1e-6 && b.h > 1e-6);
    });
  }
  return sisa;
}

/** Celah pintu: jarak antara dua dinding yang segaris, paling lebar 1,3 m. */
export function celahPintu(dinding: Garis[]): Garis[] {
  const hasil: Garis[] = [];
  const cari = (datar: boolean) => {
    const segaris = new Map<number, [number, number][]>();
    for (const g of dinding) {
      if ((g.y1 === g.y2) !== datar) continue;
      const kunci = datar ? g.y1 : g.x1;
      const batas: [number, number] = datar
        ? [Math.min(g.x1, g.x2), Math.max(g.x1, g.x2)]
        : [Math.min(g.y1, g.y2), Math.max(g.y1, g.y2)];
      segaris.set(kunci, [...(segaris.get(kunci) ?? []), batas]);
    }
    for (const [t, potongan] of segaris) {
      potongan.sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < potongan.length; i++) {
        const a = potongan[i - 1][1], b = potongan[i][0];
        if (b - a > 0.3 && b - a <= 1.3) hasil.push(datar ? { x1: a, y1: t, x2: b, y2: t } : { x1: t, y1: a, x2: t, y2: b });
      }
    }
  };
  cari(true);
  cari(false);
  return hasil;
}

/** Sisa rentang [a, b] setelah dikurangi bukaan. */
export function sisaRentang(a: number, b: number, bukaan: [number, number][]): [number, number][] {
  const hasil: [number, number][] = [];
  let mulai = a;
  for (const [p, q] of [...bukaan].sort((m, n) => m[0] - n[0])) {
    if (p > mulai) hasil.push([mulai, Math.min(p, b)]);
    mulai = Math.max(mulai, q);
  }
  if (mulai < b) hasil.push([mulai, b]);
  return hasil;
}

export const areaTeras = (l: Lantai): Kotak | undefined => l.area.find(a => a.jenis === 'teras');

/** Bilik dibatasi dinding di tiga sisi; sisi pintunya kaca. */
export function dindingBilik(d: Denah, lantai: 1 | 2): Garis[] {
  return d.meja.filter(m => m.lantai === lantai && m.zona === 'bilik').flatMap(m => {
    const { x, y, w, h } = m;
    const sisi: Record<string, Garis> = {
      atas: { x1: x, y1: y, x2: x + w, y2: y },
      bawah: { x1: x, y1: y + h, x2: x + w, y2: y + h },
      kiri: { x1: x, y1: y, x2: x, y2: y + h },
      kanan: { x1: x + w, y1: y, x2: x + w, y2: y + h },
    };
    return Object.entries(sisi).filter(([s]) => s !== m.pintu).map(([, g]) => g);
  });
}

/** Dinding yang menutup pandangan di satu lantai, termasuk dinding luar. */
export function dindingPenuh(d: Denah, lantai: 1 | 2): Garis[] {
  const l = d.lantai.find(x => x.nomor === lantai)!;
  const luar: Garis[] = [
    { x1: 0, y1: 0, x2: l.w, y2: 0 }, { x1: 0, y1: 0, x2: 0, y2: l.h }, { x1: l.w, y1: 0, x2: l.w, y2: l.h },
    ...sisaRentang(0, l.w, l.pintuMasuk ? [[l.pintuMasuk.x, l.pintuMasuk.x + l.pintuMasuk.w]] : [])
      .map(([a, b]) => ({ x1: a, y1: l.h, x2: b, y2: l.h })),
  ];
  return [...l.dinding, ...dindingBilik(d, lantai), ...luar];
}

type Titik = { x: number; y: number };

export function jarakKeGaris(p: Titik, g: Garis): number {
  const dx = g.x2 - g.x1, dy = g.y2 - g.y1;
  const t = Math.max(0, Math.min(1, ((p.x - g.x1) * dx + (p.y - g.y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - g.x1 - t * dx, p.y - g.y1 - t * dy);
}

export function bersilang(a: Titik, b: Titik, g: Garis): boolean {
  const c = { x: g.x1, y: g.y1 }, e = { x: g.x2, y: g.y2 };
  const sisi = (p: Titik, q: Titik, r: Titik) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  return sisi(a, b, c) * sisi(a, b, e) < 0 && sisi(c, e, a) * sisi(c, e, b) < 0;
}

export const terhalang = (a: Titik, b: Titik, dinding: Garis[]) => dinding.some(g => bersilang(a, b, g));
export const diDalam = (p: Titik, k: Kotak, tepi = 0) =>
  p.x > k.x - tepi && p.x < k.x + k.w + tepi && p.y > k.y - tepi && p.y < k.y + k.h + tepi;

/** Tanda pengenal bentuk ruang. Berubah kalau dinding, meja, atau perabot di denah.json bergeser. */
export function sidikDenah(d: Denah): string {
  const isi = JSON.stringify([d.taman, d.tangga,
    d.lantai.map(l => [l.w, l.h, l.area, l.dinding, l.jendela, l.bar, l.rak, l.pintuMasuk]),
    d.meja.map(m => [m.id, m.lantai, m.zona, m.x, m.y, m.w, m.h, m.kursi, m.sofa, m.colokan > 0, m.pintu])]);
  let h = 2166136261;
  for (let i = 0; i < isi.length; i++) h = Math.imul(h ^ isi.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}
