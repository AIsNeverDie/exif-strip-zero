/**
 * ExifRedactEngine.ts
 * Almond (Drop & Clean) - Phase 8: Photo EXIF & Hardware Metadata Privacy Engine
 *
 * Architectural & Security Invariants:
 * 1. 100% Local In-Browser Sandbox (0 network outbound requests, zero server dependencies).
 * 2. Zero-Re-encode Binary Slicing:
 *    - Never uses Canvas re-encoding (avoids lossy compression, pixel resampling, and color gamut drift).
 *    - Direct in-place slicing on ArrayBuffer/Uint8Array segments and chunks.
 *    - 100% bit-for-bit identical image entropy payload (lossless quality guaranteed, < 2ms runtime).
 * 3. Deep Physical Obliteration of Embedded Thumbnails:
 *    - Slices APP1/IFD1 entirely, preventing covert thumbnail GPS leakage.
 * 4. Multi-format support:
 *    - JPEG: Slices APP1 (EXIF/XMP), APP13 (Photoshop IPTC), COM (Comments), preserves APP0/ICC.
 *    - PNG: Slices eXIf, tEXt, zTXt, iTXt (XMP), tIME, preserves IHDR/PLTE/IDAT/IEND/iCCP.
 *    - WebP: Slices EXIF, XMP chunks, recalculates RIFF size, clears VP8X flags.
 * 5. Dual-Assertion Verification:
 *    - Stripped buffers are immediately re-inspected to guarantee 0 remaining sensitive tags.
 */
export interface ExifGpsCoordinate {
    latitude: number;
    longitude: number;
    altitude?: number;
    latitudeRef: 'N' | 'S';
    longitudeRef: 'E' | 'W';
    mapUrl?: string;
    hasAltitude: boolean;
}
export interface ExifDeviceProfile {
    make?: string;
    model?: string;
    lensModel?: string;
    serialNumber?: string;
    software?: string;
}
export interface ExifTemporalProfile {
    dateTimeOriginal?: string;
    dateTimeDigitized?: string;
    modifyDate?: string;
}
export interface ExifCreatorProfile {
    artist?: string;
    copyright?: string;
    userComment?: string;
}
export interface ExifExposureProfile {
    iso?: number;
    fNumber?: number;
    exposureTime?: string;
    focalLength?: number;
}
export interface ExifAuditReport {
    format: 'jpeg' | 'png' | 'webp' | 'unknown';
    hasExif: boolean;
    hasGps: boolean;
    hasHardwareFingerprint: boolean;
    hasSoftwareFootprint: boolean;
    riskLevel: 'high' | 'medium' | 'safe';
    gps?: ExifGpsCoordinate;
    device?: ExifDeviceProfile;
    temporal?: ExifTemporalProfile;
    creator?: ExifCreatorProfile;
    exposure?: ExifExposureProfile;
    totalSensitiveTagsCount: number;
    rawTags: Record<string, string | number>;
}
export interface ExifStripOptions {
    mode?: 'full' | 'privacy-only';
    preserveIccProfile?: boolean;
}
export interface ExifStripResult {
    cleanedBuffer: ArrayBuffer;
    originalBytes: number;
    cleanedBytes: number;
    bytesSaved: number;
    removedTagsCount: number;
    removedCategories: string[];
    isVerifiedClean: boolean;
    format: 'jpeg' | 'png' | 'webp';
}
export declare class ExifRedactEngine {
    private static instance;
    static getInstance(): ExifRedactEngine;
    /**
     * Detect container format from first few magic bytes
     */
    detectFormat(buffer: ArrayBuffer): 'jpeg' | 'png' | 'webp' | 'unknown';
    /**
     * Inspect and extract structured sensitive metadata report
     */
    inspectMetadata(buffer: ArrayBuffer): ExifAuditReport;
    /**
     * Physically strip metadata using zero-re-encode binary slicing
     */
    stripMetadata(buffer: ArrayBuffer, options?: ExifStripOptions): ExifStripResult;
    /**
     * Dual-Assertion: guarantees that cleaned buffer contains 0 sensitive tags
     */
    verifyClean(buffer: ArrayBuffer): boolean;
    private extractJpegMetadata;
    private stripJpegMetadata;
    private extractPngMetadata;
    private stripPngMetadata;
    private extractWebpMetadata;
    private stripWebpMetadata;
    private parseTiffHeader;
    private parseIfd;
    private readAscii;
    private readRationals;
    private mergeUint8Arrays;
}
