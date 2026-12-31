import { FireLight } from "./clearing";

/** Rim, lit, middle, shade */
export type Tones = [string, string, string, string];

export const FUR: Tones = ["#ffcb60", "#f08a3f", "#c65a2e", "#8b3f31"];
export const FAR_FUR: Tones = ["#c65a2e", "#8b3f31", "#6b3431", "#4e2b30"];
export const CREAM: Tones = ["#fff2c4", "#f6d6a4", "#cfae93", "#98948f"];
export const SOOT: Tones = ["#d9704a", "#54403f", "#22313a", "#14242d"];
export const FAR_SOOT: Tones = ["#6d4452", "#2a333b", "#14252e", "#0f1f28"];

export interface ToneOptions {
    /** Without the bright edge */
    noRim?: boolean;
    /** Where the shade begins */
    shade?: number;
}

/** Paints with flat tones and hard edges, as the firelight falls */
export class FoxPaint {
    constructor(
        readonly context: CanvasRenderingContext2D,
        readonly light: FireLight
    ) {}

    fill(path: Path2D, color: string): void {
        this.context.fillStyle = color;
        this.context.fill(path);
    }

    /** The shape itself is moved away from the light again and again, each time in a darker tone. width: of the light */
    tone(path: Path2D, tones: Tones, width: number, { noRim, shade = width * 1.9 }: ToneOptions = {}): void {
        const k = width * this.light.strength;
        this.inside(path, () => {
            this.fill(path, tones[noRim ? 1 : 0]);
            if (!noRim) {
                this.fillMoved(path, tones[1], 0.2 * k);
            }
            this.fillMoved(path, tones[2], (noRim ? 0.5 : 0.72) * k);
            this.fillMoved(path, tones[3], shade);
        });
    }

    inside(clip: Path2D, paint: () => void): void {
        this.context.save();
        this.context.clip(clip);
        paint();
        this.context.restore();
    }

    private fillMoved(path: Path2D, color: string, way: number): void {
        this.context.save();
        this.context.translate(-this.light.x * way, -this.light.y * way);
        this.fill(path, color);
        this.context.restore();
    }
}
