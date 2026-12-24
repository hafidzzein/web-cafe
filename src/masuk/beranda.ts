import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/figtree/index.css';
import '../gaya/dasar.css';
import '../gaya/denah.css';
import '../gaya/beranda.css';
import { cafe, denah, menu } from '../data';
import { isiBeranda } from '../halaman/beranda';
import { nyalakanTur, periksa3d } from '../halaman/tur';
import { bacaPerangkat, lemah, perluHemat, pilihMode } from '../lib/perangkat';
import { pasangKerangka } from '../tampilan/kerangka';

const main = pasangKerangka('beranda', cafe);
const { bisa, grafis } = periksa3d();
const perangkat = bacaPerangkat(grafis);
isiBeranda(main, cafe, denah, menu, bisa);
if (pilihMode(location.search, bisa, lemah(perangkat)) === '3d') void nyalakanTur(main, denah, perluHemat(perangkat, matchMedia('(pointer: coarse)').matches));
// Isi dibuat lewat skrip, jadi peramban belum menemukan #tur saat halaman baru dibuka.
else if (location.hash === '#tur') document.getElementById('tur')!.scrollIntoView();
