import { encode } from "uqr";

/** Cameras need this many empty modules around the code */
const QUIET_ZONE = 4;

export interface QrCode {
    /** Width and height in modules, with the quiet zone */
    size: number;
    /** The dark modules as an SVG path */
    path: string;
}

/** Only loaded when somebody opens the invite */
export function qrCodeOf(text: string): QrCode {
    const { data, size } = encode(text, { ecc: "M", border: QUIET_ZONE });
    const path = data.flatMap((row, y) => row.map((isDark, x) => (isDark ? `M${x} ${y}h1v1h-1z` : ""))).join("");
    return { size, path };
}
