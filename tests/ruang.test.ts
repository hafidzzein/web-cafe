import { expect, test } from 'vitest';
import { denah } from '../src/data';
import { celahPintu, diDalam, dindingPenuh, jarakKeGaris, lubangi, terhalang, TINGGI } from '../src/ruang/bangunan';
import { JUMLAH_TITIK, pandanganMeja, pandanganTur, titikTerdekat } from '../src/ruang/jalur';

const luas = (k: { w: number; h: number }[]) => k.reduce((n, a) => n + a.w * a.h, 0);

test('lubang lantai tidak tertutup dan luasnya benar', () => {
  const sisa = lubangi({ x: 0, y: 0, w: 18, h: 13 }, [denah.taman, denah.tangga]);
  expect(luas(sisa)).toBeCloseTo(18 * 13 - luas([denah.taman, denah.tangga]));
  expect(sisa.some(k => diDalam({ x: 9, y: 6 }, k) || diDalam({ x: 17.3, y: 9 }, k))).toBe(false);
});
test('celah pintu dibaca dari dinding yang segaris', () => {
  expect(celahPintu(denah.lantai[0].dinding)).toHaveLength(3);
  expect(celahPintu(denah.lantai[1].dinding)).toHaveLength(3);
});
test('kamera tur tidak menembus dinding, lantai, atau perabot', () => {
  const masalah: string[] = [];
  let lama = pandanganTur(0).mata.clone();
  for (let s = 0; s <= JUMLAH_TITIK - 1; s += 0.004) {
    const { mata } = pandanganTur(s), p = { x: mata.x, y: mata.z };
    const catat = (apa: string) => masalah.push(`${s.toFixed(2)} (${p.x.toFixed(2)}, ${mata.y.toFixed(2)}, ${p.y.toFixed(2)}): ${apa}`);
    const diGedung = diDalam(p, { x: 0, y: 0, w: 18, h: 13 }, 0.3) && mata.y < 6.5;
    if (diGedung) {
      const lantai = mata.y > TINGGI + 0.4 ? 2 : 1, dasar = lantai === 2 ? TINGGI : 0;
      // Di atas pagar teras tidak ada dinding.
      const teras = lantai === 2 && diDalam(p, { x: 0, y: 8.6, w: 5, h: 4.4 }, 0.3);
      const dinding = dindingPenuh(denah, lantai).filter(g => !(teras && (g.x1 === 0 && g.x2 === 0 || g.y1 === 13 && g.y2 === 13)));
      for (const g of dinding) if (jarakKeGaris(p, g) < 0.18) catat(`dinding ${JSON.stringify(g)}`);
      if (terhalang({ x: lama.x, y: lama.z }, p, dinding)) catat('menyeberang dinding');
      if (diDalam(p, denah.taman, 0.18)) catat('kaca taman');
      if (lantai === 1 && diDalam(p, denah.lantai[0].bar!, 0.2)) catat('bar');
      for (const m of denah.meja) {
        if (m.lantai === lantai && (m.zona === 'bilik' || mata.y < dasar + 1.3) && diDalam(p, m, 0.1)) catat(`meja ${m.id}`);
      }
      const diTangga = diDalam(p, denah.tangga);
      if (diTangga) {
        const pijakan = TINGGI * (denah.tangga.y + denah.tangga.h - p.y) / denah.tangga.h;
        if (mata.y - pijakan < 1 || mata.y - pijakan > 2.3) catat(`tinggi di tangga ${(mata.y - pijakan).toFixed(2)}`);
      } else if (mata.y < dasar + 1.4 || (mata.y > 2.8 && mata.y < TINGGI + 1.2)) catat('tinggi mata');
    }
    lama = mata.clone();
  }
  expect(masalah).toEqual([]);
});
test('semua meja punya sudut kamera yang bebas', () => {
  for (const m of denah.meja) {
    const { mata } = pandanganMeja(m, denah), p = { x: mata.x, y: mata.z };
    expect(terhalang(p, { x: m.x + m.w / 2, y: m.y + m.h / 2 }, dindingPenuh(denah, m.lantai)), `meja ${m.id}`).toBe(false);
    expect(diDalam(p, denah.taman), `meja ${m.id}`).toBe(false);
    expect(pandanganTur(titikTerdekat(m)).mata.y > TINGGI).toBe(m.lantai === 2);
  }
});
