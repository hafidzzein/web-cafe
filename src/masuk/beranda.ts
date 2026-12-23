import '@fontsource-variable/bricolage-grotesque/index.css';
import '@fontsource-variable/figtree/index.css';
import '../gaya/dasar.css';
import '../gaya/denah.css';
import { cafe, denah } from '../data';
import { isiBeranda } from '../halaman/beranda';
import { pasangKerangka } from '../tampilan/kerangka';

isiBeranda(pasangKerangka('beranda', cafe), cafe, denah);
// Isi dibuat lewat skrip, jadi peramban belum menemukan #tur saat halaman baru dibuka.
if (location.hash === '#tur') document.getElementById('tur')!.scrollIntoView();
