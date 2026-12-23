import { expect, test } from 'vitest';
import { buatMuatan } from '../src/lib/muatan';
import { pasangLayarMuat } from '../src/tampilan/layarMuat';

test('muatan dihitung menurut bobot dan berkas gagal tetap dihitung selesai', async () => {
  const catatan: number[] = [], pantau = buatMuatan(b => catatan.push(b));
  const satu = pantau(Promise.resolve('a'), 3), dua = pantau(Promise.reject(new Error('putus')), 1).catch(() => 'gagal');
  expect(await Promise.all([satu, dua])).toEqual(['a', 'gagal']);
  expect(catatan).toEqual([0.75, 1]);
});

test('layar muat menampilkan persen dan melepas kunci gulir saat ditutup', () => {
  const layar = pasangLayarMuat(), bilah = document.querySelector('.layar-muat [role=progressbar]')!;
  layar.maju(0.426);
  expect(bilah.getAttribute('aria-valuenow')).toBe('43');
  expect(document.documentElement.classList.contains('memuat')).toBe(true);
  layar.tutup();
  expect(document.documentElement.classList.contains('memuat')).toBe(false);
});
