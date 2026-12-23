// Hanya fungsi yang dipakai, supaya tidak perlu memasang @types/node.
declare module 'node:fs' { export function readFileSync(p: string): Uint8Array<ArrayBuffer>; export function readFileSync(p: string, e: 'utf8'): string; }
declare module 'node:zlib' { export function gunzipSync(b: Uint8Array): Uint8Array<ArrayBuffer>; }
