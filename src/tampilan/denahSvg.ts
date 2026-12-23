import type { Denah, Garis, Kotak, Label, Lantai, Meja, Sisi } from '../data/tipe';
import { esc } from '../lib/html';
import { jumlahKursi, NAMA_ZONA } from '../lib/meja';

export interface OpsiDenah { cocok?: Set<number>; terpilih?: number | null; bisaKlik?: boolean }

// 1 satuan SVG = 1 meter
const n = (v: number) => Math.round(v * 1000) / 1000;

function kotak(k: Kotak, kelas: string, atribut = ''): string {
  return `<rect class="${kelas}" x="${n(k.x)}" y="${n(k.y)}" width="${n(k.w)}" height="${n(k.h)}"${atribut}/>`;
}

function garis(g: Garis, kelas: string): string {
  return `<line class="${kelas}" x1="${g.x1}" y1="${g.y1}" x2="${g.x2}" y2="${g.y2}"/>`;
}

const kursi = (x: number, y: number) => kotak({ x, y, w: 0.44, h: 0.44 }, 'kursi', ' rx=".12"');

const colokan = (x: number, y: number) => `<circle class="colokan" cx="${n(x)}" cy="${n(y)}" r=".1"/>`;

function kursiSekeliling(m: Meja): string {
  let isi = '';
  for (const [sisi, jumlah] of Object.entries(m.kursi) as [Sisi, number][]) {
    for (let i = 0; i < jumlah; i++) {
      const sejajarX = sisi === 'atas' || sisi === 'bawah';
      const cx = sejajarX ? m.x + m.w * (i + 0.5) / jumlah : sisi === 'kiri' ? m.x - 0.33 : m.x + m.w + 0.33;
      const cy = sejajarX ? (sisi === 'atas' ? m.y - 0.33 : m.y + m.h + 0.33) : m.y + m.h * (i + 0.5) / jumlah;
      isi += kursi(cx - 0.22, cy - 0.22);
    }
  }
  return isi;
}

function isiMeja(m: Meja): string {
  let isi = kursiSekeliling(m) + kotak(m, 'atas', ' rx=".06"');
  if (m.colokan > 0) {
    const mendatar = m.w > m.h;
    const posisi = Math.max(...Object.values(m.kursi));
    for (let i = 0; i < posisi; i++) {
      const bagian = (i + 0.5) / posisi;
      isi += colokan(m.x + m.w * (mendatar ? bagian : 0.5), m.y + m.h * (mendatar ? 0.5 : bagian));
    }
  }
  return isi;
}

function bukaanPintu({ x, y, w, h }: Kotak, sisi: Sisi): Kotak {
  if (sisi === 'atas' || sisi === 'bawah') return { x: x + w / 2 - 0.4, y: (sisi === 'atas' ? y : y + h) - 0.07, w: 0.8, h: 0.14 };
  return { x: (sisi === 'kiri' ? x : x + w) - 0.07, y: y + 0.6, w: 0.14, h: 0.8 };
}

// Bilik: kursi digambar di dalam kotak, `pintu` menunjukkan sisi bukaan.
function isiBilik(m: Meja): string {
  return kotak(m, 'bilik')
    + kotak({ x: m.x + 0.15, y: m.y + 0.15, w: m.w - 0.3, h: 0.45 }, 'atas')
    + kursi(m.x + m.w / 2 - 0.22, m.y + 0.75)
    + (m.pintu ? kotak(bukaanPintu(m, m.pintu), 'bukaan') : '')
    + (m.colokan > 0 ? colokan(m.x + m.w / 2, m.y + 0.37) : '');
}

// Bingkai di sekitar meja dan kursinya, tampil saat fokus keyboard.
function cincinFokus(m: Meja): string {
  const tepi = (sisi: Sisi) => (m.zona !== 'bilik' && m.kursi[sisi] ? 0.55 : 0) + 0.08;
  const x = m.x - tepi('kiri');
  const y = m.y - tepi('atas');
  return kotak({ x, y, w: m.x + m.w + tepi('kanan') - x, h: m.y + m.h + tepi('bawah') - y }, 'cincin', ' rx=".12"');
}

