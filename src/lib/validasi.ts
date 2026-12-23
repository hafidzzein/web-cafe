import type { Denah, Kotak, Meja, Sisi } from '../data/tipe';
import { kotakSofa, NAMA_ZONA } from './meja';

const KURSI = 0.44;       // sisi kursi (m)
const JARAK = 0.33;       // pusat kursi dari sisi meja (m)
const TOLERANSI = 1e-6;   // benda yang bersentuhan tidak dianggap bertumpuk

function kotakKursi(m: Meja): Kotak[] {
  const sofa = kotakSofa(m);
  return (Object.entries(m.kursi) as [Sisi, number][]).flatMap(([sisi, n]) => sisi === m.sofa ? [sofa!] :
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

// Isi berkas data diketik manusia, jadi jenis tiap bagian diperiksa, bukan dipercaya dari tipe.
type Aturan = [nama: string, benar: (v: unknown) => boolean, harus: string];

const teks = (v: unknown) => typeof v === 'string' && v.trim() !== '';
const angka = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const positif = (v: unknown) => angka(v) && (v as number) > 0;
const bulat = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;
const logika = (v: unknown) => typeof v === 'boolean';
const daftarTeks = (v: unknown) => Array.isArray(v) && v.every(teks);
const angkaAtauNull = (v: unknown) => v === null || (angka(v) && (v as number) >= 0);
// JSON membaca 25.000 sebagai 25, jadi harga di bawah Rp100 (selain 0) dianggap salah ketik.
const rupiah = (v: unknown) => v === null || v === 0 || (Number.isInteger(v) && (v as number) >= 100);
const teksAtauNull = (v: unknown) => v === null || teks(v);
const salahSatu = (pilihan: unknown[]) => (v: unknown) => pilihan.includes(v);
const objek = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

const ZONA = Object.keys(NAMA_ZONA);
const CAHAYA = ['terang', 'sedang', 'lampu'];
const SISI = ['atas', 'bawah', 'kiri', 'kanan'];

const ATURAN_MEJA: Aturan[] = [
  ['id', bulat, 'angka bulat'],
  ['lantai', salahSatu([1, 2]), '1 atau 2'],
  ['zona', salahSatu(ZONA), `salah satu dari ${ZONA.join(', ')}`],
  ['x', angka, 'angka'],
  ['y', angka, 'angka'],
  ['w', positif, 'angka lebih dari 0'],
  ['h', positif, 'angka lebih dari 0'],
  ['kursi', v => objek(v) && Object.entries(v).every(([sisi, n]) => SISI.includes(sisi) && bulat(n)),
    `berisi jumlah kursi (angka bulat) di sisi ${SISI.join(', ')}`],
  ['colokan', bulat, 'angka bulat, 0 kalau tidak ada'],
  ['jenisKursi', teks, 'teks'],
  ['cahaya', salahSatu(CAHAYA), `salah satu dari ${CAHAYA.join(', ')}`],
  ['tepiTaman', logika, 'true atau false'],
  ['contoh', logika, 'true atau false'],
];

const ATURAN_MENU: Aturan[] = [
  ['id', v => typeof v === 'string' && /^[^\s"\\]+$/.test(v), 'teks tanpa spasi'],
  ['jenis', salahSatu(['makanan', 'minuman']), '"makanan" atau "minuman"'],
  ['nama', teks, 'teks'],
  ['gambar', teks, 'teks, misalnya "/menu/nama-foto.webp"'],
  ['bahan', daftarTeks, 'daftar teks, misalnya ["telur", "susu"]'],
  ['alergen', daftarTeks, 'daftar teks, [] kalau tidak ada'],
  ['vegetarian', logika, 'true atau false'],
  ['tanpaGulaTambahan', logika, 'true atau false'],
  ['harga', rupiah, 'angka rupiah tanpa titik (misalnya 25000), atau null'],
  ...['kalori', 'protein', 'gula', 'kafein'].map((nama): Aturan => [nama, angkaAtauNull, 'angka atau null']),
  ['contoh', logika, 'true atau false'],
  ['pilihan', v => v === undefined || logika(v), 'true atau false, atau dihapus kalau tidak perlu'],
  ['kredit', v => v === undefined || teks(v), 'teks, atau dihapus kalau tidak perlu'],
];

const ATURAN_CAFE: Aturan[] = [
  ['nama', teks, 'teks'],
  ['penjelas', teks, 'teks'],
  ['status', teks, 'teks'],
  ['jam', teksAtauNull, 'teks atau null'],
  ['alamat', teksAtauNull, 'teks atau null'],
  ['kontak', teksAtauNull, 'teks atau null'],
  ['media', v => Array.isArray(v) && v.every(m => objek(m) && teks(m.nama) && teks(m.url)), 'daftar berisi "nama" dan "url", [] kalau belum ada'],
];

const kotak = (v: unknown) => objek(v) && angka(v.x) && angka(v.y) && positif(v.w) && positif(v.h);
const garis = (v: unknown) => objek(v) && [v.x1, v.y1, v.x2, v.y2].every(angka);
const semua = (benar: (v: unknown) => boolean) => (v: unknown) => Array.isArray(v) && v.every(benar);
const bolehKosong = (benar: (v: unknown) => boolean) => (v: unknown) => v === undefined || benar(v);
const JENIS_AREA = [...ZONA, 'servis', 'taman'];

const ATURAN_KOTAK: Aturan[] = [
  ['x', angka, 'angka'],
  ['y', angka, 'angka'],
  ['w', positif, 'angka lebih dari 0'],
  ['h', positif, 'angka lebih dari 0'],
];

const ATURAN_LANTAI: Aturan[] = [
  ['nomor', salahSatu([1, 2]), '1 atau 2'],
  ['w', positif, 'angka lebih dari 0'],
  ['h', positif, 'angka lebih dari 0'],
  ['area', semua(a => kotak(a) && JENIS_AREA.includes((a as { jenis: string }).jenis)),
    `daftar kotak berisi x, y, w, h, dan jenis (${JENIS_AREA.join(', ')})`],
  ['dinding', semua(garis), 'daftar garis berisi x1, y1, x2, y2'],
  ['jendela', semua(garis), 'daftar garis berisi x1, y1, x2, y2'],
  ['label', semua(l => objek(l) && teks(l.teks) && angka(l.x) && angka(l.y)), 'daftar berisi teks, x, y'],
  ['bar', bolehKosong(kotak), 'berisi x, y, w, h'],
  ['rak', bolehKosong(kotak), 'berisi x, y, w, h'],
  ['pintuMasuk', bolehKosong(p => objek(p) && angka(p.x) && angka(p.y) && positif(p.w)), 'berisi x, y, w'],
];

/** Kesalahan bentuk taman, tangga, lantai, dan daftar meja. */
function periksaBentuk(d: unknown): string[] {
  if (!objek(d)) return ['denah.json: isinya harus diapit kurung kurawal { }'];
  const pesan = ['taman', 'tangga'].flatMap(nama => periksaBagian(d[nama], ATURAN_KOTAK, `denah.json, ${nama}`));
  const lantai = d.lantai;
  if (!Array.isArray(lantai)) pesan.push('denah.json: lantai harus daftar yang diapit kurung siku [ ]');
  else {
    const salah = lantai.flatMap((l, i) =>
      periksaBagian(l, ATURAN_LANTAI, `denah.json, lantai ${objek(l) && bulat(l.nomor) ? l.nomor : `ke-${i + 1}`}`));
    pesan.push(...salah);
    if (!salah.length && lantai.map(l => l.nomor).sort().join() !== '1,2') {
      pesan.push('denah.json: harus ada tepat lantai 1 dan 2 (periksa nomor)');
    }
  }
  if (!Array.isArray(d.meja)) pesan.push('denah.json: meja harus daftar yang diapit kurung siku [ ]');
  return pesan;
}

function periksaBagian(isi: unknown, aturan: Aturan[], tempat: string): string[] {
  if (!objek(isi)) return [`${tempat}: isinya harus diapit kurung kurawal { }`];
  return aturan.filter(([nama, benar]) => !benar(isi[nama])).map(([nama, , harus]) => `${tempat}: ${nama} harus ${harus}`);
}

function kembar(daftar: unknown[]): unknown[] {
  return [...new Set(daftar.filter((v, i) => v !== undefined && daftar.indexOf(v) !== i))];
}

/** Daftar kesalahan cafe.json. Kosong berarti benar. */
export function periksaCafe(c: unknown): string[] {
  return periksaBagian(c, ATURAN_CAFE, 'cafe.json');
}

/** Daftar kesalahan menu.json. Kosong berarti benar. */
export function periksaMenu(menu: unknown): string[] {
  if (!Array.isArray(menu)) return ['menu.json: isinya harus daftar yang diapit kurung siku [ ]'];
  const pesan = menu.flatMap((m, i) =>
    periksaBagian(m, ATURAN_MENU, `menu.json, ${objek(m) && teks(m.id) ? m.id : `item ke-${i + 1}`}`));
  for (const id of kembar(menu.map(m => (objek(m) ? m.id : undefined)))) pesan.push(`menu.json: id "${id}" dipakai lebih dari sekali`);
  return pesan;
}

/** Daftar kesalahan denah.json. Kosong berarti benar. */
export function periksaDenah(d: Denah): string[] {
  const pesan = periksaBentuk(d);
  // Kalau bentuk dasarnya salah, letak meja belum bisa diperiksa.
  if (pesan.length) return pesan;
  const meja: Meja[] = [];
  d.meja.forEach((m: Meja, i) => {
    const tempat = `denah.json, meja ${objek(m) && bulat(m.id) ? m.id : `ke-${i + 1}`}`;
    const salah = periksaBagian(m, ATURAN_MEJA, tempat);
    if (objek(m) && m.zona === 'bilik' && !SISI.includes(m.pintu as string)) {
      salah.push(`${tempat}: pintu harus salah satu dari ${SISI.join(', ')}`);
    }
    if (objek(m) && m.sofa !== undefined && !(objek(m.kursi) && (m.kursi as Record<string, number>)[m.sofa] > 0)) {
      salah.push(`${tempat}: sofa harus sisi yang jumlah kursinya sudah diisi (${SISI.join(', ')})`);
    }
    // Meja yang isinya salah tidak ikut pemeriksaan letak.
    if (salah.length) pesan.push(...salah);
    else meja.push(m);
  });

  for (const id of kembar(d.meja.map(m => m?.id))) pesan.push(`denah.json: Nomor ${id} dipakai lebih dari sekali (periksa id)`);

  for (const l of d.lantai) {
    // Bilik adalah satu kotak; kursinya ada di dalam.
    const benda = meja
      .filter(m => m.lantai === l.nomor)
      .sort((a, b) => a.id - b.id)
      .map(m => ({ id: m.id, kotak: [m, ...(m.zona === 'bilik' ? [] : kotakKursi(m))] as Kotak[] }));
    const tetap: [string, Kotak | undefined][] = [['taman', d.taman], ['tangga', d.tangga], ['bar', l.bar]];
    // Dinding selalu mendatar atau tegak, jadi cukup dianggap kotak setebal nol.
    const dinding: Kotak[] = l.dinding.map(g => ({
      x: Math.min(g.x1, g.x2), y: Math.min(g.y1, g.y2), w: Math.abs(g.x2 - g.x1), h: Math.abs(g.y2 - g.y1),
    }));
    const letak = (isi: string, bagian = 'x, y, w, h') => pesan.push(`denah.json: ${isi} (periksa ${bagian})`);

    benda.forEach((a, i) => {
      const keluar = a.kotak.some(k =>
        k.x < -TOLERANSI || k.y < -TOLERANSI ||
        k.x + k.w > l.w + TOLERANSI || k.y + k.h > l.h + TOLERANSI);
      if (keluar) letak(`Meja ${a.id} keluar dari lantai ${l.nomor}`);
      if (a.kotak.some(k => dinding.some(g => bertumpuk(k, g)))) letak(`Meja ${a.id} menembus dinding`, 'x, y, w, h, lantai');

      for (const [nama, t] of tetap) {
        if (t && a.kotak.some(k => bertumpuk(k, t))) letak(`Meja ${a.id} bertumpuk dengan ${nama}`);
      }
      for (const b of benda.slice(i + 1)) {
        if (a.kotak.some(p => b.kotak.some(q => bertumpuk(p, q)))) {
          letak(`Meja ${a.id} bertumpuk dengan meja ${b.id}`);
        }
      }
    });
  }
  return pesan;
}
