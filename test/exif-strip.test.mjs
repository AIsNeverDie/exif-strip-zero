import test from 'node:test';
import assert from 'node:assert/strict';
import { ExifRedactEngine } from '../dist/src/ExifRedactEngine.js';

test('stripMetadata removes JPEG APP1 (EXIF/GPS) and COM chunks losslessly', () => {
  // Synthetic JPEG: SOI (FF D8) + APP1 (FF E1, len 8) + COM (FF FE, len 6) + SOS/EOI (FF DA 00 02 FF D9)
  const jpeg = new Uint8Array([
    0xff, 0xd8,
    0xff, 0xe1, 0x00, 0x08, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
    0xff, 0xfe, 0x00, 0x06, 0x68, 0x69, 0x21, 0x21,
    0xff, 0xda, 0x00, 0x02, 0xff, 0xd9,
  ]);

  const engine = ExifRedactEngine.getInstance();
  const result = engine.stripMetadata(jpeg);

  assert.equal(result.isVerifiedClean, true);
  assert.ok(result.bytesSaved > 0);
  assert.deepEqual(
    Array.from(new Uint8Array(result.cleanedBuffer)),
    [0xff, 0xd8, 0xff, 0xda, 0x00, 0x02, 0xff, 0xd9],
  );
});
