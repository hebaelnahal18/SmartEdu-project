/**
 * Re-encodes the bitmap assets under `src/assets` to WebP.
 *
 *   node scripts/optimize-images.mjs          # write .webp next to the source
 *   node scripts/optimize-images.mjs --prune  # ...and delete the originals
 *
 * Pixel dimensions are preserved exactly. That matters more here than it
 * normally would: most of these are Figma crop windows, positioned by
 * percentage offsets against the source's own size, so resizing would move
 * every crop. Only the encoding changes.
 *
 * Idempotent - once the PNGs are gone this is a no-op.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const assets = path.join(root, "src", "assets");
const prune = process.argv.includes("--prune");

const sources = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else if (/\.(png|jpe?g)$/i.test(entry.name)) sources.push(p);
  }
})(assets);

let before = 0;
let after = 0;
const rows = [];

for (const src of sources) {
  const dest = src.replace(/\.(png|jpe?g)$/i, ".webp");
  const meta = await sharp(src).metadata();

  await sharp(src)
    .webp({
      quality: 85,
      // Alpha is carried at a higher quality than colour: several of these are
      // cut-out marks whose edges would fringe against the page otherwise.
      alphaQuality: 95,
      effort: 6,
    })
    .toFile(dest);

  const a = fs.statSync(src).size;
  const b = fs.statSync(dest).size;
  before += a;
  after += b;

  const out = await sharp(dest).metadata();
  if (out.width !== meta.width || out.height !== meta.height) {
    throw new Error(`dimension drift on ${src}: ${meta.width}x${meta.height} -> ${out.width}x${out.height}`);
  }

  rows.push({
    file: path.relative(root, dest).split(path.sep).join("/"),
    from: `${Math.round(a / 1024)}KB`,
    to: `${Math.round(b / 1024)}KB`,
    saved: `${Math.round((1 - b / a) * 100)}%`,
  });

  if (prune) fs.unlinkSync(src);
}

rows.sort((x, y) => Number.parseInt(y.from) - Number.parseInt(x.from));
console.table(rows);
console.log(
  `total ${(before / 1048576).toFixed(2)}MB -> ${(after / 1048576).toFixed(2)}MB ` +
    `(${Math.round((1 - after / before) * 100)}% smaller across ${rows.length} files)`,
);
if (!prune) console.log("originals kept; re-run with --prune to remove them");
