import '@fontsource-variable/bricolage-grotesque/index.css';
import '@fontsource-variable/figtree/index.css';
import '../gaya/dasar.css';
import { cafe } from '../data';
import { isiInfo } from '../halaman/info';
import { pasangKerangka } from '../tampilan/kerangka';

isiInfo(pasangKerangka('info', cafe), cafe);
