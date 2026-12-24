import type { Denah } from '../data/tipe';

export interface LabelRuang { teks: string; x: number; y: number }

/** Nama area untuk pandangan atas. Letaknya mengikuti denah 2D, urutannya dari yang paling penting. */
export function labelRuang(d: Denah, lantai: 1 | 2): LabelRuang[] {
  const l = d.lantai.find(x => x.nomor === lantai)!, bilik = d.meja.filter(m => m.lantai === lantai && m.zona === 'bilik');
  const hasil: LabelRuang[] = l.label.filter(x => x.teks !== 'Bukaan taman').map(({ teks, x, y }) =>
    // Dari pandangan miring, tulisan dapur dan bar berdempetan, jadi dapur digeser ke dindingnya.
    ({ teks, x: teks === 'Dapur terbuka' ? x - 1 : x, y }));
  if (bilik.length) {
    const rata = (f: (m: (typeof bilik)[number]) => number) => bilik.reduce((n, m) => n + f(m), 0) / bilik.length;
    hasil.push({ teks: 'Bilik telepon', x: rata(m => m.x + m.w / 2), y: rata(m => m.y + m.h / 2) });
  }
  const akhir = ['Bar', 'Toilet'];
  return hasil.sort((a, b) => akhir.indexOf(a.teks) - akhir.indexOf(b.teks));
}

export interface KotakLabel { x: number; y: number; w: number; h: number }
const bertumpuk = (a: KotakLabel, b: KotakLabel, jarak: number) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 + jarak && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + jarak;

/** Label yang menutupi label lebih penting, keluar layar, atau menimpa teks halaman tidak ditampilkan. x dan y di tengah kotak. */
export function pilihLabel(label: KotakLabel[], halangan: KotakLabel[], lebar: number, tinggi: number): boolean[] {
  const dipakai: KotakLabel[] = [];
  return label.map(k => {
    const muat = k.x - k.w / 2 > 4 && k.x + k.w / 2 < lebar - 4 && k.y - k.h / 2 > 4 && k.y + k.h / 2 < tinggi - 4;
    const boleh = muat && !dipakai.some(u => bertumpuk(u, k, 4)) && !halangan.some(u => bertumpuk(u, k, 6));
    if (boleh) dipakai.push(k);
    return boleh;
  });
}
