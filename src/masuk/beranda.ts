import '@fontsource-variable/bricolage-grotesque/index.css';
import '@fontsource-variable/figtree/index.css';
import '../gaya/dasar.css';
import '../gaya/denah.css';
import '../gaya/beranda.css';
import { cafe, denah, menu } from '../data';
import { isiBeranda } from '../halaman/beranda';
import { dukung3d, nyalakanTur } from '../halaman/tur';
import { pasangKerangka } from '../tampilan/kerangka';

const main = pasangKerangka('beranda', cafe);
isiBeranda(main, cafe, denah, menu);
if (dukung3d()) void nyalakanTur(main, denah);
// Isi dibuat lewat skrip, jadi peramban belum menemukan #tur saat halaman baru dibuka.
else if (location.hash === '#tur') document.getElementById('tur')!.scrollIntoView();
