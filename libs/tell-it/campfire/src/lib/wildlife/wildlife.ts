import { PATH, lightAt } from "./clearing";
import { Fox } from "./fox";
import { drawFox } from "./fox-drawing";
import { FoxMind } from "./fox-mind";
import { FoxPaint } from "./fox-paint";
import { clamp } from "./numbers";

/** The picture of the fox in camp units, and where its feet stand in it */
const WIDTH = 104;
const HEIGHT = 82;
const FEET = { x: 52, y: 70 };

interface Camera {
    readonly s: number;
}

interface Fire {
    readonly heat: number;
    readonly t: number;
}

/** A fox that visits the fire. It can be tapped */
export class Wildlife {
    private readonly fox = new Fox();
    private readonly mind = new FoxMind(this.fox, () => {
        const half = innerWidth / 2 / this.camera.s;
        return [180 - half, 180 + half];
    });
    private readonly box = document.createElement("div");
    private readonly canvas = document.createElement("canvas");
    private readonly touch = document.createElement("i");
    private readonly context = this.canvas.getContext("2d");
    private isAsleep = false;

    constructor(
        camp: HTMLElement,
        private readonly camera: Camera,
        private readonly fire: Fire
    ) {
        this.box.className = "wild";
        this.box.setAttribute("aria-hidden", "true");
        this.box.style.display = "none";
        this.box.append(this.canvas, this.touch);
        this.placeTouch(false);
        this.touch.addEventListener("click", () => this.mind.poke());
        camp.append(this.box);
    }

    /** calm: a story is read or somebody writes */
    step(dt: number, calm: boolean): void {
        this.mind.calm = calm;
        this.mind.tick(dt);
        this.draw();
    }

    /** Reduced motion: it sits there and looks at the fire */
    sitStill(): void {
        this.mind.state = "sit";
        this.fox.x = 121;
        this.fox.y = PATH + 1;
        this.fox.pose("sit", { look: 34 });
        this.fox.snap();
        this.draw();
    }

    startle(): void {
        this.mind.startle();
    }

    remove(): void {
        this.box.remove();
    }

    private draw(): void {
        const { fox, mind, context, canvas } = this;
        this.box.style.display = mind.state === "away" ? "none" : "";
        if (mind.state === "away" || !context) {
            return;
        }
        const sharpness = clamp(this.camera.s * (window.devicePixelRatio || 1), 1, 3);
        const width = Math.round(WIDTH * sharpness);
        if (canvas.width !== width) {
            canvas.width = width;
            canvas.height = Math.round(HEIGHT * sharpness);
        }
        // The picture moves by whole pixels, the fox by parts of a pixel in it
        const k = canvas.width / WIDTH;
        const x = Math.round((fox.x - FEET.x) * k) / k;
        const y = Math.round((fox.y - FEET.y) * k) / k;
        this.box.style.transform = `translate(${x}px, ${y}px)`;
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.setTransform(fox.scale * k, 0, 0, fox.scale * k, (fox.x - x) * k, (fox.y - y) * k);
        fox.head = drawFox(new FoxPaint(context, lightAt(fox.x, this.flicker())), fox).head;
        this.placeTouch(mind.state === "asleep");
    }

    private flicker(): number {
        const { heat, t } = this.fire;
        return clamp(heat - 0.8, -0.4, 0.6) + 0.28 * Math.sin(t * 6.7) * Math.sin(t * 2.9);
    }

    private placeTouch(asleep: boolean): void {
        if (this.touch.style.width && this.isAsleep === asleep) {
            return;
        }
        this.isAsleep = asleep;
        const top = FEET.y - (asleep ? 26 : 42);
        this.touch.style.cssText = `left:${FEET.x - 30}px;top:${top}px;width:60px;height:${asleep ? 32 : 48}px`;
    }
}
