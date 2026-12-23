import '@fontsource-variable/bricolage-grotesque/index.css';
import '@fontsource-variable/figtree/index.css';
import '../gaya/dasar.css';
import '../gaya/denah.css';
import '../gaya/meja.css';
import { cafe, denah } from '../data';
import { isiMeja } from '../halaman/meja';
import { pasangKerangka } from '../tampilan/kerangka';

isiMeja(pasangKerangka('meja', cafe), denah);
