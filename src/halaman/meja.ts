import { alamat } from '../lib/alamat';
import type { Denah, Meja } from '../data/tipe';
import { bacaAlamat, cocok, lepas, pasang, tulisAlamat, type Syarat } from '../lib/filterMeja';
import { jumlahKursi, NAMA_ZONA } from '../lib/meja';
import { denahSvg } from '../tampilan/denahSvg';
import { kartuMeja } from '../tampilan/kartuMeja';

type Pilihan = [syarat: Syarat, teks: string];

const KELOMPOK: [judul: string, pilihan: Pilihan[]][] = [
  ['Jumlah orang', (['1', '2', '3-4', '5-6'] as const).map(nilai => [{ kunci: 'orang', nilai }, nilai.replace('-', '–')])],
  ['Zona', (Object.keys(NAMA_ZONA) as (keyof typeof NAMA_ZONA)[]).map(nilai => [{ kunci: 'zona', nilai }, NAMA_ZONA[nilai]])],
  ['Kebutuhan', [
    [{ kunci: 'meeting', nilai: '1' }, 'Boleh meeting online'],
    [{ kunci: 'taman', nilai: '1' }, 'Tepi taman'],
    [{ kunci: 'tanpatangga', nilai: '1' }, 'Tanpa tangga'],
    [{ kunci: 'colokan', nilai: '1' }, 'Ada colokan'],
  ]],
];
const SEMUA_PILIHAN = KELOMPOK.flatMap(([, pilihan]) => pilihan);
const LANTAI = [1, 2] as const;
const PETUNJUK = '<p class="sekunder">Pilih meja di denah atau di daftar.</p>';

function namaSyarat(s: Syarat): string {
  const teks = SEMUA_PILIHAN.find(([p]) => p.kunci === s.kunci && p.nilai === s.nilai)![1];
  return s.kunci === 'orang' ? `${teks} orang` : teks;
}

function itemDaftar(m: Meja, terpilih: boolean): string {
  const colokan = m.colokan > 0 ? `${m.colokan} colokan` : 'tanpa colokan';
  return `<li><button type="button" data-pilih="${m.id}"${terpilih ? ' aria-current="true"' : ''}>`
    + `<b>Meja ${m.id}</b><span class="tersembunyi">, </span><span>${NAMA_ZONA[m.zona]}, ${jumlahKursi(m)} kursi, ${colokan}</span></button></li>`;
}

function kerangkaHalaman(contoh: string): string {
  const saring = KELOMPOK.map(([judul, pilihan], i) =>
    `<div class="kelompok" role="group" aria-labelledby="kelompok-${i}"><p id="kelompok-${i}">${judul}</p><div class="pilihan">`
    + pilihan.map(([s, teks]) => `<button type="button" data-kunci="${s.kunci}" data-nilai="${s.nilai}">${teks}</button>`).join('')
    + '</div></div>').join('');
  return '<div class="awal-halaman"><h1>Cari <em>meja</em></h1><p>Saring sesuai jumlah orang dan cara kerjamu, lalu klik mejanya di denah.</p></div><div class="cari">'
    + `<div class="saring panel">${saring}</div>`
    + `<section class="area-denah" aria-labelledby="judul-denah"><h2 id="judul-denah">Denah konsep${contoh}</h2>`
    + `<div class="lantai-pilih" role="group" aria-label="Lantai">${LANTAI.map(n => `<button type="button" data-lantai="${n}"></button>`).join('')}</div>`
    + '<p class="jumlah" aria-live="polite"></p><div id="kosong"></div>'
    + '<div class="denah-lantai"><button type="button" id="perbesar">Perbesar denah</button><div class="bingkai-denah" tabindex="0" role="region"></div>'
    + '<p class="petunjuk-geser">Geser untuk melihat seluruh denah</p></div></section>'
    + '<div id="kartu" class="panel"></div>'
    + `<section class="area-daftar" aria-labelledby="judul-daftar"><h2 id="judul-daftar">Daftar meja${contoh}</h2><div id="daftar"></div></section>`
    + '</div>';
}

