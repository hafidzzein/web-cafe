import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/figtree/index.css';
import '../gaya/dasar.css';
import '../gaya/menu.css';
import { cafe, denah, menu } from '../data';
import { isiMenu } from '../halaman/menu';
import { bagianMenu, kakiMenu } from '../halaman/menuCerita';
import { bacaPerangkat, lemah } from '../lib/perangkat';
import { pasangKerangka } from '../tampilan/kerangka';
import { pasangPintasan } from '../tampilan/pintasanMenu';

// Perangkat lemah: tanpa gerakan hiasan dan bayangan besar.
document.documentElement.classList.toggle('hemat', lemah(bacaPerangkat()));
const main = pasangKerangka('menu', cafe);
isiMenu(main, menu, bagianMenu(cafe, denah, menu));
main.insertAdjacentHTML('afterend', kakiMenu(cafe));
pasangPintasan(main);
// Isi dibuat lewat skrip, jadi peramban belum menemukan tujuannya saat halaman baru dibuka.
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
