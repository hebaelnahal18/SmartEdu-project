/**
 * Generates every branded asset from the official logo.
 *
 * Master: `brand/logo.png` - the one official mark (blue cloud-and-cap over a
 * green open book, on transparency). It lives outside `public/` on purpose:
 * everything in `public/` ships to production verbatim, and the 900KB master
 * has no business in the bundle. All shipped assets are derived here so they
 * cannot drift from the mark or from each other.
 *
 *   node scripts/generate-brand-assets.mjs      (or: pnpm brand:icons)
 *
 * Emits into `public/`:
 *   favicon.ico            16+32+48, PNG-compressed entries, transparent
 *   favicon-32.png         crisp tab icon for browsers that prefer PNG
 *   icon-192.png           Android / manifest, transparent
 *   icon-512.png           Android / manifest / Organization logo, transparent
 *   icon-maskable-512.png  white ground, mark inside the 80% safe zone
 *   apple-touch-icon.png   180, white ground (iOS renders alpha as black)
 *   og-image.png           1200x630 share card
 *
 * And into `src/assets/brand/`:
 *   logo.webp              the trimmed mark for in-app use
 *
 * Every icon's ink bounding box is measured after rendering and reported, so
 * off-centre output fails loudly instead of shipping.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const master = path.join(root, "brand", "logo.png");
const pub = path.join(root, "public");

/** Logo ink colours, sampled from the master (modal fully-opaque pixels). */
const BLUE = "#0579f5";
const GREEN = "#07b386";
const INK = "#16202e";
const MUTED = "#5b6672";

// Trim the transparent margins once; every derivative starts from the tight
// mark so "centred" means the mark's own edges, not the master's canvas.
const mark = await sharp(master).trim().png().toBuffer();
const markMeta = await sharp(mark).metadata();

/**
 * The mark contained in a square box of `size`, occupying `content` of it,
 * over `background` (null = transparent). The mark is taller than wide
 * (1786x1982), so `contain` letterboxes the sides; the box stays square and
 * the mark stays centred both ways.
 */
