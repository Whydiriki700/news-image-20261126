// news-image-20261126 — frame entry, Kamis 26 November 2026.
// Gambar starter saja: entry.png di samping file ini adalah gambar starter
// sederhana, dan halaman koran final akan menggantikan entry.png sebelum
// deadline 28 November 2026 00:00 UTC.
//
// Frame starter NI26 — gerbang ini menahan gambar apa adanya, tanpa olah-olah,
// sampai poster final datang menggantikannya.
//
// Program penjaga gerbang: memvalidasi entry.png lalu menyalinnya apa adanya
// ke folder keluaran (env MAKEFUN_OUTPUT_DIR, cadangan "/output").

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";

const scriptDir = dirname(process.argv[1]);
const entryPath = join(scriptDir, "entry.png");

if (!existsSync(entryPath)) {
  throw new Error(`entry.png tidak ditemukan di samping main.ts: ${entryPath}`);
}

const buf = readFileSync(entryPath);

// 8 byte pertama harus magic PNG.
const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (!buf.subarray(0, 8).equals(pngMagic)) {
  throw new Error("entry.png bukan berkas PNG (magic bytes tidak cocok)");
}

// Potongan pertama harus IHDR pada posisi yang benar (byte 8-11 panjang,
// byte 12-15 nama "IHDR").
if (buf.subarray(12, 16).toString("ascii") !== "IHDR") {
  throw new Error("entry.png tidak diawali potongan IHDR");
}

// Lebar dan tinggi dari IHDR (big-endian, byte 16-19 dan 20-23).
const width = buf.readUInt32BE(16);
const height = buf.readUInt32BE(20);
if (width > 1024 || height > 1024) {
  throw new Error(`ukuran gambar ${width}x${height} melebihi batas 1024x1024`);
}

// Ukuran berkas paling banyak 1 MiB.
const size = statSync(entryPath).size;
if (size > 1024 * 1024) {
  throw new Error(`ukuran berkas ${size} byte melebihi batas 1 MiB`);
}

// Trailer IEND harus ada di akhir berkas.
const iend = Buffer.from([0x49, 0x45, 0x4e, 0x44]);
if (!buf.subarray(buf.length - 8, buf.length - 4).equals(iend)) {
  throw new Error("entry.png tidak diakhiri trailer IEND");
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.png");

copyFileSync(entryPath, outPath);

// Baca kembali salinannya dan buktikan identik byte demi byte.
const copied = readFileSync(outPath);
if (!copied.equals(buf)) {
  throw new Error("salinan entry.png di folder keluaran tidak identik dengan sumbernya");
}

const sha256 = createHash("sha256").update(buf).digest("hex");
console.log(`entry.png: ${width}x${height}, ${size} byte, sha256 ${sha256}`);
console.log(`ditulis ke: ${outPath}`);