function gambarMeja(m: Meja, o: OpsiDenah): string {
  const terpilih = o.terpilih === m.id;
  const kelas = ['meja', o.cocok && !o.cocok.has(m.id) && 'redup', terpilih && 'terpilih'].filter(Boolean).join(' ');
  const label = `Meja ${m.id}, ${NAMA_ZONA[m.zona]}, ${jumlahKursi(m)} kursi`;
  const tombol = o.bisaKlik ? ` role="button" tabindex="0" aria-pressed="${terpilih}" aria-label="${esc(label)}"` : '';
  return `<g data-meja="${m.id}" class="${kelas}"${tombol}>`
    + (m.zona === 'bilik' ? isiBilik(m) : isiMeja(m))
    + (o.bisaKlik ? cincinFokus(m) : '')
    + '</g>';
}

// [geser x, geser y, jari-jari] dari sudut taman
const POHON = [[0.8, 0.85, 0.55], [2.7, 0.8, 0.55], [0.8, 2.9, 0.55], [2.75, 2.95, 0.5]];

// Lantai 2 hanya melihat bukaan taman dari atas.
function gambarTaman(t: Kotak, lantai: 1 | 2): string {
  return `<g class="taman taman-lantai-${lantai}">` + kotak(t, 'bukaan-taman')
    + POHON.map(([a, b, r]) => `<circle class="pohon" cx="${n(t.x + a)}" cy="${n(t.y + b)}" r="${r}"/>`).join('')
    + '</g>';
}

function gambarTangga(t: Kotak, lantai: 1 | 2): string {
  const tengah = n(t.x + t.w / 2);
  let isi = kotak(t, 'tangga');
  for (let i = 0; i <= 17; i++) {
    const y = n(t.y + t.h * i / 17);
    isi += garis({ x1: t.x, y1: y, x2: n(t.x + t.w), y2: y }, 'anak-tangga');
  }
  isi += `<path class="panah" d="M${tengah} ${n(t.y + t.h - 0.3)}V${n(t.y + 0.4)}m-.2 .3l.2 -.3l.2 .3"/>`;
  const y = lantai === 1 ? t.y + t.h + 0.5 : t.y - 0.4;
  return isi + `<text x="${tengah}" y="${n(y)}" font-size=".32">${lantai === 1 ? 'Naik' : 'Tangga'}</text>`;
}

function gambarPintuMasuk({ x, y, w }: NonNullable<Lantai['pintuMasuk']>): string {
  return '<g class="pintu-masuk">'
    + garis({ x1: x, y1: y, x2: n(x + w), y2: y }, 'ambang')
    + `<path class="daun-pintu" d="M${x} ${y}V${n(y - w)}A${w} ${w} 0 0 1 ${n(x + w)} ${y}"/>`
    + `<text x="${n(x + w / 2)}" y="${n(y + 0.62)}" font-size=".4">Masuk</text></g>`;
}

function gambarLabel(l: Label): string {
  const tegak = l.tegak ? ` transform="rotate(-90 ${l.x} ${l.y})" dominant-baseline="middle"` : '';
  return `<text x="${l.x}" y="${l.y}" font-size=".4"${tegak}>${esc(l.teks)}</text>`;
}

export function denahSvg(d: Denah, lantai: 1 | 2, o: OpsiDenah = {}): string {
  const l = d.lantai.find(x => x.nomor === lantai)!;
  return `<svg class="denah" viewBox="-.3 -.3 ${n(l.w + 0.6)} ${n(l.h + 1.2)}" role="${o.bisaKlik ? 'group' : 'img'}" aria-label="Denah lantai ${lantai}">`
    + l.area.map(a => kotak(a, `area-${a.jenis}`)).join('')
    + gambarTaman(d.taman, lantai)
    + (l.rak ? kotak(l.rak, 'rak') : '')
    + (l.bar ? kotak(l.bar, 'bar') : '')
    + d.meja.filter(m => m.lantai === lantai).map(m => gambarMeja(m, o)).join('')
    + gambarTangga(d.tangga, lantai)
    + l.dinding.map(g => garis(g, 'dinding')).join('')
    + kotak({ x: 0, y: 0, w: l.w, h: l.h }, 'dinding-luar')
    + l.jendela.map(g => garis(g, 'jendela')).join('')
    + (l.pintuMasuk ? gambarPintuMasuk(l.pintuMasuk) : '')
    + l.label.map(gambarLabel).join('')
    + '</svg>';
}
