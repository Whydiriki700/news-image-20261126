import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

// The folder that holds this script is taken from the invoked path, so the
// entry image is always found next to the script no matter where the
// process is started from.
const scriptFolder = dirname(resolve(process.argv[1]));
const sourceImage = join(scriptFolder, "entry.png");
const targetFolder = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const targetImage = join(targetFolder, "entry.png");

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

if (!existsSync(sourceImage)) {
  fail(`entry image not found at ${sourceImage}`);
}

// A valid PNG starts with its fixed 8 byte signature and ends with the
// IEND chunk: the 4 bytes right before the final 4 bytes spell "IEND".
const expectedSignature = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const data = readFileSync(sourceImage);
if (data.length < 12) {
  fail("entry image is too short to be a PNG");
}
if (!data.subarray(0, 8).equals(expectedSignature)) {
  fail("entry image does not start with the PNG signature");
}
const trailer = data.subarray(data.length - 8, data.length - 4).toString("ascii");
if (trailer !== "IEND") {
  fail('entry image does not end with the "IEND" trailer');
}

// The output is an exact byte copy of the input: same bytes in, same bytes
// out, every run, with no network access involved.
// Byte-for-byte copy on purpose: the published entry must never drift
// between runs, so what is checked in is exactly what gets submitted.
copyFileSync(sourceImage, targetImage);
console.log(`copied ${sourceImage} to ${targetImage} (${data.length} bytes)`);
process.exit(0);
