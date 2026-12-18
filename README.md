# exif-strip-zero

[![npm version](https://img.shields.io/npm/v/exif-strip-zero?color=cb3837&logo=npm)](https://www.npmjs.com/package/exif-strip-zero)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-success)](package.json)
[![Lossless](https://img.shields.io/badge/re--encode-0%20bit--exact-brightgreen)](src/ExifRedactEngine.ts)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/AIsNeverDie/exif-strip-zero/pulls)

**English** | [简体中文](README.zh-CN.md)

**Zero-dependency, lossless binary EXIF, GPS, XMP, IPTC & embedded thumbnail stripper** for JPEG, PNG, and WebP. Runs in **< 2 ms** in Node.js, CLI, browsers, and **n8n** without Perl (`ExifTool`) or native C++ bindings (`sharp`/`libvips`).

> Built and maintained by [Drop & Clean (BrandNew AI Studio)](https://dropcleandone.com/tools/strip-photo-gps/) — a 100% in-browser, zero-upload privacy media & document suite.

## Why `exif-strip-zero`?

- **Zero Re-encoding (Bit-Exact Lossless)**: Slices binary chunks (`APP1`/`APP13`/`COM` in JPEG, `eXIf`/`tEXt`/`iTXt` in PNG, `EXIF`/`XMP` in WebP) directly on `Uint8Array` — never decodes or re-compresses pixels.
- **Physical Thumbnail Obliteration**: Strips JPEG `APP1/IFD1` embedded thumbnails so covert thumbnail GPS coordinates never survive.
- **Zero Native Dependencies**: Pure TypeScript/JavaScript. No `ExifTool` (Perl), no `sharp`/`libvips` native builds, works everywhere.

## Quick Start

### Node.js / TypeScript
```bash
npm install exif-strip-zero
```

```js
const fs = require('node:fs');
const { ExifRedactEngine } = require('exif-strip-zero');

const engine = ExifRedactEngine.getInstance();
const bytes = new Uint8Array(fs.readFileSync('photo.jpg'));
const result = engine.stripMetadata(bytes);

fs.writeFileSync('clean.jpg', result.strippedBytes);
console.log({ removedChunks: result.removedChunks, verifiedClean: result.verifiedClean });
```

### CLI
```bash
npx exif-strip-zero photo.jpg -o clean.jpg
npx exif-strip-zero photo.jpg --inspect
```

### n8n Community Node
Includes [`n8n/ExifStrip.node.ts`](n8n/ExifStrip.node.ts) for self-hosted n8n workflows to strip GPS/camera metadata locally before uploading images to CMS, Notion, or social media.

### Chrome / Edge / Opera Extension (Zero Permissions)
[`chrome/`](chrome/) holds a Manifest V3 popup that bundles this engine and requests **no permissions and no host permissions**, makes no network calls, and saves a `-clean` copy locally.

- Load unpacked: open `chrome://extensions` → enable Developer mode → Load unpacked → pick `chrome/`
- Build the bundle + icons: `npm run build:chrome` (then zip the `chrome/` folder for store submission)
- Real-Chrome smoke test: `npm run test:chrome`

## Free In-Browser GUI (Zero Upload)

Need to strip GPS & EXIF metadata from photos without installing anything? Try **[Drop & Clean Photo EXIF & GPS Stripper](https://dropcleandone.com/tools/strip-photo-gps/)** — runs 100% in your browser's local RAM with zero server uploads.

## License

MIT © [BrandNew AI Studio](https://dropcleandone.com)
