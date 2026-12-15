#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { ExifRedactEngine } = require('../dist/src/ExifRedactEngine.js');

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('-h') || args.includes('--help')) {
  console.log('Usage: exif-strip <input-image> [-o <output-image>] [--inspect]');
  process.exit(0);
}

const inputPath = path.resolve(args[0]);
const inspectOnly = args.includes('--inspect');
const outIdx = args.indexOf('-o');
const outputPath = outIdx >= 0 && args[outIdx + 1] ? path.resolve(args[outIdx + 1]) : inputPath;

const bytes = new Uint8Array(fs.readFileSync(inputPath));
const engine = ExifRedactEngine.getInstance();

if (inspectOnly) {
  console.log(JSON.stringify(engine.inspectMetadata(bytes), null, 2));
  process.exit(0);
}

const result = engine.stripMetadata(bytes);
fs.writeFileSync(outputPath, new Uint8Array(result.cleanedBuffer));
console.log(
  `Stripped ${result.bytesSaved} bytes (${result.removedCategories.join(', ') || 'none'}) -> ${outputPath} (isVerifiedClean=${result.isVerifiedClean})`
);
