import type { Cafe, Denah, ItemMenu } from './tipe';
import dataCafe from './cafe.json';
import data from './denah.json';
import dataMenu from './menu.json';

export const cafe = dataCafe as Cafe;
export const denah = data as Denah;
export const menu = dataMenu as ItemMenu[];
