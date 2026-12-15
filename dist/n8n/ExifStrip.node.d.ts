/**
 * n8n Community Node: ExifStrip
 * Losslessly strips EXIF, GPS, XMP, IPTC, and embedded thumbnails from JPEG/PNG/WebP
 * binaries locally in Node.js memory with zero external binaries or network calls.
 */
export declare class ExifStrip {
    description: {
        displayName: string;
        name: string;
        group: string[];
        version: number;
        description: string;
        defaults: {
            name: string;
        };
        inputs: string[];
        outputs: string[];
        properties: {
            displayName: string;
            name: string;
            type: string;
            default: string;
            required: boolean;
            description: string;
        }[];
    };
    execute(this: any): Promise<any[][]>;
}
