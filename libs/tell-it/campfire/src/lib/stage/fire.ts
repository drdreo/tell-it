/** The picture of the fire in camp units, and where its foot is in it */
const WIDTH = 260;
const HEIGHT = 400;
const FOOT = { x: 130, y: 380 };

/** x: from the middle, w: half width, h: part of the full height, p: phase, s: speed */
interface Tongue {
    x: number;
    w: number;
    h: number;
    p: number;
    s: number;
}

const TONGUES: Tongue[] = [
    { x: 0, w: 31, h: 1, p: 0, s: 1 },
    { x: -19, w: 22, h: 0.7, p: 2.1, s: 1.13 },
    { x: 18, w: 23, h: 0.77, p: 4.2, s: 0.92 },
    { x: -33, w: 13, h: 0.42, p: 1.2, s: 1.3 },
    { x: 32, w: 13, h: 0.47, p: 5.3, s: 1.21 },
    { x: 7, w: 18, h: 0.88, p: 3.3, s: 1.07 }
];
/** The two small ones at the edge have no hot core */
const OUTER_TONGUES = [3, 4];

/** Every tongue is painted from dark red to pale yellow, each coat smaller than the one below */
interface Coat {
    color: string;
    width: number;
    height: number;
}

const COATS: Coat[] = [
    { color: "#dd4327", width: 1, height: 1 },
    { color: "#f46d2b", width: 0.82, height: 0.83 },
    { color: "#ff9d38", width: 0.63, height: 0.66 },
    { color: "#ffcb60", width: 0.43, height: 0.47 },
    { color: "#fff2c4", width: 0.24, height: 0.27 }
];
/** From this coat on it is the core: fewer tongues, closer together */
const CORE = 3;
const HOTTEST = 4;

/** A drop of flame that breaks away. a: age from 0 to 1 */
interface Wisp {
    x: number;
    y: number;
    r: number;
    a: number;
    v: number;
    p: number;
}

interface Spark {
    x: number;
    y: number;
    v: number;
    vx: number;
    a: number;
    life: number;
    r: number;
    p: number;
}

const MOST_SPARKS = 90;
/** Seconds between two looks at how bright the fire is */
const FLICKER = 0.13;

const around = (range: number) => (Math.random() - 0.5) * range;

export class Fire {
    /** Its clock in seconds */
    t = 3;
    heat = 0.8;
    /** How hot it gets by itself */
    want = 0.8;
    /** 1 lively, lower is calmer, 0 stands still */
    speed = 1;
    /** 0, 1 or 2: how bright it is right now */
    flick = 1;

    private gust = 0;
    private wisps: Wisp[] = [];
    private sparks: Spark[] = [];
    private sinceFlicker = 0;
    private readonly pen: CanvasRenderingContext2D | null;

    constructor(private readonly canvas: HTMLCanvasElement) {
        this.pen = canvas.getContext("2d");
    }

    /** Sharp enough for the size of the camp on this screen. Small changes are not worth a new canvas */
    fitTo(scale: number): boolean {
        const width = Math.round(WIDTH * Math.min(2, scale * (window.devicePixelRatio || 1)));
        const { canvas } = this;
        if (Math.abs(canvas.width - width) <= 40 && canvas.height >= canvas.width) {
            return false;
        }
        canvas.width = width;
        canvas.height = Math.round((width * HEIGHT) / WIDTH);
        return true;
    }

    /** Bends the flames for a moment. Negative: they duck */
    blow(gust: number): void {
        this.gust = gust;
    }

    stir(sparks: number): void {
        this.gust = Math.min(0.9, this.gust + (sparks > 12 ? 0.55 : 0.35));
        for (let i = 0; i < sparks; i++) {
            this.addSpark(true);
        }
    }

    /** The still picture of a fire that has burned for a while */
    settle(): void {
        this.heat = this.want;
        this.paint(0);
    }

    /** True when it got brighter or darker. Asked by the clock of the wall, not of the fire */
    flicker(dt: number): boolean {
        this.sinceFlicker += dt;
        if (this.sinceFlicker < FLICKER) {
            return false;
        }
        this.sinceFlicker %= FLICKER;
        const glow = 1 + (this.heat - this.want) * 2 + Math.sin(this.t * 5.1) * 0.7 + Math.sin(this.t * 11.7) * 0.55;
        const flick = Math.max(0, Math.min(2, Math.round(glow)));
        const changed = flick !== this.flick;
        this.flick = flick;
        return changed;
    }

    paint(dt: number): void {
        this.t += dt;
        this.heat += (this.want + this.gust - this.heat) * Math.min(1, dt * 4);
        this.gust *= Math.exp(-dt * 2.6);
        const height = 54 + this.heat * 48;
        this.letLoose(dt, height);
        this.wisps = this.wisps.filter(wisp => (wisp.a += dt * 1.5) < 1);
        this.sparks = this.sparks.filter(spark => (spark.a += dt / spark.life) < 1);
        this.sparks.forEach(spark => this.moveSpark(spark, dt));

        const { pen } = this;
        if (!pen) {
            return;
        }
        const k = this.canvas.width / WIDTH;
        pen.setTransform(k, 0, 0, k, 0, 0);
        pen.clearRect(0, 0, WIDTH, HEIGHT);
        COATS.forEach((coat, index) => this.paintCoat(pen, coat, index, height));
        this.sparks.forEach(spark => paintSpark(pen, spark));
        pen.globalAlpha = 1;
    }

