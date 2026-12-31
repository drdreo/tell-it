import { inviteLink } from "@tell-it/utils";
import jsQR from "jsqr";
import { QrCode, qrCodeOf } from "./qr-code";

const PIXELS = 4;

/** Looks at the drawing like a camera: dark modules on light ground */
function scan({ size, path }: QrCode): string | undefined {
    const width = size * PIXELS;
    const image = new Uint8ClampedArray(width * width * 4).fill(255);
    for (const [, x, y] of path.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) {
        for (let row = 0; row < PIXELS; row++) {
            const start = ((Number(y) * PIXELS + row) * width + Number(x) * PIXELS) * 4;
            for (let pixel = 0; pixel < PIXELS; pixel++) {
                image.fill(0, start + pixel * 4, start + pixel * 4 + 3);
            }
        }
    }
    return jsQR(image, width, width, { inversionAttempts: "dontInvert" })?.data;
}

describe("qrCodeOf", () => {
    it.each(["OWLWOOD", "A", "MOONLAKE12", "Älter & ö/?", "X".repeat(64)])("opens the room %s", room => {
        const link = inviteLink("https://tell-it.drdreo.com", room);
        expect(scan(qrCodeOf(link))).toBe(link);
    });

    it("leaves an empty border of four modules", () => {
        const { size, path } = qrCodeOf("https://tell-it.drdreo.com/room/OWLWOOD");
        const places = [...path.matchAll(/M(\d+) (\d+)/g)].flatMap(([, x, y]) => [Number(x), Number(y)]);
        expect(Math.min(...places)).toBe(4);
        expect(Math.max(...places)).toBe(size - 5);
    });
});