export function isiMeja(main: HTMLElement, d: Denah): void {
  let k = bacaAlamat(location.search, d);
  main.innerHTML = kerangkaHalaman(d.meja.some(m => m.contoh) ? ' <span class="label-contoh">Contoh</span>' : '');
  const satu = <T extends Element = HTMLElement>(s: string) => main.querySelector<T>(s);
  const bingkai = satu('.bingkai-denah')!;
  const jumlah = satu('.jumlah')!;
  const kartu = satu('#kartu')!;

  // Digeser supaya meja terpilih ada di tengah bingkai.
  function tengahkanMeja(): void {
    const dituju = bingkai.querySelector(`[data-meja="${k.meja}"]`);
    if (!dituju) return;
    const a = dituju.getBoundingClientRect(), b = bingkai.getBoundingClientRect();
    bingkai.scrollLeft += a.left + a.width / 2 - (b.left + b.width / 2);
  }

  // Hanya bagian yang isinya berubah yang diganti. Tombol filter dan lantai tidak pernah diganti.
  // tengahkan: meja dipilih di luar denah (daftar atau alamat), jadi bisa berada di luar bingkai.
  function gambar(tengahkan = false): void {
    const aktif = document.activeElement;
    const atribut = ['data-meja', 'data-pilih'].find(a => aktif && main.contains(aktif) && aktif.hasAttribute(a));
    const fokus = atribut && `[${atribut}="${aktif!.getAttribute(atribut)}"]`;

    const hasil = d.meja.filter(m => cocok(m, k.filter));
    const diLantai = (n: 1 | 2) => hasil.filter(m => m.lantai === n);

    for (const t of main.querySelectorAll<HTMLElement>('[data-kunci]')) {
      const dipasang = k.filter.some(s => s.kunci === t.dataset.kunci && s.nilai === t.dataset.nilai);
      t.setAttribute('aria-pressed', String(dipasang));
    }
    for (const n of LANTAI) {
      const t = satu(`[data-lantai="${n}"]`)!;
      t.textContent = `Lantai ${n} (${diLantai(n).length} meja)`;
      t.setAttribute('aria-pressed', String(k.lantai === n));
    }

    const ringkasan = hasil.length
      ? `${hasil.length} meja${k.filter.length ? ' cocok' : ''}: ${diLantai(1).length} di lantai 1, ${diLantai(2).length} di lantai 2.`
      : 'Belum ada meja yang pas';
    // Teks yang sama tidak ditulis ulang supaya tidak dibacakan dua kali.
    if (jumlah.textContent !== ringkasan) jumlah.textContent = ringkasan;
    const terakhir = k.filter.at(-1);
    satu('#kosong')!.innerHTML = !hasil.length && terakhir
      ? `<button type="button" id="lepas-terakhir">Lepas "${namaSyarat(terakhir)}"</button>`
      : '';

    const geser = bingkai.scrollLeft;
    bingkai.setAttribute('aria-label', `Geser denah lantai ${k.lantai}`);
    bingkai.innerHTML = denahSvg(d, k.lantai, {
      bisaKlik: true,
      terpilih: k.meja,
      cocok: k.filter.length ? new Set(hasil.map(m => m.id)) : undefined,
    });
    // Lapisan paling atas untuk cincin fokus, supaya tidak tertutup meja tetangga.
    const cincin = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    cincin.setAttribute('class', 'cincin-atas');
    bingkai.querySelector('svg')!.append(cincin);
    bingkai.scrollLeft = geser;
    if (tengahkan) tengahkanMeja();

    satu('#daftar')!.innerHTML = LANTAI.filter(n => diLantai(n).length)
      .map(n => `<h3>Lantai ${n}</h3><ul>${diLantai(n).map(m => itemDaftar(m, m.id === k.meja)).join('')}</ul>`)
      .join('');

    const terpilih = d.meja.find(m => m.id === k.meja);
    kartu.innerHTML = terpilih
      ? kartuMeja(terpilih, cocok(terpilih, k.filter)) + `<p><a class="tombol" href="${alamat(`/?meja=${terpilih.id}`)}">Lihat di 3D</a></p>`
      : PETUNJUK;

    if (fokus) satu<HTMLElement | SVGElement>(fokus)?.focus({ preventScroll: true });
  }

  function ubah(baru: Partial<typeof k>, tengahkan = false): void {
    k = { ...k, ...baru };
    history.replaceState(null, '', location.pathname + tulisAlamat(k) + location.hash);
    gambar(tengahkan);
  }

  function pilih(id: number, tengahkan = false): void {
    ubah({ meja: id, lantai: d.meja.find(m => m.id === id)!.lantai }, tengahkan);
    // Di layar sempit kartu ada di bawah denah dan bisa berada di luar layar.
    const { top, bottom } = kartu.getBoundingClientRect();
    if (top >= 0 && bottom <= innerHeight) return;
    const diam = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    kartu.scrollIntoView?.({ block: 'nearest', behavior: diam ? 'auto' : 'smooth' });
  }

  main.addEventListener('click', e => {
    const t = (e.target as Element).closest<HTMLElement | SVGElement>('button, [data-meja]');
    if (!t) return;
    const { kunci, nilai, lantai, pilih: dariDaftar, meja: dariDenah } = t.dataset;
    if (kunci) {
      const [syarat] = SEMUA_PILIHAN.find(([s]) => s.kunci === kunci && s.nilai === nilai)!;
      ubah({ filter: t.getAttribute('aria-pressed') === 'true' ? lepas(k.filter, syarat.kunci) : pasang(k.filter, syarat) });
    } else if (lantai) {
      const n = lantai === '2' ? 2 : 1;
      // Meja terpilih selalu ada di lantai yang tampil, jadi alamat tidak bertentangan.
      if (n !== k.lantai) ubah({ lantai: n, meja: null });
    } else if (t.id === 'perbesar') {
      const besar = t.parentElement!.classList.toggle('diperbesar');
      t.textContent = besar ? 'Kecilkan denah' : 'Perbesar denah';
      if (besar) tengahkanMeja();
    } else if (t.id === 'lepas-terakhir') {
      const dilepas = k.filter.at(-1)!;
      ubah({ filter: lepas(k.filter, dilepas.kunci) });
      // Tombolnya sudah hilang: fokus ke penggantinya, atau ke filter yang baru dilepas.
      (satu('#lepas-terakhir') ?? satu(`[data-kunci="${dilepas.kunci}"][data-nilai="${dilepas.nilai}"]`))?.focus();
    } else if (dariDaftar ?? dariDenah) {
      pilih(Number(dariDaftar ?? dariDenah), dariDaftar !== undefined);
    }
  });

  main.addEventListener('keydown', e => {
    const t = (e.target as Element).closest<SVGElement>('[data-meja]');
    if (!t || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    pilih(Number(t.dataset.meja));
  });

  main.addEventListener('focusin', e => {
    const asli = (e.target as Element).closest('[data-meja]')?.querySelector('.cincin');
    if (!asli) return;
    const atas = satu('.cincin-atas')!;
    for (const a of ['x', 'y', 'width', 'height', 'rx']) atas.setAttribute(a, asli.getAttribute(a)!);
  });

  gambar(true);
}
