// Entry runner for news-image-20261126.
//
// The poster is already finished: this program does not redraw anything.
// It only checks that entry.png is a well-formed PNG, then places an
// identical copy in the output folder. No network calls, no randomness,
// so the same input always produces the same output.

import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

// The script folder is derived from argv[1], the path Node was asked to run.
// argv[1] is the honest anchor here: it points at the file actually executed,
// so entry.png is always found beside it even when the command is launched
// from a different working directory.
const scriptDir = dirname(process.argv[1] ?? "");
const sourcePath = join(scriptDir, "entry.png");

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const outputPath = join(outputDir, "entry.png");

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

if (!existsSync(sourcePath)) {
  fail(`entry.png not found next to main.ts (${sourcePath})`);
}

const bytes = readFileSync(sourcePath);

// A real PNG starts with the eight-byte signature 137 80 78 71 13 10 26 10.
const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
for (let i = 0; i < signature.length; i++) {
  if (bytes[i] !== signature[i]) {
    fail("entry.png does not start with the PNG signature");
  }
}

// A real PNG ends with the IEND chunk; its four letters sit at bytes (len-8, len-4).
const tail = bytes.subarray(bytes.length - 8, bytes.length - 4).toString("ascii");
if (tail !== "IEND") {
  fail('entry.png does not end with the "IEND" trailer');
}

mkdirSync(outputDir, { recursive: true });
// The poster is never redrawn here; it is only checked, then placed in the output folder as-is.
copyFileSync(sourcePath, outputPath);
console.log(`ok: entry.png (${bytes.length} bytes) -> ${outputPath}`);
