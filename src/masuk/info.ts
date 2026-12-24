import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/figtree/index.css';
import '../gaya/dasar.css';
import '../gaya/info.css';
import { cafe } from '../data';
import { isiInfo } from '../halaman/info';
import { pasangKerangka } from '../tampilan/kerangka';

isiInfo(pasangKerangka('info', cafe), cafe);