    /** New wisps and sparks */
    private letLoose(dt: number, height: number): void {
        if (!dt) {
            return;
        }
        if (Math.random() < dt * 1.5) {
            this.wisps.push({
                x: FOOT.x + around(26),
                y: FOOT.y - height * (0.78 + Math.random() * 0.15),
                r: 4 + Math.random() * 4.5,
                a: 0,
                v: 34 + Math.random() * 22,
                p: Math.random() * 6
            });
        }
        if (this.sparks.length < MOST_SPARKS && Math.random() < dt * (3 + this.heat * 5)) {
            this.addSpark(false);
        }
    }

    private addSpark(burst: boolean): void {
        this.sparks.push({
            x: FOOT.x + around(40),
            y: FOOT.y - 30 - Math.random() * 40,
            v: (burst ? 90 : 46) + Math.random() * 60,
            vx: around(burst ? 90 : 16),
            a: 0,
            life: 2.2 + Math.random() * 2.6,
            r: 1.1 + Math.random() * 1.5,
            p: Math.random() * 6
        });
    }

    private moveSpark(spark: Spark, dt: number): void {
        spark.v *= 1 - dt * 0.25;
        spark.y -= spark.v * dt;
        spark.x += (spark.vx + Math.sin(this.t * 2.2 + spark.p) * 13) * dt;
    }

    private paintCoat(pen: CanvasRenderingContext2D, coat: Coat, index: number, height: number): void {
        const isCore = index >= CORE;
        pen.fillStyle = coat.color;
        pen.beginPath();
        TONGUES.forEach((tongue, i) => {
            if ((isCore && OUTER_TONGUES.includes(i)) || (index >= HOTTEST && i % 2 !== 0)) {
                return;
            }
            const near = isCore ? { ...tongue, x: tongue.x * 0.8 } : tongue;
            this.traceTongue(pen, near, isCore ? coat.width * 1.28 : coat.width, coat.height, height);
        });
        if (!isCore) {
            this.wisps.forEach(wisp => traceWisp(pen, wisp, index));
        }
        pen.fill("nonzero");
    }

    /** A flame with a spine that moves: it sways more towards the tip */
    private traceTongue(pen: CanvasRenderingContext2D, tongue: Tongue, wide: number, high: number, full: number): void {
        const steps = 9;
        const { x, p, s } = tongue;
        const { t } = this;
        const height =
            full * tongue.h * (0.86 + 0.1 * Math.sin(t * 2.9 * s + p) + 0.07 * Math.sin(t * 6.7 * s + p * 2));
        const width = tongue.w * wide * (0.78 + this.heat * 0.26);
        const left: [number, number][] = [];
        const right: [number, number][] = [];
        for (let i = 0; i <= steps; i++) {
            const u = i / steps;
            const k = u * high;
            const sway = 0.62 * Math.sin(k * 4.4 - t * 4.6 * s + p) + 0.3 * Math.sin(k * 8.2 - t * 7.9 * s + p * 1.7);
            const middle = FOOT.x + x * (1 - 0.5 * k) + Math.pow(k, 1.35) * 21 * sway;
            const y = FOOT.y - k * height;
            const half = width * Math.pow(1 - u, 0.82) * (0.74 + 2.1 * u * Math.exp(-3.4 * u));
            left.push([middle - half, y]);
            right.unshift([middle + half, y]);
        }
        const outline = [...left, ...right.slice(1)];
        const last = outline.length - 1;
        const between = (i: number): [number, number] => [
            (outline[i][0] + outline[i + 1][0]) / 2,
            (outline[i][1] + outline[i + 1][1]) / 2
        ];
        const bottom: [number, number] = [FOOT.x + x, FOOT.y + width * 0.36];
        pen.moveTo(...bottom);
        pen.quadraticCurveTo(outline[0][0], FOOT.y + width * 0.3, ...between(0));
        for (let i = 1; i < last; i++) {
            if (i === steps) {
                pen.lineTo(...outline[i]);
            } else {
                pen.quadraticCurveTo(...outline[i], ...between(i));
            }
        }
        pen.quadraticCurveTo(outline[last][0], FOOT.y + width * 0.3, ...bottom);
    }
}

function traceWisp(pen: CanvasRenderingContext2D, wisp: Wisp, coat: number): void {
    const r = wisp.r * (1 - wisp.a) * (1 - coat * 0.3);
    if (r <= 0.5) {
        return;
    }
    const x = wisp.x + Math.sin(wisp.a * 5 + wisp.p) * 6;
    const y = wisp.y - wisp.a * wisp.v;
    const tilt = Math.sin(wisp.a * 7 + wisp.p) * 3;
    pen.moveTo(x + tilt, y - r * 2.3);
    pen.bezierCurveTo(x + r * 0.5, y - r, x + r, y - r * 0.4, x + r * 0.9, y + r * 0.3);
    pen.bezierCurveTo(x + r * 0.6, y + r * 1.2, x - r * 0.6, y + r * 1.2, x - r * 0.9, y + r * 0.3);
    pen.bezierCurveTo(x - r, y - r * 0.4, x - r * 0.4, y - r, x + tilt, y - r * 2.3);
}

function paintSpark(pen: CanvasRenderingContext2D, spark: Spark): void {
    pen.globalAlpha = Math.min(1, (1 - spark.a) * 2.2);
    pen.fillStyle = spark.a < 0.35 ? "#ffe39a" : spark.a < 0.7 ? "#ffae48" : "#ef6a33";
    pen.beginPath();
    pen.arc(spark.x, spark.y, spark.r * (1 - spark.a * 0.7), 0, 6.3);
    pen.fill();
}
