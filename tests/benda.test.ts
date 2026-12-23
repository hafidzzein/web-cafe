import { expect, test } from 'vitest';
import { denah } from '../src/data';
import { bangunRuang } from '../src/ruang/benda';
import { bacaBenda } from '../alat/bacaBenda';

test('bentuk 3D lengkap, tanpa angka rusak, dan muat di gambar cahaya', () => {
  const r = bangunRuang(denah, undefined, undefined, bacaBenda());

  for (const c of r.catatan) {
    const g = c.mesh.geometry;
    for (const nama of ['position', 'normal', ...(c.peta ? ['uv1'] : [])]) {
      const a = g.attributes[nama].array;
      let rusak = 0, luar = 0;
      for (const v of a) { if (!Number.isFinite(v)) rusak++; if (nama === 'uv1' && (v < 0 || v > 1)) luar++; }
      expect([rusak, luar], `${c.bahan} ${c.suasana} ${nama}`).toEqual([0, 0]);
    }
  }
});

test('dinding tidak punya permukaan yang berimpit', () => {
  // Dua permukaan searah di bidang yang sama menjadi bercak hitam di hitungan cahaya.
  const r = bangunRuang(denah), berimpit: string[] = [];
  for (const [n, d] of [[1, r.dinding1], [2, r.dinding2]] as const) {
    const k = d.daftar.filter(b => !b.kaca).map(b => ({ min: [b.x, b.y0, b.y], max: [b.x + b.w, b.y1, b.y + b.h] }));
    for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) for (const s of [0, 2]) for (const sisi of ['min', 'max'] as const) {
      // Sisi yang menempel di dinding luar tidak pernah terlihat.
      if ([0, s ? 13 : 18].includes(k[i][sisi][s])) continue;
      if (Math.abs(k[i][sisi][s] - k[j][sisi][s]) > 0.0015) continue;
      const luas = [0, 1, 2].filter(q => q !== s).map(q => Math.min(k[i].max[q], k[j].max[q]) - Math.max(k[i].min[q], k[j].min[q]));
      if (luas[0] > 0.005 && luas[1] > 0.005) berimpit.push(`L${n} ${'xyz'[s]}=${k[i][sisi][s].toFixed(3)} ${sisi} [${k[i].min.map(v => v.toFixed(2))}..${k[i].max.map(v => v.toFixed(2))}] [${k[j].min.map(v => v.toFixed(2))}..${k[j].max.map(v => v.toFixed(2))}]`);
    }
  }
  expect(berimpit.join('\n')).toBe('');
});
