const batasi = (p: number) => Math.min(1, Math.max(0, p));

export function indeksDariProgres(p: number, n: number): number {
  return Math.round(batasi(p) * (n - 1));
}

export function progresDariIndeks(i: number, n: number): number {
  return n > 1 ? i / (n - 1) : 0;
}

/** Sudut putar meja dalam derajat. */
export function sudutMeja(p: number, n: number): number {
  return batasi(p) * (n - 1) * 360 / n;
}

/** Posisi awal piring, berlawanan arah putaran meja. 0 = posisi depan. */
export function sudutPiring(i: number, n: number): number {
  return -i * 360 / n;
}
