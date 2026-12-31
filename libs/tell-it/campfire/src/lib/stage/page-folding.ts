import { Lifetime } from "./lifetime";
import { isStill, soft } from "./motion";
import { foldedPaths, foldsOf } from "./page-folds";
import { PlanePose } from "./plane-places";

const FOLDING_TIME = 980;
/** How high above the resting place the folded page arrives, in camp units */
const ABOVE_GROUND = 26;
const DRAWING = `<svg viewBox="-100 -100 200 200"><path class="p0"/><path class="wl"/><path class="wr"/><path class="kl"/><path class="kr"/></svg><p></p>`;

interface Camera {
    readonly x: number;
    readonly y: number;
    readonly s: number;
}

/** The page somebody wrote on, over everything else on the screen */
class FoldingPage {
    readonly element = document.createElement("div");
    private readonly parts: SVGPathElement[];
    private readonly words: HTMLElement;
    private readonly unit: number;
    private readonly folds: ReturnType<typeof foldsOf>;
    private readonly start: { x: number; y: number };

    constructor(text: string, from: DOMRect) {
        const width = Math.min(from.width, 420);
        const halfWidth = width / 2;
        const halfHeight = Math.min(width * 0.72, 260) / 2;
        this.unit = Math.max(halfWidth, halfHeight) / 100;
        const w = halfWidth / this.unit;
        const h = halfHeight / this.unit;
        this.folds = foldsOf(w, h);
        const middle = from.top + from.height / 2;
        this.start = {
            x: from.left + from.width / 2,
            y: Math.max(halfHeight + 12, Math.min(innerHeight - halfHeight, middle))
        };

        this.element.className = "folding";
        this.element.setAttribute("aria-hidden", "true");
        this.element.innerHTML = DRAWING;
        this.parts = Array.from(this.element.querySelectorAll("path"));
        this.words = this.element.lastElementChild as HTMLElement;
        this.words.textContent = text;
        this.words.style.width = `${(w * 2 - 24).toFixed(0)}px`;
        this.words.style.maxHeight = `${(h * 2 - 20).toFixed(0)}px`;
        this.words.style.fontSize = `${(24 / this.unit).toFixed(1)}px`;
        this.words.style.left = `${(12 - w).toFixed(0)}px`;
        this.words.style.top = `${(10 - h).toFixed(0)}px`;
    }

    /** k: from 0 to 1. to: where the plane will lie on the screen */
    show(k: number, to: { x: number; y: number; size: number }): void {
        foldedPaths(this.folds, k).forEach((path, i) => this.parts[i].setAttribute("d", path));
        const way = soft(Math.max(0, (k - 0.3) / 0.7));
        const size = this.unit + ((to.size * 26) / 50 - this.unit) * way;
        const x = this.start.x + (to.x - this.start.x) * way;
        const y = this.start.y + (to.y - this.start.y) * way - Math.sin(Math.PI * way) * 24;
        this.words.style.opacity = String(Math.max(0, 1 - k * 5));
        this.element.style.transform =
            `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(way * 24).toFixed(1)}deg) ` +
            `scale(${size.toFixed(3)})`;
    }
}

/** Folds the page into a plane that lands at this place of the camp. Done when it has landed */
export function foldPage(
    text: string,
    from: DOMRect,
    place: PlanePose,
    camera: Camera,
    lifetime: Lifetime
): Promise<void> {
    // Nobody would see it, and a hidden page gets no pictures
    if (isStill() || document.hidden || lifetime.isOver) {
        return Promise.resolve();
    }
    const page = new FoldingPage(text, from);
    document.body.append(page.element);
    return new Promise(resolve => {
        const finish = () => {
            page.element.remove();
            forget();
            resolve();
        };
        const forget = lifetime.atEnd(finish);
        const start = performance.now();
        lifetime.animate(now => {
            const k = Math.min(1, Math.max(0, now - start) / FOLDING_TIME);
            page.show(k, {
                x: camera.x + place.x * camera.s,
                y: camera.y + (place.y - ABOVE_GROUND) * camera.s,
                size: (place.size + 0.12) * camera.s
            });
            if (k < 1 && !document.hidden) {
                return true;
            }
            finish();
            return false;
        });
    });
}
