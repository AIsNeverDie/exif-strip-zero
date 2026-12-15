import { ExifRedactEngine } from '../src/ExifRedactEngine';

declare const Buffer: { from(data: ArrayBuffer): Uint8Array };

/**
 * n8n Community Node: ExifStrip
 * Losslessly strips EXIF, GPS, XMP, IPTC, and embedded thumbnails from JPEG/PNG/WebP
 * binaries locally in Node.js memory with zero external binaries or network calls.
 */
export class ExifStrip {
  description = {
    displayName: 'EXIF & GPS Strip (Zero-Dep)',
    name: 'exifStrip',
    group: ['transform'],
    version: 1,
    description: 'Losslessly remove EXIF, GPS, XMP & embedded thumbnails from JPEG/PNG/WebP in local memory',
    defaults: { name: 'EXIF & GPS Strip' },
    inputs: ['main'],
    outputs: ['main'],
    properties: [
      {
        displayName: 'Binary Property',
        name: 'binaryPropertyName',
        type: 'string',
        default: 'data',
        required: true,
        description: 'Name of the binary property containing the image file',
      },
    ],
  };

  async execute(this: any) {
    const items = this.getInputData();
    const engine = ExifRedactEngine.getInstance();
    const returnData: any[] = [];

    for (let i = 0; i < items.length; i++) {
      const prop = this.getNodeParameter('binaryPropertyName', i) as string;
      const bin = items[i].binary?.[prop];
      if (!bin) {
        returnData.push(items[i]);
        continue;
      }
      const buffer: Uint8Array = await this.helpers.getBinaryDataBuffer(i, prop);
      const ab = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
      const result = engine.stripMetadata(ab);
      const newItem = { ...items[i], binary: { ...items[i].binary } };
      newItem.binary[prop] = await this.helpers.prepareBinaryData(
        Buffer.from(result.cleanedBuffer),
        bin.fileName || 'clean.jpg',
        bin.mimeType || 'image/jpeg',
      );
      newItem.json = {
        ...items[i].json,
        exifStripped: true,
        bytesSaved: result.bytesSaved,
        removedCategories: result.removedCategories,
        isVerifiedClean: result.isVerifiedClean,
      };
      returnData.push(newItem);
    }

    return [returnData];
  }
}
