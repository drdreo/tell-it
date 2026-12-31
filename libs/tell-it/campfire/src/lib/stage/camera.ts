import { CampFit } from "../stage.types";

/** The camp is 360 wide. The people and the fire fill this part of it, upper and lower edge */
const CONTENT: Record<CampFit, [top: number, bottom: number]> = {
    all: [64, 388],
    bare: [58, 396],
    friends: [58, 292],
    low: [0, 1]
};
/** With a little air at the sides */
const CAMP_WIDTH = 352;
const SCREEN_MARGIN = 32;
/** Height of a name tag on the screen, and when it shows the name only */
const TAG = 42;
const SMALL_TAG = 27;
/** The tag below oneself hangs lower than the feet, and there is room to spare at the top */
const LIFT = 14;
/** The horizon in camp units */
const HORIZON = 104;
/** Where the horizon is on the screen when the landscape lies as it was drawn */
const RESTING_HORIZON = 0.4;

export interface Free {
    /** The free place on the page: its edges as they are on the screen, before scrolling */
    left: number;
    top: number;
    width: number;
    height: number;
    fit: CampFit;
}

export interface Screen {
    width: number;
    height: number;
}

export interface CampPlace {
    x: number;
    y: number;
    scale: number;
    /** The middle of the free place */
    middle: number;
    /** Too little room for more than names */
    tiny: boolean;
}

/** How the camp fills the free place that a screen leaves for it */
export function placeCamp(free: Free, screen: Screen): CampPlace {
    const middle = free.left + free.width / 2;
    if (free.fit === "low") {
        // Only the heads look in from below
        const scale = Math.min(1.1, screen.height / 860);
        return { x: middle - 180 * scale, y: screen.height - 104 - 252 * scale, scale, middle, tiny: false };
    }
    const [top, bottom] = CONTENT[free.fit];
    const content = bottom - top;
    const height = Math.max(80, free.height);
    const across = Math.min(screen.width, free.width + SCREEN_MARGIN) / CAMP_WIDTH;
    const tiny = free.fit === "all" && Math.min(across, (height - 2 * TAG) / content) < 0.66;
    // Name tags keep their size on the screen, so they need the same room at every scale. Above 1 they grow with the camp
    const tag = free.fit !== "all" ? 0 : tiny ? SMALL_TAG : TAG;
    const beside = (height - 2 * tag) / content;
    const upright = beside > 1 ? height / (content + 2 * tag) : beside;
    const scale = Math.min(across, upright, 1.5);
    const lift = tag === TAG ? LIFT * Math.max(1, scale) : 0;
    return {
        x: middle - 180 * scale,
        y: free.top + (height - content * scale) / 2 - top * scale - lift,
        scale,
        middle,
        tiny
    };
}

/** Where the camp is on the screen. Moves the camp and all layers of the landscape behind it */
export class Camera {
    /** Position and scale of the camp. h: where the horizon is */
    x = 0;
    y = 0;
    s = 1;
    h = 0;
    layers: HTMLElement[] = [];

    private slot: HTMLElement | null = null;
    private fit: CampFit = "all";
    private readonly observer = new ResizeObserver(() => this.aim(this.isFirst));
    private isFirst = true;

    constructor(
        private readonly world: HTMLElement,
        private readonly camp: HTMLElement,
        private readonly onAim: () => void
    ) {}

    /** The free place of the present screen. Without one the camp stays where it is */
    setSlot(slot: HTMLElement | null, fit: CampFit): void {
        this.fit = fit;
        if (slot === this.slot) {
            this.aim(false);
            return;
        }
        this.observer.disconnect();
        this.slot = slot;
        if (slot) {
            // Observing reports once when the new screen has its layout, that is the first aim
            this.observer.observe(slot);
        }
    }

    /** jump: without the slow move */
    aim(jump: boolean): void {
        if (!this.slot?.isConnected) {
            return;
        }
        this.isFirst = false;
        const { left, top, width, height } = this.slot.getBoundingClientRect();
        const free = { left, top: top + scrollY, width, height, fit: this.fit };
        const place = placeCamp(free, { width: innerWidth, height: innerHeight });
        this.x = place.x;
        this.y = place.y;
        this.s = place.scale;
        this.h = this.y + HORIZON * this.s;

        this.world.classList.toggle("jump", jump);
        this.camp.classList.toggle("tiny", place.tiny);
        this.camp.style.transform = `translate(${this.x.toFixed(1)}px, ${this.y.toFixed(1)}px) scale(${this.s.toFixed(3)})`;
        this.camp.style.setProperty("--tag", Math.max(1, 1 / this.s).toFixed(3));
        this.moveLayers(place.middle);
        this.onAim();
    }

    /** Far layers follow the camp less than near ones */
    private moveLayers(middle: number): void {
        const resting = innerHeight * RESTING_HORIZON;
        for (const layer of this.layers) {
            const x = middle - innerWidth / 2;
            const y = resting + (this.h - resting) * Number(layer.dataset["f"]);
            layer.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        }
    }

    stop(): void {
        this.observer.disconnect();
        this.slot = null;
    }
}