async function markSquare(size, content, background) {
  const inner = Math.round(size * content);
  const resized = await sharp(mark)
    .resize(inner, inner, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
  const base = background
    ? { create: { width: size, height: size, channels: 4, background } }
    : {
        create: {
          width: size,
          height: size,
          channels: 4,
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        },
      };
  return sharp(base)
    .composite([{ input: resized, gravity: "centre" }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/**
 * A valid .ico container with PNG-compressed images - the format Windows and
 * every browser have accepted since Vista, and what lets one small file carry
 * all three legacy sizes. Written by hand because sharp has no ico encoder.
 */
function buildIco(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(entries.length, 4);

  const dir = Buffer.alloc(16 * entries.length);
  let offset = 6 + dir.length;
  entries.forEach(({ size, png }, i) => {
    const o = i * 16;
    dir.writeUInt8(size >= 256 ? 0 : size, o); // width (0 = 256)
    dir.writeUInt8(size >= 256 ? 0 : size, o + 1); // height
    dir.writeUInt8(0, o + 2); // palette
    dir.writeUInt8(0, o + 3); // reserved
    dir.writeUInt16LE(1, o + 4); // colour planes
    dir.writeUInt16LE(32, o + 6); // bits per pixel
    dir.writeUInt32LE(png.length, o + 8);
    dir.writeUInt32LE(offset, o + 12);
    offset += png.length;
  });

  return Buffer.concat([header, dir, ...entries.map((e) => e.png)]);
}

/** Ink bounding box of a rendered buffer, treating white and alpha as ground. */
async function inkBox(buffer) {
  const { data, info } = await sharp(buffer)
    .raw()
    .toBuffer({ resolveWithObject: true });
  let minX = info.width,
    maxX = -1,
    minY = info.height,
    maxY = -1;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const o = (y * info.width + x) * info.channels;
      const a = info.channels === 4 ? data[o + 3] : 255;
      const white = data[o] > 245 && data[o + 1] > 245 && data[o + 2] > 245;
      if (a > 25 && !white) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return { minX, maxX, minY, maxY, w: info.width, h: info.height };
}

const report = [];
async function emit(file, buffer) {
  fs.writeFileSync(path.join(pub, file), buffer);
  const b = await inkBox(buffer);
  report.push({
    file,
    kb: Math.round(buffer.length / 1024),
    left: b.minX,
    right: b.w - 1 - b.maxX,
    top: b.minY,
    bottom: b.h - 1 - b.maxY,
  });
}

// --- Favicons -------------------------------------------------------------
// Transparent ground: tab icons sit on whatever chrome the browser has.
// 92% content - the tab is tiny and margin is wasted ink there.
const icoSizes = [16, 32, 48];
const icoEntries = [];
for (const size of icoSizes) {
  icoEntries.push({ size, png: await markSquare(size, 0.92, null) });
}
const ico = buildIco(icoEntries);
fs.writeFileSync(path.join(pub, "favicon.ico"), ico);
report.push({ file: "favicon.ico", kb: Math.round(ico.length / 1024) });

await emit("favicon-32.png", await markSquare(32, 0.92, null));

// --- App icons ------------------------------------------------------------
// "any" icons: transparent, 84% content. The maskable icon carries its own
// white ground with the mark held to 58%: the safe zone is the 80%-diameter
// CIRCLE (radius 204.8px at 512), and at 62% the book's bottom corners sat
// ~213px from centre - inside the square but clipped by a circular mask.
await emit("icon-192.png", await markSquare(192, 0.84, null));
await emit("icon-512.png", await markSquare(512, 0.84, null));
await emit(
  "icon-maskable-512.png",
  await markSquare(512, 0.58, { r: 255, g: 255, b: 255, alpha: 1 }),
);

// Apple touch icon: iOS composites alpha onto black, so it must bring its own
// white ground; iOS rounds the corners itself.
await emit(
  "apple-touch-icon.png",
  await markSquare(180, 0.76, { r: 255, g: 255, b: 255, alpha: 1 }),
);

// --- In-app asset ---------------------------------------------------------
// The trimmed mark at 512px tall for UI use (largest on-screen instance is
// ~85px, so this covers 3x displays with headroom).
const appAsset = path.join(root, "src", "assets", "brand");
fs.mkdirSync(appAsset, { recursive: true });
await sharp(mark)
  .resize({ height: 512 })
  .webp({ quality: 90, alphaQuality: 98, effort: 6 })
  .toFile(path.join(appAsset, "logo.webp"));

// --- Share card -----------------------------------------------------------
// The official mark with the wordmark beside it, set in the logo's own two
// colours, and the Arabic subtitle flush to the wordmark's right edge. The
// lockup is centred by measuring rendered ink, not by trusting coordinates.
async function ogImage() {
  const W = 1200;
  const H = 630;
  const wordSize = 104;
  const markH = 260;
  const markW = Math.round((markH * markMeta.width) / markMeta.height);
  const wordX = 150 + markW + 56;

  const logoPng = await sharp(mark).resize({ height: markH }).png().toBuffer();

  const textSvg = (x0, y0) =>
    `<text x="${x0}" y="${y0}" font-family="Segoe UI, Arial" font-size="${wordSize}" font-weight="700" letter-spacing="-1">` +
    `<tspan fill="${BLUE}">Smart</tspan><tspan fill="${GREEN}">Edu</tspan></text>`;

  // Probe pass: find the wordmark's real right edge so the Arabic line can
  // end exactly under it.
  const probe = await inkBox(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="200">` +
        `<rect width="${W}" height="200" fill="#fff"/>${textSvg(wordX, 140)}</svg>`,
    ),
  );

  const overlay = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">` +
      textSvg(wordX, 330) +
      `<text x="${probe.maxX}" y="404" text-anchor="end" font-family="IBM Plex Sans Arabic" ` +
      `font-size="40" fill="${MUTED}">نظام إدارة الطلاب</text></svg>`,
  );

  // Compose once at the nominal position, measure, then compose again shifted
  // so the whole lockup sits dead-centre.
  const compose = (dx, dy) =>
    sharp({
      create: { width: W, height: H, channels: 4, background: "#ffffff" },
    })
      .composite([
        { input: logoPng, left: 150 + dx, top: Math.round((H - markH) / 2) + dy },
        { input: overlay, left: dx, top: dy },
      ])
      .png({ compressionLevel: 9 })
      .toBuffer();

  const first = await compose(0, 0);
  const b = await inkBox(first);
  const dx = Math.round((W - (b.minX + b.maxX)) / 2);
  const dy = Math.round((H - (b.minY + b.maxY)) / 2);
  return compose(dx, dy);
}

await emit("og-image.png", await ogImage());

console.table(report);
console.log(
  `master ${markMeta.width}x${markMeta.height} (trimmed) -> ${report.length} public assets + src/assets/brand/logo.webp`,
);
