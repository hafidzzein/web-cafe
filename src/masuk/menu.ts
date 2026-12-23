import '@fontsource-variable/bricolage-grotesque/index.css';
import '@fontsource-variable/figtree/index.css';
import '../gaya/dasar.css';
import '../gaya/menu.css';
import { cafe, menu } from '../data';
import { isiMenu } from '../halaman/menu';
import { pasangKerangka } from '../tampilan/kerangka';

isiMenu(pasangKerangka('menu', cafe), menu);
