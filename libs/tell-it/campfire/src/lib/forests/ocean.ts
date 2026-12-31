import { Point, Random, clamp, mix, round1, seededRandom, smoothstep, softLine } from "./drawing";
import { CreateForest } from "./forest.types";
import { context, find, releaseCanvases } from "./page";
import { createRunning } from "./running";
export { styles } from "./ocean.styles";

type ColourName =
    | "far"
    | "sea"
    | "near"
    | "trough"
    | "glint"
    | "foam"
    | "sheet"
    | "wet"
    | "sand"
    | "ripple"
    | "rock"
    | "dark"
    | "light"
    | "rim"
    | "tree"
    | "weed"
    | "frock"
    | "fdark"
    | "fog1"
    | "fog2"
    | "fog3"
    | "eye"
    | "beam";
type Colours = Record<ColourName, string>;

type State = (typeof STATES)[number];
type Trunk = ReturnType<typeof trunk>;
type Painter = (c: CanvasRenderingContext2D, t: number) => void;

/** b: body, d: dark side, l: light side, t: the trees on it */
interface Rock {
    b: Path2D;
    d: Path2D;
    l: Path2D;
    t: Path2D;
}
type PathName =
    | "head"
    | "dark"
    | "brow"
    | "light"
    | "rim"
    | "cracks"
    | "mouth"
    | "smile"
    | "hair"
    | "turf"
    | "kelp"
    | "kelp2"
    | "body"
    | "bodyD"
    | "knee"
    | "kneeL"
    | "arms"
    | "armsL"
    | "gaps"
    | "nails"
    | "fingers"
    | "house"
    | "houseD"
    | "lamp"
    | "hut"
    | "wreck"
    | "print"
    | "ship"
    | "sails"
    | "shade";
type Paths = Record<PathName, Path2D> & Record<"s1" | "s2" | "arch" | "cape" | "cape2", Rock>;

interface BoughOptions {
    gap?: number;
    bare?: number;
    leaf?: number;
    moss?: number;
    /** Number of the colours, 0 is the darkest */
    z?: number;
    /** Class */
    c?: string;
    /** How far it swings */
    a?: number;
}
/** x, y, length, side, how far it hangs down */
type Bough = [number, number, number, number, number, BoughOptions?];

/** What a story moment wants from the giant, the lighthouse and the sea */
interface Wishes {
    dy?: number;
    eye?: number;
    look?: number;
    /** Only one eye opens */
    one?: boolean;
    birds?: boolean;
    tilt?: number;
    /** The lighthouse */
    turn?: number;
    lamp?: number;
    top?: Painter;
    sea?: Painter;
}

/* The shore where the rock listens. By day a sea stack with trees on it, at the lowest tide somebody who sits there, in the morning a friend who leans on our bank. */

const sin = Math.sin;

const cos = Math.cos;

const SEA_LINE = -34; // the horizon of the sea, a little above the horizon of the camp: we sit on a low bank
/* ---------- the hand: lines and shapes ---------- */
/** a soft line through points; a third value of 1 makes a corner */
const curve = (p: Point[], open = false, bend = 0.17) => softLine(p, !open, bend);

/** a torn rock line: every long side breaks into uneven pieces */
function tornLine(p: Point[], r: Random, rough = 0.14, depth = 2, open = 0) {
    for (let k = 0; k < depth; k++) {
        p = p.flatMap((a: Point, i) => {
            const b = p[i + 1] || (open ? null : p[0]);
            if (!b) return [a];
            const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
            if (l < 7) return [a];
            const u = 0.34 + r() * 0.32;
            const o = (r() - 0.5) * l * rough * 2;
            return [
                a,
                [a[0] + (b[0] - a[0]) * u - ((b[1] - a[1]) / l) * o, a[1] + (b[1] - a[1]) * u + ((b[0] - a[0]) / l) * o]
            ];
        });
    }
    return p;
}

const polygon = (p: Point[]) => "M" + p.map((q: Point) => round1(q[0]) + " " + round1(q[1])).join("L") + "Z";

const rockPath = (p: Point[], s: number, rough: number, depth?: number) =>
    polygon(tornLine(p, seededRandom(s), rough, depth));

const shape = (c: string, d: string, more = "") => `<path class="oc-${c}" d="${d}" ${more}/>`;

/** a leaf-shaped stroke of the brush from a to b */
const brushStroke = (x1: number, y1: number, x2: number, y2: number, w: number, bend = 0) => {
    const mx = (x1 + x2) / 2 - (y2 - y1) * bend;
    const my = (y1 + y2) / 2 + (x2 - x1) * bend;
    const l = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = (-(y2 - y1) / l) * w;
    const ny = ((x2 - x1) / l) * w;
    return `M${round1(x1)} ${round1(y1)}Q${round1(mx + nx)} ${round1(my + ny)} ${round1(x2)} ${round1(y2)}Q${round1(mx - nx)} ${round1(my - ny)} ${round1(x1)} ${round1(y1)}Z`;
};

/* ---------- trees ---------- */
/** a trunk along a spine of [x, y, half width] from the foot to the top. at(u, v): u -1 to 1 across, v 0 to 1 along */
function trunk(r: Random, sp: Point[]) {
    const n = sp.length - 1;
    const at = (u: number, v: number) => {
        const k = clamp(v) * n;
        const i = Math.min(n - 1, Math.floor(k));
        const f = k - i;
        const a = sp[i];
        const b = sp[i + 1];
        const e = f * f * (3 - 2 * f) * 0.4 + f * 0.6;
        return [mix(a[0], b[0], e) + u * mix(a[2], b[2], e), mix(a[1], b[1], f)];
    };
    const N = n * 5;
    const L: Point[] = [];
    const R: Point[] = [];
    for (let i = 0; i <= N; i++) {
        const v = i / N;
        const w = i ? 0.018 : 0;
        L.push(at(-1 + (r() - 0.5) * 2 * w, v));
        R.unshift(at(1 + (r() - 0.5) * 2 * w, v));
    }
    /** a strip of bark between two places across, thin at both ends */
    const strip = (u0: number, u1: number, v0: number, v1: number) => {
        const m = 7;
        const a = [];
        const b = [];
        for (let i = 0; i <= m; i++) {
            const k = i / m;
            const v = mix(v0, v1, k);
            const t = sin(k * 3.14) ** 0.6;
            const c = (u0 + u1) / 2 + sin(k * 7 + u0 * 9) * 0.05;
            const h = ((u1 - u0) / 2) * t;
            a.push(at(c - h * (0.8 + r() * 0.4), v));
            b.unshift(at(c + h * (0.8 + r() * 0.4), v));
        }
        return curve([...a, ...b.slice(1, -1)]);
    };
    /** the place along the trunk at a height */
    const vy = (y: number) => {
        let i = 0;
        while (i < n - 1 && sp[i + 1][1] > y) {
            i++;
        }
        return (i + (y - sp[i][1]) / (sp[i + 1][1] - sp[i][1])) / n;
    };
    return { at, strip, vy, L, R, out: (feet: Point[] = []) => curve([...L, ...R, ...feet]) };
}

/** a root that creeps over the ground */
const rootPath = (x: number, y: number, l: number, h: number, s: number, dy: number) =>
    curve([
        [x - s * 14, y - h * 1.7],
        [x + s * l * 0.22, y - h * 0.9],
        [x + s * l * 0.55, y + dy * 0.5 - h * 0.42],
        [x + s * l, y + dy, 1],
        [x + s * l * 0.5, y + dy * 0.7 + h * 0.3],
        [x - s * 10, y + h * 0.4]
    ]);

/** the flat, fingered leaf of a cedar, hanging */
function leaf(r: Random, x: number, y: number, l: number, a: number, w: number) {
    const n = Math.max(3, Math.round(l / 6));
    const dx = cos(a);
    const dy = sin(a);
    const pt = (c: number, h: number) => round1(x + dx * c - dy * h) + " " + round1(y + dy * c + dx * h);
    const side = (s: number) => {
        const q = [];
        for (let i = 1; i <= n; i++) {
            const k = i / n;
            const h = w * sin(Math.min(1, k * 0.75 + 0.2) * 3) * (0.7 + r() * 0.6);
            const c = l * k;
            q.push([
                pt(c - (l / n) * 0.45, h * 0.3 * s),
                pt(c - (l / n) * 0.2, h * 0.95 * s),
                pt(c + l * 0.13, h * 0.9 * s),
                pt(c + l * 0.01, h * 0.5 * s),
                pt(c + (l / n) * 0.1, h * 0.28 * s)
            ]);
        }
        return q;
    };
    const A = side(1);
    const B = side(-1).reverse();
    return (
        `M${round1(x)} ${round1(y)}` +
        A.map(q => `L${q[0]}Q${q[1]} ${q[2]}Q${q[3]} ${q[4]}`).join("") +
        `L${pt(l * 1.2, 0)}` +
        B.map(q => `L${q[4]}Q${q[3]} ${q[2]}Q${q[1]} ${q[0]}`).join("") +
        "Z"
    );
}

/** a hanging cedar bough: [wood and back leaves, front leaves, moss] */
function bough(r: Random, x: number, y: number, L: number, s: number, drop: number, o: BoughOptions = {}) {
    const q = (u: number) => [
        x + s * L * u,
        y + drop * (u * u * 1.25 - Math.max(0, u - 0.72) ** 2 * 5) - sin(u * 3.1) * L * 0.07
    ];
    const th = 1.5 + L * 0.022;
    const a = q(0);
    const b = q(0.5);
    const c = q(1);
    let back = `M${round1(a[0])} ${round1(a[1])}Q${round1(b[0])} ${round1(b[1] * 2 - (a[1] + c[1]) / 2 - th * 1.5)} ${round1(c[0])} ${round1(c[1])}Q${round1(b[0])} ${round1(b[1] * 2 - (a[1] + c[1]) / 2 + th * 1.5)} ${round1(a[0])} ${round1(a[1])}Z`;
    let front = "";
    let moss = "";
    const n = Math.round(L / (o.gap || 8));
    for (let i = 0; i < n; i++) {
        const u = (i + r() * 0.8) / n;
        if (u < (o.bare ?? 0.3)) continue;
        const p = q(u);
        const l = L * (0.13 + 0.2 * sin(u * 2.9)) * (0.55 + r() * 0.8) * (o.leaf || 1);
        const an = 1.57 - s * (0.25 + u * 0.55 + (r() - 0.5) * 0.7);
        const d = leaf(r, p[0], p[1] - 1, l, an, l * 0.17);
        if (r() < 0.3) {
            front += d;
        } else {
            back += d;
        }
    }
    const m = Math.round(((o.moss ?? 0.5) * L) / 12);
    for (let i = 0; i < m; i++) {
        const u = 0.28 + r() * 0.6;
        const p = q(u);
        moss += beard(r, p[0], p[1] - 1, 8 + r() * r() * L * 0.4);
    }
    return [back, front, moss];
}

/** old man's beard: threads of moss that hang from a branch */
function beard(r: Random, x: number, y: number, l: number) {
    let d = "";
    const n = 2 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
        const w = 0.7 + r() * 1.1;
        const ll = l * (0.4 + r() * 0.7);
        const xx = x + (i - n / 2) * 3.6 + r() * 2;
        const sw = (r() - 0.5) * 6;
        const y0 = y + r() * 4;
        d += `M${round1(xx - w * 0.4)} ${round1(y0)}C${round1(xx - w)} ${round1(y + ll * 0.4)} ${round1(xx + sw - w)} ${round1(y + ll * 0.6)} ${round1(xx + sw * 1.3)} ${round1(y + ll)}C${round1(xx + sw + w)} ${round1(y + ll * 0.6)} ${round1(xx + w)} ${round1(y + ll * 0.4)} ${round1(xx + w * 0.4)} ${round1(y0)}Z`;
    }
    return d;
}

/** a spruce that the west wind has combed: the crown is a flag to one side. For stacks and the edge of the forest */
function flag(r: Random, x: number, y: number, h: number, s: number, w = 0.5) {
    const t = (u: number) => [x + s * h * 0.32 * u * u, y - h * u];
    let d = `M${round1(x - h * 0.035)} ${round1(y + 1)}Q${round1(t(0.5)[0] - 1)} ${round1(t(0.5)[1])} ${round1(t(1)[0])} ${round1(t(1)[1])}Q${round1(t(0.5)[0] + 1.5)} ${round1(t(0.5)[1])} ${round1(x + h * 0.035)} ${round1(y + 1)}Z`;
    const n = 5 + Math.round(h / 10);
    for (let i = 0; i < n; i++) {
        const u = 0.3 + (0.7 * (i + r() * 0.7)) / n;
        const p = t(Math.min(1, u));
        const l = h * w * (1.12 - u) * (0.6 + r() * 0.7) + h * 0.08;
        const up = h * (0.02 + r() * 0.06);
        const th = Math.max(1.5, h * (0.045 + r() * 0.06));
        d += `M${round1(p[0] - s * l * (0.12 + r() * 0.22))} ${round1(p[1] + th * 0.4)}Q${round1(p[0] + s * l * 0.3)} ${round1(p[1] - th * 1.5)} ${round1(p[0] + s * l)} ${round1(p[1] - up)}Q${round1(p[0] + s * l * 0.7)} ${round1(p[1] + th * 0.3)} ${round1(p[0] + s * l * 0.5)} ${round1(p[1] + th * 0.5)}Q${round1(p[0] + s * l * 0.2)} ${round1(p[1] + th * 1.3)} ${round1(p[0] - s * l * 0.12)} ${round1(p[1] + th * 0.5)}Z`;
    }
    return d;
}

/** a sword fern: [fronds behind, fronds in front] */
function fern(r: Random, x: number, y: number, n: number, len: number, lean = 0) {
    const out = ["", ""];
    for (let i = 0; i < n; i++) {
        const k = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
        const a = k * 1.25 + lean + (r() - 0.5) * 0.25;
        const l = len * (0.7 + r() * 0.4) * (1 - Math.abs(k) * 0.12);
        const q = (u: number) => [
            x + k * 3 + sin(a) * l * u + Math.sign(a) * l * 0.16 * u * u,
            y - cos(a) * l * u * 1.02 + l * (0.16 + 0.5 * Math.abs(sin(a))) * u * u
        ];
        const m = Math.round(9 + l / 7);
        const A: Point[] = [];
        const B: Point[] = [];
        for (let j = 1; j <= m; j++) {
            const u = j / m;
            const p = q(u);
            const e = q(Math.min(1, u + 0.02));
            const dx = e[0] - p[0] || 0.01;
            const dy = e[1] - p[1];
            const g = Math.hypot(dx, dy) || 1;
            const h = l * 0.13 * sin(Math.min(1, u * 0.86 + 0.16) * 3.05) * (0.85 + r() * 0.3);
            const f = l * 0.05;
            for (const s of [1, -1]) {
                const z = s > 0 ? A : B;
                z.push([p[0] - (dy / g) * 0.5 * s, p[1] + (dx / g) * 0.5 * s]);
                if (j < m) {
                    z.push([p[0] - (dy / g) * h * s + (dx / g) * f, p[1] + (dx / g) * h * s + (dy / g) * f]);
                }
            }
        }
        out[r() < 0.4 ? 1 : 0] +=
            `M${round1(x + k * 3)} ${round1(y)}L${[...A, q(1), ...B.reverse()].map(p => round1(p[0]) + " " + round1(p[1])).join("L")}Z`;
    }
    return out;
}

const patch = (r: Random, x: number, y: number, w: number, h: number) =>
    curve([
        [x - w, y],
        [x - w * 0.3, y - h * (0.6 + r() * 0.6)],
        [x + w * 0.5, y - h * (0.5 + r() * 0.5)],
        [x + w, y + h * 0.2],
        [x + w * 0.2, y + h * (0.5 + r() * 0.6)],
        [x - w * 0.6, y + h * 0.6]
    ]);

const blade = (x: number, y: number, l: number, le: number, w: number) =>
    `M${round1(x - w)} ${round1(y + 1)}Q${round1(x - w * 0.5 + le * 0.15)} ${round1(y - l * 0.6)} ${round1(x + le)} ${round1(y - l)}Q${round1(x + w + le * 0.35)} ${round1(y - l * 0.5)} ${round1(x + w)} ${round1(y + 1)}Z`;

const tuft = (r: Random, x: number, y: number, n: number, h: number, w = 1.3, wind = 0.5) => {
    let d = "";
    for (let i = 0; i < n; i++) {
        const u = (i + r()) / n - 0.5;
        const l = h * (0.45 + r() * 0.65);
        d += blade(x + u * n * w * 1.6, y, l, l * (u * 0.9 + wind * (0.3 + r() * 0.5)), w * (0.6 + r() * 0.5));
    }
    return d;
};

/* colours of the canvas for each time: far sea, sea, near sea, trough, glint, foam, thin water, wet sand, sand, ripples, | rock, dark, light, rim, trees, weed | far rock, far dark, fog behind, fog, fog in front, eye, beam */
const COLOUR_NAMES =
    "far sea near trough glint foam sheet wet sand ripple rock dark light rim tree weed frock fdark fog1 fog2 fog3 eye beam".split(
        " "
    ) as ColourName[];

const PALETTES = [
    "#d08a57 #a8735a #6b6a62 #54605f #ffdc97 #ffe9c4 #b08a70 #7d5f50 #b88a60 #9a7253 #54464a #413a40 #775548 #ffbd6e #20383a #38483a #8d5f55 #6f5150 #e9b27c #dba070 #c98f68 #ffe9b0 #ffe9b0",
    "#6f8589 #4f6c75 #365661 #2c4955 #a9b9b7 #c6d2cd #58777d #41585f #5a6c6e #4c6065 #33505c #294653 #3d5c68 #6f8d93 #1f3c48 #2c4a4c #57727b #4c6871 #7e9599 #67838c #526e7a #f4eecb #d5dccb",
    "#143b4a #0f2f3d #0b2430 #08202b #3f8f93 #9df7de #14646b #123039 #1c3b44 #173540 #0e2833 #091c26 #1a434f #3a8f8f #0a2029 #123a3b #123442 #0e2b38 #1f4a58 #183f4d #14353f #cdf7d8 #6f9a96",
    "#1c3f3d #14312f #102a2a #0d2224 #6d9c82 #a5cfb2 #2f5e54 #2a4f48 #35534a #456a5b #15282c #0b181c #2b4743 #55796a #0c1c1f #24433a #17302f #122628 #24443f #1d3835 #18302f #e8f6b4 #55796a",
    "#7ea3a9 #5b8f95 #40777f #35686f #cfe0d6 #fff4e0 #86b3ae #86897c #bda488 #a18f7a #4f5f67 #37474f #d2937b #ffc79a #274a4a #4d6350 #7f8f98 #6f828c #a9bfc0 #93adb0 #d9c4b4 #fff0c9 #fff0c9"
].map(l =>
    l.split(" ").map(h => {
        const v = parseInt(h.slice(1, 7), 16);
        return [v >> 16, (v >> 8) & 255, v & 255];
    })
);

/* the state of the place: tide 1 full to 0 gone, the giant (place, height, size, water line on him), eyes, arms on the bank, fog, plankton, lamp, morning light on him, warm light of our fire on him */
const STATES = [
    {
        tide: 1,
        gx: 1090,
        gy: -36,
        gs: 0.68,
        wl: -22,
        pale: 0.42,
        brow: 0,
        eye: 0,
        arms: 0,
        fog: 0,
        glow: 0,
        lamp: 0,
        dawn: 1,
        warm: 0,
        sun: 1,
        wreck: 0
    },
    {
        tide: 0.8,
        gx: 1094,
        gy: -37,
        gs: 0.77,
        wl: -19,
        pale: 0.3,
        brow: 0,
        eye: 0,
        arms: 0,
        fog: 1,
        glow: 0,
        lamp: 1,
        dawn: 0,
        warm: 0,
        sun: 0,
        wreck: 0
    },
    {
        tide: 0.6,
        gx: 1100,
        gy: -39,
        gs: 0.87,
        wl: -12,
        pale: 0.2,
        brow: 0,
        eye: 0,
        arms: 0,
        fog: 0.12,
        glow: 1,
        lamp: 1,
        dawn: 0,
        warm: 0,
        sun: 0,
        wreck: 0.3
    },
    {
        tide: 0,
        gx: 1106,
        gy: -66,
        gs: 1.02,
        wl: 38,
        pale: 0.12,
        brow: 0.7,
        eye: 1,
        arms: 0,
        fog: 0.3,
        glow: 0.25,
        lamp: 0,
        dawn: 0,
        warm: 1,
        sun: 0,
        wreck: 1
    },
    {
        tide: 0.9,
        gx: 1116,
        gy: -48,
        gs: 1.16,
        wl: 96,
        pale: 0.6,
        brow: 1,
        eye: 0,
        arms: 1,
        fog: 0.22,
        glow: 0,
        lamp: 0,
        dawn: 1,
        warm: 0.7,
        sun: 0,
        wreck: 0
    }
];

const wobble = (x: number, t: number, s: number) =>
    sin(x * 0.021 + s + t * 0.5) * 0.5 +
    sin(x * 0.053 - s * 2.3 - t * 0.8) * 0.3 +
    sin(x * 0.13 + s * 3.1 + t * 0.3) * 0.2;

const rgb = (a: Point) => `rgb(${a[0] | 0},${a[1] | 0},${a[2] | 0})`;

const DOTS = Array.from({ length: 64 }, (_, i) => {
    const r = seededRandom(i * 97 + 13);
    r();
    return [r(), r(), r(), r()];
});

const CHANGE_MS = 7000;

const bell = (u: number, a: number, b: number, c: number, d: number) =>
    clamp((u - a) / (b - a)) * (1 - clamp((u - c) / (d - c)));

/* ---------- the sky ---------- */
function sky() {
    const r = seededRandom(31);
    const B = [
        [-420, 2],
        [-222, 3],
        [-140, 4],
        [-67, 5],
        [-49, 6]
    ];
    let d = `<rect class="oc-s1" x="0" y="-1600" width="2000" height="1900"/>`;
    for (const [y, i] of B) {
        const p = [
            [-20, 300, 1],
            [-20, y, 1]
        ];
        let x = 40;
        while (x < 1980) {
            p.push([x, y + (r() - 0.5) * (y > -100 ? 7 : 16), r() < 0.3 ? 1 : 0]);
            x += 40 + r() * 120;
        }
        let s = "";
        for (let j = 0; j < 24; j++) {
            const w = 30 + r() * 110;
            const xx = r() * 2000;
            const yy = y - 5 - r() * r() * 22;
            s += brushStroke(xx, yy, xx + w, yy + (r() - 0.5) * 4, 1.5 + r() * 2.4);
        }
        d += shape("s" + i, curve([...p, [2020, y, 1], [2020, 300, 1]], false, 0.14) + s);
    }
    const star = (n: number, s: number) => {
        let a = "";
        const q = seededRandom(s);
        for (let i = 0; i < n; i++) {
            const x = 300 + q() * 1400;
            const y = -80 - q() * 1300 * q() - q() * 180;
            const z = 0.7 + q() * q() * 1.7;
            a +=
                z > 1.7
                    ? `M${round1(x)} ${round1(y - z * 2.4)}L${round1(x + z * 0.5)} ${round1(y - z * 0.5)}L${round1(x + z * 2)} ${round1(y)}L${round1(x + z * 0.5)} ${round1(y + z * 0.5)}L${round1(x)} ${round1(y + z * 2.4)}L${round1(x - z * 0.5)} ${round1(y + z * 0.5)}L${round1(x - z * 2)} ${round1(y)}L${round1(x - z * 0.5)} ${round1(y - z * 0.5)}Z`
                    : `M${round1(x - z)} ${round1(y)}L${round1(x)} ${round1(y - z)}L${round1(x + z)} ${round1(y)}L${round1(x)} ${round1(y + z)}Z`;
        }
        return a;
    };
    let cl = "";
    let cl2 = "";
    for (let i = 0; i < 54; i++) {
        const y = -150 - r() * 560;
        const x = 500 + r() * 1000 + (y + 300) * 0.3;
        const w = 40 + r() * 190;
        if (i % 3) {
            cl += brushStroke(x, y, x + w, y - w * 0.16, 2 + r() * 5, -0.05);
        } else {
            cl2 += brushStroke(x + 6, y + 5, x + w * 0.8, y + 5 - w * 0.12, 1.5 + r() * 3, -0.05);
        }
    }
    return `<div class="layer oc-sky" data-f=".9"><div class="oc-z"><svg style="top:-1600px" width="2000" height="1900" viewBox="0 -1600 2000 1900">${d}</svg>
<svg class="oc-stars" style="top:-1600px" width="2000" height="1700" viewBox="0 -1600 2000 1700"><path d="${star(190, 5)}"/></svg><svg class="oc-stars oc-tw" style="top:-1600px" width="2000" height="1700" viewBox="0 -1600 2000 1700"><path d="${star(60, 8)}"/></svg>
<svg class="oc-cirrus" style="top:-800px" width="2000" height="800" viewBox="0 -800 2000 800">${shape("cl", cl)}${shape("cl2", cl2)}</svg>
<svg class="oc-sun" width="90" height="90" viewBox="-45 -45 90 90"><path class="oc-su2" d="${curve([
        [-1, -39],
        [22, -33],
        [38, -13],
        [39, 9],
        [27, 29],
        [4, 39],
        [-20, 34],
        [-37, 16],
        [-39, -8],
        [-27, -28]
    ])}"/><path class="oc-su" d="${curve([
        [0, -29],
        [17, -24],
        [29, -9],
        [28, 9],
        [17, 24],
        [-2, 29],
        [-19, 22],
        [-29, 6],
        [-26, -13],
        [-15, -26]
    ])}"/></svg>
<svg class="oc-moon" width="60" height="60" viewBox="-30 -30 60 60"><path class="oc-mo" d="${curve([
        [0, -20],
        [12, -16],
        [20, -5],
        [19, 7],
        [11, 17],
        [-1, 20],
        [-13, 15],
        [-20, 3],
        [-18, -9],
        [-10, -18]
    ])}"/><path class="oc-mo2" d="${
        curve([
            [6, -18],
            [15, -12],
            [20, -3],
            [18, 8],
            [10, 17],
            [-2, 20],
            [7, 12],
            [10, 2],
            [9, -9]
        ]) +
        curve([
            [-11, -7],
            [-6, -10],
            [-3, -5],
            [-8, -2]
        ]) +
        curve([
            [-6, 5],
            [-1, 3],
            [1, 8],
            [-4, 10]
        ])
    }"/></svg></div></div>`;
}

/** boughs that move: every one is its own small picture that turns around its branch */
function boughs(list: Bough[], seed: number, cls = "") {
    const r = seededRandom(seed);
    return list
        .map(([x, y, L, s, d, o = {}]: Bough) => {
            const b = bough(r, 0, 0, L, s, d, o);
            const z = o.z || "";
            return `<div class="oc-bough ${cls} ${o.c || ""}" style="left:${x}px;top:${y}px;--d:${round1(-9 + (x - 600) * 0.0045 + r() * 0.8)}s;--a:${s * (o.a || 1.6)}deg"><svg width="1" height="1">${shape("r" + (z || 0), b[0])}${shape("ms", b[2])}${shape("r" + (z ? 3 : 1), b[1])}</svg></div>`;
        })
        .join("");
}

function ground() {
    const r = seededRandom(41);
    const hem = [];
    for (let x = -20; x < 2040; x += 16 + r() * 26) {
        const o = Math.abs(x - 1000);
        hem.push([x, 47 + (r() - 0.5) * 5 - Math.max(0, o - 170) * 0.05, r() < 0.2 ? 1 : 0]);
    }
    let g = "";
    let g2 = "";
    let sun = "";
    let moss = "";
    let pat = "";
    for (let i = 0; i < 15; i++) {
        const x = 1000 + (r() - 0.5) * 1900;
        const y = 90 + r() * 460;
        const w = 70 + r() * 150;
        const h = 9 + y * 0.035;
        pat += patch(r, x, y, w, h) + patch(r, x + w * 0.4, y + h * 0.7, w * 0.7, h * 0.6);
    }
    for (let i = 0; i < 150; i++) {
        const x = 1000 + (r() - 0.5) * 1900;
        const o = Math.abs(x - 1000);
        const y = 49 - Math.max(0, o - 170) * 0.05;
        if (o < 50 && r() < 0.6) continue;
        const n = 3 + Math.floor(r() * 5);
        const h = (7 + r() * 13) * (o < 60 ? 0.5 : 1);
        if (r() < 0.6) {
            g += tuft(r, x, y + 3, n, h);
        } else {
            g2 += tuft(r, x, y + 5, n, h * 0.8);
        }
    }
    const bush = (x: number, y: number, w: number, h: number, s: number) => {
        const q = seededRandom(s);
        let d = "";
        for (let i = 0; i < w / 3; i++) {
            const u = q() * 2 - 1;
            const v = q();
            const xx = x + u * w * 0.5;
            const yy = y - v * h * (1 - u * u * 0.8);
            const a = -1.57 + u * 1.2 + (q() - 0.5);
            const l = 6 + q() * 5;
            d += brushStroke(xx, yy, xx + cos(a) * l, yy + sin(a) * l, l * 0.34, 0.1);
        }
        return (
            d +
            curve([
                [x - w * 0.55, y + 8],
                [x - w * 0.4, y - h * 0.5],
                [x - w * 0.1, y - h * 0.9],
                [x + w * 0.25, y - h * 0.75],
                [x + w * 0.5, y - h * 0.2],
                [x + w * 0.6, y + 8]
            ])
        );
    };
    const B =
        bush(706, 50, 120, 42, 3) +
        bush(1300, 50, 150, 46, 4) +
        bush(560, 40, 160, 60, 6) +
        bush(1480, 40, 190, 58, 7) +
        bush(400, 34, 160, 50, 12) +
        bush(1650, 34, 160, 60, 14);
    for (let i = 0; i < 46; i++) {
        const x = 1000 + (r() - 0.5) * 1700;
        const y = 84 + r() * r() * 620;
        if (Math.abs(x - 1000) < 230 && y > 200) continue;
        const k = 0.6 + y / 300;
        moss += tuft(r, x, y, 3 + Math.floor(r() * 3), 9 * k, 1.2 * k, 0.25);
    }
    // the low sun reaches between the trunks: lanes that all point back to it, torn by the grass
    let sun2 = "";
    for (const [x, y, w] of [
        [884, 60, 40],
        [936, 57, 34],
        [1070, 58, 46],
        [1128, 63, 40],
        [1172, 80, 34],
        [842, 84, 40],
        [1270, 60, 60],
        [700, 62, 60],
        [1400, 66, 70],
        [560, 60, 80]
    ]) {
        const q = [];
        const n = 9;
        const sl = (x - 905) * 0.0016;
        for (let i = 0; i <= n; i++) {
            const u = (i / n) * 2 - 1;
            q.push([x + u * w, y - 3.4 * (1 - u * u) + u * w * sl * 0.2 + r() * 1.5, r() < 0.3 ? 1 : 0]);
        }
        for (let i = n; i >= 0; i--) {
            const u = (i / n) * 2 - 1;
            q.push([x + u * w * 0.92 + (x - 905) * 0.05, y + (5 + r() * 9) * (1 - u * u) + r() * 2, r() < 0.5 ? 1 : 0]);
        }
        sun += curve(q);
        for (let i = 0; i < 9; i++) {
            sun2 += tuft(r, x + (r() - 0.5) * w * 1.7, y + r() * 5, 3, 6 + r() * 8, 0.8, 0.5);
        }
    }
    // driftwood: a bleached trunk with its root plate, thrown up by a winter storm
    const log =
        curve([
            [868, 47],
            [880, 37],
            [902, 33],
            [930, 36],
            [962, 41],
            [966, 46, 1],
            [956, 49],
            [920, 47],
            [892, 49],
            [876, 55]
        ]) +
        [
            [872, 44, 856, 26, 3],
            [876, 41, 868, 19, 2.6],
            [882, 38, 884, 17, 2.4],
            [870, 48, 848, 40, 2.8],
            [873, 51, 856, 57, 2.6],
            [925, 37, 936, 22, 1.8],
            [936, 22, 945, 19, 1]
        ]
            .map(a => brushStroke(a[0], a[1], a[2], a[3], a[4], 0.12))
            .join("");
    const logL =
        brushStroke(884, 37, 926, 37, 1.6, 0.02) +
        brushStroke(916, 39, 958, 43, 1.1) +
        brushStroke(871, 38, 864, 27, 0.8) +
        brushStroke(878, 34, 877, 22, 0.7);
    const logD =
        brushStroke(882, 45, 940, 44, 1.2) + brushStroke(900, 41, 922, 41.5, 0.6) + brushStroke(930, 46.5, 958, 46, 1);
    const log2 =
        curve([
            [1058, 46],
            [1070, 41],
            [1110, 38],
            [1146, 33],
            [1150, 38, 1],
            [1112, 46],
            [1074, 51],
            [1060, 51]
        ]) + brushStroke(1096, 41, 1104, 29, 1.7, 0.1);
    const log2L = brushStroke(1072, 42, 1112, 39.5, 1.1) + brushStroke(1108, 39, 1144, 35, 0.9);
    // washed up and grown over: a big log on the left, a root with ferns on the right. Quiet, they only close the picture below
    const big =
        curve([
            [700, 306],
            [742, 296],
            [800, 300],
            [846, 312],
            [884, 330],
            [898, 344],
            [896, 360],
            [880, 368],
            [848, 360],
            [800, 350],
            [740, 352],
            [690, 362]
        ]) +
        brushStroke(826, 312, 852, 268, 6, 0.12) +
        brushStroke(846, 280, 872, 270, 2.6, 0.14) +
        brushStroke(770, 304, 762, 276, 5, -0.1);
    const bigL =
        curve([
            [700, 306],
            [742, 296],
            [800, 300],
            [846, 312],
            [884, 330],
            [866, 329],
            [838, 320],
            [796, 310],
            [744, 306],
            [702, 314]
        ]) + brushStroke(829, 306, 850, 271, 1.8, 0.12);
    const bigD =
        curve([
            [897, 344],
            [896, 360],
            [880, 368],
            [873, 356],
            [880, 342]
        ]) +
        brushStroke(720, 330, 838, 334, 2, 0.03) +
        brushStroke(760, 342, 860, 351, 1.6, 0.02) +
        brushStroke(780, 320, 822, 323, 1.1);
    const ring = brushStroke(884, 346, 883, 363, 1.5, 0.3) + brushStroke(889, 348, 888, 360, 0.9, 0.3);
    const roots = curve([
        [1300, 330],
        [1240, 338],
        [1196, 352],
        [1166, 372],
        [1142, 380],
        [1122, 392, 1],
        [1150, 394],
        [1178, 388],
        [1160, 408],
        [1152, 424, 1],
        [1178, 412],
        [1206, 392],
        [1250, 384],
        [1300, 390]
    ]);
    const rootsL = curve([
        [1300, 330],
        [1240, 338],
        [1196, 352],
        [1166, 372],
        [1142, 380],
        [1122, 392, 1],
        [1146, 387],
        [1172, 380],
        [1202, 362],
        [1246, 348],
        [1300, 342]
    ]);
    const F2 = [
        [812, 372, 7, 58, 0.25],
        [1192, 346, 9, 78, -0.2],
        [1168, 392, 5, 34, -0.1]
    ].map(([x, y, n, len, lean]) => fern(r, x, y, n, len, lean));
    const cush = (x: number, y: number, w: number) =>
        curve([
            [x - w, y + 3],
            [x - w * 0.7, y - w * 0.16],
            [x - w * 0.2, y - w * 0.3],
            [x + w * 0.4, y - w * 0.24],
            [x + w, y + 3],
            [x + w * 0.3, y + 5]
        ]);
    const mossy =
        cush(790, 304, 30) +
        cush(724, 300, 26) +
        cush(1216, 348, 24) +
        tuft(r, 790, 300, 6, 9, 1.4) +
        tuft(r, 1218, 342, 6, 9, 1.4);
    const F = [
        [706, 66, 9, 44, 0.2],
        [890, 66, 7, 27, 0.3],
        [1136, 66, 7, 29, -0.25],
        [1290, 70, 9, 50, -0.1],
        [606, 76, 8, 56, 0.1],
        [1408, 80, 9, 62, 0],
        [500, 72, 8, 58, 0],
        [1540, 78, 8, 64, 0],
        [430, 230, 8, 90, 0.1],
        [350, 330, 9, 120, 0.15],
        [1590, 250, 8, 96, -0.1],
        [1660, 350, 9, 124, -0.1]
    ].map(([x, y, n, len, lean]) => fern(r, x, y, n, len, lean));
    const near = [...hem.map(p => p), [2040, 60, 1], [2040, 2400, 1], [-20, 2400, 1]];
    return `<svg width="2000" height="2400" style="top:0">${shape("dw", log + log2)}${shape("dw2", logL + log2L)}${shape("dw1", logD)}${shape("bu", B)}${shape("g0", curve(near))}${shape("g3", pat)}${shape("g1", g)}${shape("g2", g2 + moss)}<g class="oc-sunlit">${shape("sp", sun)}${shape("sq", sun2)}</g>${shape("f0", F.map(f => f[0]).join(""))}${shape("f1", F.map(f => f[1]).join(""))}${shape("q1", F2.map(f => f[0]).join(""))}${shape("q0", big + roots)}${shape("q2", bigL + rootsL)}${shape("q3", bigD)}${shape("q2", ring)}${shape("q4", mossy)}${shape("q4", F2.map(f => f[1]).join(""))}</svg>`;
}

/** the light of the fire on the ground, in camp units: three pools with grass at their edges, each with its own reach */
function floor() {
    const pool = (s: number, rx: number, ry: number, h: number, clump: number) => {
        const r = seededRandom(s);
        const a0 = r() * 6;
        const a1 = r() * 6;
        let d = "";
        const N = 110;
        for (let i = 0; i < N; i++) {
            const a = (i / N) * 6.283;
            const k =
                1 +
                0.06 * sin(a * 2 + a0) +
                0.07 * sin(a * 3 + a1) +
                0.05 * sin(a * 5 + a0 * 2) +
                0.03 * sin(a * 9 + a1);
            const x = 180 + cos(a) * rx * k;
            const y = 247 + sin(a) * ry * k;
            d += (i ? "L" : "M") + round1(x) + " " + round1(y);
            if (r() < clump) {
                for (let j = 0, m = 2 + Math.floor(r() * 4), v = sin(a) < 0 ? 1 : -1; j < m; j++) {
                    const l = h * (0.4 + r() * 0.8);
                    const le = (r() - 0.4) * l * 0.8;
                    const xx = x + v * j * 1.8;
                    d += `L${round1(xx)} ${round1(y)}Q${round1(xx + le * 0.2)} ${round1(y - l * 0.6)} ${round1(xx + le)} ${round1(y - l)}Q${round1(xx + le * 0.4 + v)} ${round1(y - l * 0.5)} ${round1(xx + v * 1.5)} ${round1(y)}`;
                }
            }
        }
        return d + "Z";
    };
    const r = seededRandom(5);
    let lit = "";
    let hot = "";
    let dark = "";
    let stone = "";
    for (let i = 0; i < 60; i++) {
        const a = r() * 6.28;
        const q = 0.5 + r() * 0.75;
        const x = 180 + cos(a) * 118 * q;
        const y = 250 + sin(a) * 58 * q;
        if (q < 0.8) {
            hot += tuft(r, x, y, 2 + Math.floor(r() * 3), 4 + r() * 3, 0.7, 0.1);
        } else {
            lit += tuft(r, x, y, 3, 5 + r() * 5, 0.9, 0.1);
        }
    }
    let shell = "";
    let ribs = "";
    for (const [x, y, w, a] of [
        [108, 217, 6.5, -0.5],
        [250, 291, 7.5, 0.5],
        [262, 224, 5.4, 0.8]
    ]) {
        const p = (u: number, k: number) => [x + sin(a + u) * w * k, y - cos(a + u) * w * k * 0.72];
        const n = 6;
        const q = [[x - cos(a) * 1.6, y - sin(a) * 1.4, 1]];
        for (let i = 0; i <= n; i++) {
            const u = -1.02 + (i / n) * 2.04;
            q.push([...p(u, 1), 0]);
            if (i < n) {
                q.push([...p(u + 1.02 / n, 0.9), 1]);
            }
        }
        q.push([x + cos(a) * 1.6, y + sin(a) * 1.4, 1]);
        shell += curve(q);
        dark += curve([
            [x - w * 0.9, y + 1],
            [x, y - 0.6],
            [x + w, y + 0.9],
            [x + w * 0.3, y + 2.2]
        ]);
        for (let i = 0; i < 5; i++) {
            const e = p(-0.8 + i * 0.4, 0.84);
            ribs += brushStroke(x, y - 0.6, e[0], e[1], 0.42);
        }
    }
    for (const [x, y, w, h] of [
        [131, 291, 7, 4.4],
        [140, 296, 4, 2.6],
        [95, 260, 5.5, 3.4]
    ]) {
        const s = x < 180 ? 1 : -1;
        dark += curve([
            [x - w, y],
            [x - w * 0.8, y - h * 0.8],
            [x - w * 0.1, y - h * 1.2],
            [x + w * 0.75, y - h * 0.9],
            [x + w * 1.05, y - h * 0.1],
            [x + w * 0.6, y + 1.6],
            [x - w * 0.6, y + 1.7]
        ]);
        stone += curve([
            [x - w * 0.92, y - h * 0.2],
            [x - w * 0.7, y - h * 0.85],
            [x, y - h * 1.15],
            [x + w * 0.74, y - h * 0.82],
            [x + w * 0.96, y - h * 0.15],
            [x + w * 0.2, y - h * 0.45]
        ]);
        hot += curve([
            [x + s * w * 0.1, y - h * 1.12],
            [x + s * w * 0.74, y - h * 0.84],
            [x + s * w * 1.02, y - h * 0.1],
            [x + s * w * 0.7, y - h * 0.5]
        ]);
    }
    return `<svg class="oc-pool oc-p3" width="360" height="400">${shape("p3", pool(3, 176, 92, 9, 0.5))}</svg><svg class="oc-pool oc-p2" width="360" height="400">${shape("p2", pool(7, 124, 63, 7, 0.45))}</svg><svg class="oc-pool oc-p1" width="360" height="400">${shape("p1", pool(12, 78, 37, 5, 0.4))}</svg><svg class="oc-lit" width="360" height="400">${shape("k1", lit)}${shape("k0", dark)}${shape("k3", stone)}${shape("k2", hot)}${shape("k4", shell)}${shape("k0", ribs)}</svg>`;
}

const ROOF_BOUGH = { gap: 5, leaf: 1.1, moss: 0.45, bare: 0.1 };

const WIDE_BOUGH = { ...ROOF_BOUGH, c: "oc-wide" };

const ROOF: Bough[] = [
    [826, -292, 196, 1, 40, ROOF_BOUGH],
    [838, -250, 122, 1, 42, ROOF_BOUGH],
    [842, -214, 78, 1, 34, { ...ROOF_BOUGH, leaf: 1.3 }],
    [1192, -300, 184, -1, 34, ROOF_BOUGH],
    [1182, -250, 118, -1, 40, ROOF_BOUGH],
    [1178, -206, 66, -1, 34, { ...ROOF_BOUGH, leaf: 1.4 }],
    [776, -270, 190, -1, 50, WIDE_BOUGH],
    [660, -300, 170, -1, 50, WIDE_BOUGH],
    [520, -270, 170, -1, 50, WIDE_BOUGH],
    [1222, -262, 190, 1, 50, WIDE_BOUGH],
    [1370, -300, 170, 1, 50, WIDE_BOUGH],
    [1500, -262, 170, 1, 50, WIDE_BOUGH]
];

const HIGH_BOUGH = { ...ROOF_BOUGH, z: 2, gap: 6, c: "oc-high" };

const HIGH: Bough[] = [
    [842, -330, 96, 1, 40, HIGH_BOUGH],
    [838, -500, 150, 1, 62, HIGH_BOUGH],
    [1188, -420, 116, -1, 50, HIGH_BOUGH],
    [1194, -600, 140, -1, 60, HIGH_BOUGH],
    [838, -690, 130, 1, 50, HIGH_BOUGH],
    [1190, -800, 120, -1, 44, HIGH_BOUGH]
];

/** his other hand: it has gone the long way round and feels for the old cedar. Three broken blocks for every finger, moss in the joints */
const fingersArt = () => {
    const r = seededRandom(301);
    return `<div class="oc-hand" style="left:855px;top:-96px">${[
        [0, 0, 38, 15],
        [4, 15.4, 47, 17],
        [2, 33, 43, 16],
        [-3, 49.5, 32, 13]
    ]
        .map(([x, y, l, h], i) => {
            const dr = (u: number) => u * u * (4 + i * 1.5);
            const P = (u: number, v: number) => [
                9 - u * (l + 9),
                v * h + dr(u) + (v < 0.5 ? -1 : 1) * (u > 0.28 && u < 0.5 ? 1 : 0)
            ];
            const cut = [
                [0, 0.33],
                [0.355, 0.67],
                [0.695, 1]
            ];
            let base = "";
            let light = "";
            let dark = "";
            let warm = "";
            const back = curve([
                P(-0.02, 0.3),
                P(0, 1.16),
                P(0.5, 1.2),
                P(0.97, 1.2),
                P(1.06, 0.7),
                P(1.03, 0.1),
                P(0.5, -0.1),
                P(0.1, -0.14)
            ]);
            let moss = "";
            cut.forEach(([a, b], k) => {
                const e = k === 2;
                const w = e ? 0.12 : 0;
                const q = (u: number, v: number) => {
                    const p = P(u, v);
                    return [p[0] + (r() - 0.5) * 1.4, p[1] + (r() - 0.5) * 1.4];
                };
                const A = q(a, 0.02 + w * 0.3);
                const B = q(a + (b - a) * 0.45, -0.09 + w);
                const C = q(b - (e ? 0.07 : 0), 0.05 + w);
                const D = q(b, 0.4);
                const E = q(b - (e ? 0.05 : 0), 0.93 - w * 0.6);
                const F = q(a + (b - a) * 0.5, 1.02 - w * 0.4);
                const H = q(a, 0.96);
                const M = q(a + (b - a) * 0.5, 0.38 + r() * 0.1);
                const N = q(b - 0.03, 0.46);
                base += polygon([A, B, C, D, E, F, H]);
                light += polygon([A, B, C, N, M]);
                dark += polygon([H, F, E, q(b - 0.02, 0.7), q(a + (b - a) * 0.5, 0.74)]);
                if (k < 2) {
                    dark += polygon([C, D, E, q(b - 0.035, 0.5)]);
                }
                warm += polygon(
                    k
                        ? [H, F, q(a + (b - a) * 0.5, 0.9), q(a, 0.86)]
                        : [P(0, 0.2), P(-0.02, 0.6), H, F, P(0.17, 0.88), P(0.045, 0.8), P(0.05, 0.3)]
                );
            });
            const top = (u: number, n: number, hh: number) => {
                const p = P(u, 0.04);
                moss +=
                    curve([
                        [p[0] + 6, p[1] + 1.4],
                        [p[0] + 3, p[1] - 2],
                        [p[0] - 2, p[1] - 2.4],
                        [p[0] - 6.5, p[1] + 0.6],
                        [p[0] - 3, p[1] + 2.4, 1],
                        [p[0] - 0.5, p[1] + 1.6],
                        [p[0] + 2, p[1] + 3.4, 1]
                    ]) + tuft(r, p[0] - 1, p[1] - 0.6, n, hh, 0.9, -0.2);
            };
            top(0.34, 5, 6);
            if (i !== 3) {
                top(0.69, 3, 4);
            }
            if (i === 3) {
                moss += beard(r, P(0.3, 1)[0], P(0.3, 1)[1] - 1, 20) + beard(r, P(0.55, 1)[0], P(0.55, 1)[1] - 1, 13);
            }
            return `<svg style="left:${x}px;top:${y}px" width="1" height="1">${shape("h2", back)}${shape("h0", base)}${shape("h1", light)}${shape("h4", dark)}${shape("h3", warm)}${shape("h5", moss)}</svg>`;
        })
        .join("")}</div>`;
};

const SHIP: { hull: Point[]; masts: string; sails: Point[][]; shade: string } = {
    hull: [
        [-46, -9],
        [-30, -7],
        [20, -7],
        [38, -11],
        [54, -17],
        [40, -6],
        [32, 6],
        [-34, 6],
        [-42, 0]
    ],
    masts: "M-27 -7L-26 -58L-24.6 -58L-24 -7ZM-3 -7L-2 -76L-.4 -76L.6 -7ZM20 -8L20.6 -60L22 -60L23 -8ZM36 -11L64 -27L64.6 -26L38 -9ZM-39 -51L-13 -52L-13 -50.8L-39 -49.8ZM-16 -68L13 -69L13 -67.6L-16 -66.6ZM-18 -40L15 -41L15 -39.6L-18 -38.6ZM10 -55L34 -55L34 -53.8L10 -53.8ZM-37 -28L-12 -29L-12 -27.8L-37 -26.8Z",
    sails: [
        [
            [-37, -50],
            [-15, -51],
            [-12, -38],
            [-16, -33],
            [-20, -38],
            [-27, -32],
            [-31, -39],
            [-36, -36],
            [-40, -41]
        ],
        [
            [-14, -67],
            [11, -68],
            [15, -50],
            [10, -45],
            [5, -51],
            [-2, -44],
            [-7, -52],
            [-12, -47],
            [-18, -52]
        ],
        [
            [-16, -39],
            [13, -40],
            [18, -21],
            [11, -15],
            [6, -23],
            [-2, -14],
            [-9, -22],
            [-15, -16],
            [-20, -23]
        ],
        [
            [12, -54],
            [32, -54],
            [36, -37],
            [29, -31],
            [25, -38],
            [17, -31],
            [10, -38]
        ],
        [
            [27, -46],
            [60, -26],
            [45, -22],
            [39, -15],
            [33, -24]
        ],
        [
            [-35, -27],
            [-14, -28],
            [-10, -16],
            [-17, -12],
            [-24, -18],
            [-33, -12],
            [-39, -18]
        ]
    ],
    shade: "M-37 -50L-31 -50L-33 -40L-31 -39L-36 -36L-40 -41ZM-14 -67L-7 -67L-10 -52L-7 -52L-12 -47L-18 -52ZM-16 -39L-9 -39L-12 -24L-9 -22L-15 -16L-20 -23ZM12 -54L18 -54L16 -40L17 -31L10 -38ZM-35 -27L-29 -27L-31 -17L-33 -12L-39 -18ZM27 -46L33 -42L36 -28L33 -24Z"
};

export const createForest: CreateForest = kit => {
    const { world, cam, fire } = kit;
    const still = () => kit.still();
    const running = createRunning();

    /* ---------- the canvas: everything between the sky and the trunks ---------- */
    const paths = {} as Paths; // paths of the giant and the rocks, made once
    function carve() {
        const p = (d: string) => new Path2D(d);
        const r = seededRandom(77);
        // the head, seen from the right front. It looks to the fire. x 0, y 0 is between nose and near eye
        const head = [
            [-40, -62],
            [-22, -70],
            [6, -69],
            [30, -66],
            [47, -52],
            [57, -30],
            [58, -4],
            [55, 20],
            [46, 40],
            [28, 55],
            [2, 63],
            [-24, 62],
            [-38, 52],
            [-43, 40],
            [-40, 34],
            [-45, 27],
            [-46, 20],
            [-58, 17],
            [-61, 9],
            [-55, 0],
            [-51, -9],
            [-50, -17],
            [-59, -24],
            [-60, -34],
            [-51, -46]
        ];
        paths.head = p(rockPath(head, 5, 0.07, 2));
        paths.dark = p(
            rockPath(
                [
                    [22, -66],
                    [47, -52],
                    [58, -28],
                    [58, -4],
                    [55, 20],
                    [46, 40],
                    [28, 55],
                    [14, 60],
                    [22, 40],
                    [16, 22],
                    [27, 6],
                    [21, -14],
                    [31, -34]
                ],
                8,
                0.1
            ) +
                rockPath(
                    [
                        [-58, -25],
                        [-34, -21],
                        [-24, -25],
                        [14, -23],
                        [19, -14],
                        [12, 1],
                        [-6, 3],
                        [-22, -4],
                        [-28, -8],
                        [-40, -4],
                        [-52, -9]
                    ],
                    9,
                    0.07
                ) +
                rockPath(
                    [
                        [-58, 17],
                        [-40, 13],
                        [-24, 15],
                        [-22, 21],
                        [-38, 23],
                        [-46, 20]
                    ],
                    4,
                    0.06,
                    1
                ) +
                rockPath(
                    [
                        [-18, 14],
                        [-9, 20],
                        [-2, 32],
                        [-9, 30],
                        [-15, 22]
                    ],
                    3,
                    0.1,
                    1
                )
        );
        paths.brow = p(
            rockPath(
                [
                    [-59, -33],
                    [-50, -44],
                    [-38, -41],
                    [-20, -46],
                    [2, -41],
                    [14, -32],
                    [12, -26],
                    [-20, -30],
                    [-34, -26],
                    [-56, -27]
                ],
                11,
                0.09
            )
        );
        paths.light = p(
            rockPath(
                [
                    [-37, -20],
                    [-30, -18],
                    [-29, 0],
                    [-26, 12],
                    [-40, 12],
                    [-59, 15],
                    [-60, 9],
                    [-48, -2]
                ],
                12,
                0.06
            ) +
                rockPath(
                    [
                        [-22, 3],
                        [-4, 8],
                        [9, 5],
                        [6, 14],
                        [-6, 17],
                        [-19, 11]
                    ],
                    13,
                    0.1,
                    1
                ) +
                rockPath(
                    [
                        [-42, 41],
                        [-26, 42],
                        [-8, 44],
                        [-14, 52],
                        [-34, 53]
                    ],
                    14,
                    0.1,
                    1
                ) +
                rockPath(
                    [
                        [-44, 26],
                        [-24, 24],
                        [-20, 28],
                        [-40, 31]
                    ],
                    15,
                    0.06,
                    1
                )
        );
        paths.rim = p(
            polygon(
                tornLine(
                    [
                        [-40, -62],
                        [-51, -46],
                        [-60, -34],
                        [-59, -25],
                        [-56, -27],
                        [-56, -34],
                        [-48, -44],
                        [-37, -58]
                    ],
                    seededRandom(5),
                    0.05,
                    1
                )
            ) +
                polygon([
                    [-51, -9],
                    [-55, 0],
                    [-61, 9],
                    [-58, 17],
                    [-55, 14],
                    [-57, 9],
                    [-50, 0],
                    [-47, -8]
                ]) +
                polygon([
                    [-45, 27],
                    [-40, 34],
                    [-43, 40],
                    [-38, 52],
                    [-24, 62],
                    [-33, 52],
                    [-39, 40],
                    [-37, 34],
                    [-42, 28]
                ])
        );
        paths.cracks = p(
            brushStroke(-14, -68, -8, -44, 0.8, 0.1) +
                brushStroke(-8, -44, -16, -33, 0.7) +
                brushStroke(8, -22, 24, -30, 0.8, 0.1) +
                brushStroke(36, -44, 30, -14, 1, 0.12) +
                brushStroke(30, -14, 38, 6, 0.8) +
                brushStroke(38, 6, 32, 28, 0.9, -0.1) +
                brushStroke(-30, -36, -20, -38, 0.6) +
                brushStroke(4, 18, 12, 40, 0.7, 0.1) +
                brushStroke(44, -20, 50, 8, 0.8, 0.1)
        );
        paths.mouth = p(
            rockPath(
                [
                    [-43, 33],
                    [-28, 31],
                    [-8, 33],
                    [8, 30],
                    [4, 34],
                    [-10, 38],
                    [-30, 37],
                    [-41, 38]
                ],
                6,
                0.1,
                1
            )
        );
        paths.smile = p(
            curve([
                [-44, 29],
                [-39, 35],
                [-24, 38],
                [-6, 36],
                [8, 28],
                [16, 15],
                [20, 15],
                [15, 30],
                [-2, 41],
                [-25, 44],
                [-41, 39]
            ])
        );
        // what grows on it
        const top = [
            [-34, -60, 26],
            [-20, -66, 40],
            [-7, -68, 31],
            [8, -67, 49],
            [21, -64, 36],
            [34, -58, 28],
            [44, -50, 20]
        ];
        paths.hair = p(top.map(([x, y, h]) => flag(r, x, y + 2, h, 1, 0.52)).join(""));
        paths.turf = p(
            curve([
                [-46, -52],
                [-40, -62],
                [-22, -71],
                [6, -72],
                [30, -69],
                [46, -56],
                [54, -40],
                [50, -44, 1],
                [44, -46],
                [38, -54, 1],
                [28, -57],
                [22, -61, 1],
                [8, -60],
                [2, -64, 1],
                [-14, -61],
                [-20, -65, 1],
                [-32, -56],
                [-38, -57, 1]
            ]) +
                tuft(r, -42, -52, 4, 8) +
                tuft(r, 50, -40, 5, 9) +
                tuft(r, -54, -31, 4, 6) +
                tuft(r, -8, -37, 3, 5)
        );
        let k = "";
        for (let i = 0; i < 26; i++) {
            const u = i / 25;
            const x = mix(-41, 44, u);
            const y = mix(44, 38, u) + sin(u * 3.1) * 14;
            k += beard(r, x, y - 4, 26 + sin(u * 3) * 34 * (0.5 + r() * 0.7));
        }
        paths.kelp = p(k);
        k = "";
        for (let i = 0; i < 9; i++) {
            const u = r();
            k += beard(r, mix(-30, 26, u), 50 + r() * 6, 18 + r() * 34);
        }
        paths.kelp2 = p(k);
        // the body as he sits: shoulders, arms around the knees
        paths.body = p(
            rockPath(
                [
                    [-34, 40],
                    [-62, 52],
                    [-88, 66],
                    [-102, 92],
                    [-108, 130],
                    [-110, 190],
                    [120, 190],
                    [118, 130],
                    [112, 92],
                    [96, 62],
                    [62, 46],
                    [44, 30]
                ],
                21,
                0.07
            )
        );
        paths.bodyD = p(
            rockPath(
                [
                    [62, 46],
                    [96, 62],
                    [112, 92],
                    [118, 130],
                    [120, 190],
                    [78, 190],
                    [84, 130],
                    [70, 92],
                    [48, 74]
                ],
                22,
                0.09
            ) +
                rockPath(
                    [
                        [-44, 70],
                        [44, 70],
                        [40, 190],
                        [-60, 190],
                        [-52, 110]
                    ],
                    23,
                    0.08
                )
        );
        paths.knee = p(
            rockPath(
                [
                    [-104, 190],
                    [-98, 128],
                    [-86, 104],
                    [-64, 94],
                    [-42, 104],
                    [-32, 132],
                    [-28, 190]
                ],
                24,
                0.08
            ) +
                rockPath(
                    [
                        [10, 190],
                        [14, 134],
                        [28, 106],
                        [52, 98],
                        [76, 110],
                        [86, 140],
                        [90, 190]
                    ],
                    25,
                    0.08
                )
        );
        paths.kneeL = p(
            rockPath(
                [
                    [-98, 126],
                    [-86, 104],
                    [-64, 94],
                    [-52, 99],
                    [-66, 108],
                    [-78, 124],
                    [-84, 150],
                    [-96, 150]
                ],
                26,
                0.08,
                1
            ) +
                rockPath(
                    [
                        [14, 134],
                        [28, 106],
                        [52, 98],
                        [60, 102],
                        [42, 112],
                        [32, 130],
                        [26, 156],
                        [14, 156]
                    ],
                    27,
                    0.08,
                    1
                ) +
                rockPath(
                    [
                        [-88, 66],
                        [-62, 52],
                        [-44, 47],
                        [-56, 62],
                        [-80, 78],
                        [-94, 100],
                        [-100, 92]
                    ],
                    28,
                    0.08,
                    1
                )
        );
        // the arms on our bank, in the morning
        paths.arms = p(
            rockPath(
                [
                    [-118, 84],
                    [-112, 66],
                    [-92, 58],
                    [-60, 56],
                    [-20, 60],
                    [30, 58],
                    [70, 56],
                    [98, 62],
                    [116, 78],
                    [120, 120],
                    [-118, 120]
                ],
                31,
                0.06
            )
        );
        paths.armsL = p(
            rockPath(
                [
                    [-112, 68],
                    [-92, 58],
                    [-60, 56],
                    [-20, 60],
                    [30, 58],
                    [66, 56],
                    [40, 66],
                    [0, 68],
                    [-40, 65],
                    [-84, 68],
                    [-108, 76]
                ],
                32,
                0.07
            )
        );
        paths.gaps = p(
            rockPath(
                [
                    [-94, 70],
                    [-88, 60],
                    [-60, 56],
                    [-40, 60],
                    [-38, 80],
                    [-56, 88],
                    [-80, 92],
                    [-92, 86]
                ],
                45,
                0.05,
                1
            )
        );
        paths.nails = p(
            [
                [-86, 63],
                [-74, 60],
                [-61, 59],
                [-49, 61]
            ]
                .map(
                    ([x, y]) =>
                        brushStroke(x - 3, y + 4, x + 3, y + 3, 2) + brushStroke(x - 2, y + 9, x - 1, y + 16, 1.2)
                )
                .join("")
        );
        paths.fingers = p(
            [
                [-86, 63],
                [-74, 60],
                [-61, 59],
                [-49, 61]
            ]
                .map(([x, y], i) =>
                    rockPath(
                        [
                            [x - 6, y + 5],
                            [x - 2, y],
                            [x + 4, y + 1],
                            [x + 6, y + 7],
                            [x + 4, y + 21 - i],
                            [x, y + 26 - i],
                            [x - 5, y + 21 - i]
                        ],
                        40 + i,
                        0.07,
                        1
                    )
                )
                .join("")
        );
        // the other rocks: [x, scale, paths]
        const stack = (o: Point[], dk: Point[], lt: Point[], trees: string, s: number) => ({
            b: p(rockPath(o, s, 0.09)),
            d: p(rockPath(dk, s + 1, 0.1)),
            l: p(rockPath(lt, s + 2, 0.1)),
            t: p(trees)
        });
        paths.s1 = stack(
            [
                [-22, 40],
                [-19, 6],
                [-21, -14],
                [-14, -34],
                [-3, -40],
                [9, -37],
                [13, -20],
                [11, -6],
                [17, 8],
                [20, 40]
            ],
            [
                [2, -39],
                [9, -37],
                [13, -20],
                [11, -6],
                [17, 8],
                [20, 40],
                [6, 40],
                [7, 4],
                [2, -14]
            ],
            [
                [-20, -13],
                [-14, -34],
                [-8, -36],
                [-12, -18],
                [-11, 0],
                [-15, 14],
                [-19, 8]
            ],
            flag(r, -8, -36, 17, 1) + flag(r, 1, -39, 25, 1) + flag(r, 8, -36, 14, 1) + tuft(r, -13, -33, 4, 6),
            51
        );
        paths.s2 = stack(
            [
                [-15, 30],
                [-12, -4],
                [-8, -19],
                [2, -22],
                [9, -14],
                [11, 4],
                [15, 30]
            ],
            [
                [3, -21],
                [9, -14],
                [11, 4],
                [15, 30],
                [5, 30],
                [4, 0]
            ],
            [
                [-12, -4],
                [-8, -19],
                [-3, -20],
                [-6, -4],
                [-8, 10]
            ],
            flag(r, -1, -20, 14, 1) + flag(r, 5, -18, 9, 1),
            61
        );
        paths.arch = stack(
            [
                [-46, 30],
                [-43, -6],
                [-36, -22],
                [-18, -29],
                [6, -27],
                [22, -20],
                [30, -2],
                [34, 30],
                [18, 30],
                [15, 6],
                [8, -7],
                [-4, -10],
                [-14, -4],
                [-19, 12],
                [-20, 30]
            ],
            [
                [6, -27],
                [22, -20],
                [30, -2],
                [34, 30],
                [22, 30],
                [20, 2],
                [10, -14]
            ],
            [
                [-43, -6],
                [-36, -22],
                [-18, -29],
                [-22, -20],
                [-34, -12],
                [-37, 8],
                [-42, 8]
            ],
            flag(r, -26, -26, 12, 1) + flag(r, -12, -28, 18, 1) + flag(r, 1, -27, 13, 1),
            71
        );
        paths.cape = stack(
            [
                [-420, 40],
                [-420, -70],
                [-330, -78],
                [-260, -62],
                [-190, -60],
                [-130, -44],
                [-84, -32],
                [-46, -25],
                [-20, -20],
                [6, -19],
                [17, -11],
                [21, 2],
                [32, 12],
                [36, 40]
            ],
            [
                [-420, 40],
                [-420, -30],
                [-300, -34],
                [-200, -24],
                [-110, -14],
                [-60, 0],
                [-24, -4],
                [4, 6],
                [20, 40]
            ],
            [
                [-40, -28],
                [-22, -27],
                [4, -26],
                [16, -16],
                [6, -14],
                [-8, -20],
                [-30, -18]
            ],
            Array.from({ length: 40 }, (_, i) => {
                const x = -415 + i * 9.6;
                return flag(
                    r,
                    x,
                    (x < -190 ? -62 : x < -84 ? mix(-58, -32, (x + 190) / 106) : -27) + 3,
                    18 + r() * 28 + (x < -200 ? 16 : 0),
                    1,
                    0.5
                );
            }).join(""),
            81
        );
        paths.cape2 = stack(
            [
                [-40, 40],
                [-34, 10],
                [-12, -6],
                [30, -26],
                [90, -34],
                [180, -58],
                [300, -66],
                [460, -60],
                [460, 40]
            ],
            [
                [30, 40],
                [60, 4],
                [140, -8],
                [300, -20],
                [460, -14],
                [460, 40]
            ],
            [
                [-34, 10],
                [-12, -6],
                [30, -26],
                [60, -30],
                [20, -12],
                [-10, 6]
            ],
            Array.from({ length: 42 }, (_, i) => {
                const x = 22 + i * 10.4;
                return flag(
                    r,
                    x,
                    (x < 90 ? -24 : x < 180 ? mix(-32, -56, (x - 90) / 90) : -60) + 3,
                    18 + r() * 34 + (x > 160 ? 12 : 0),
                    1,
                    0.5
                );
            }).join(""),
            91
        );
        paths.house = p("M-5 1L-3.4 -31L3.4 -31L5 1Z");
        paths.houseD = p("M1 1L1 -31L3.4 -31L5 1ZM-4.6 -9L4.6 -9L4.2 -16L-4.2 -16Z");
        paths.lamp = p("M-4.6 -31L4.6 -31L4.6 -33L-4.6 -33ZM-3.8 -39.5L0 -44.5L3.8 -39.5Z");
        paths.hut = p("M7 1L7 -8L13 -13L20 -8L20 1Z");
        let w = "";
        [
            [-34, 12, -7],
            [-24, 21, -8],
            [-13, 27, -8],
            [-1, 30, -7],
            [11, 27, -5],
            [22, 20, -4],
            [31, 13, -2]
        ].forEach(([x, h, b]) => {
            w += `M${x} 0C${x - 5} ${-h * 0.4} ${x - 4 + b * 0.2} ${-h * 0.8} ${x - b * 0.6} ${-h}L${x - b * 0.6 + 3} ${-h + 1.6}C${x + 0.5} ${-h * 0.72} ${x} ${-h * 0.4} ${x + 4} 0Z`;
        });
        paths.wreck = p(w + "M-42 1Q-10 -5 38 1L38 5L-42 5Z");
        paths.print = p(
            curve([
                [-11, 1],
                [-6, -3.4],
                [3, -3.6],
                [9, -1.4],
                [11, 1.4],
                [5, 3.6],
                [-5, 3.4]
            ]) +
                curve([
                    [12, -1],
                    [14, -2.4],
                    [16, -1],
                    [14, 0.6]
                ]) +
                curve([
                    [13, 2.6],
                    [15, 1.4],
                    [17, 2.6],
                    [15, 4]
                ])
        );
    }

    let canvas!: HTMLCanvasElement;

    let pen!: CanvasRenderingContext2D;

    let viewWidth = 0;

    let viewLeft = 0;

    let zoom = 1;

    let pixels = 1;

    let story: { at: number; ms: number; f: (u: number, t: number) => void } | null = null;

    let changingFrom: { s: State; c: number[][] } | null = null;

    const state = { ...STATES[0] };

    let colours = PALETTES[0];

    const tones = {} as Colours;

    let drawnAt = 0;

    let lastClock = 3;

    const wishes: Wishes = {}; // act: what the story moments ask for
    /** sideways: next to the name of the person at the back. down: while the stories are read he looks over the bank below the lanterns */
    let aside = 0;

    let dip = 0;

    const shore = (x: number) => mix(-15, 31, state.tide) + (x - 1000) * 0.018 - Math.abs(x - 1000) ** 1.6 * 0.0016;

    const paint = (k: ColourName, p?: Path2D) => {
        pen.fillStyle = tones[k];
        if (p) {
            pen.fill(p);
        } else {
            pen.fill();
        }
    };

    function edge(f: (a: number) => number, x0: number, x1: number, st: number, back = false) {
        let first = !back;
        if (!back) {
            pen.beginPath();
        }
        for (let i = 0, n = Math.ceil((x1 - x0) / st); i <= n; i++) {
            const x = back ? x1 - i * st : x0 + i * st;
            const y = f(x);
            if (first) {
                pen.moveTo(x, y);
            } else {
                pen.lineTo(x, y);
            }
            first = false;
        }
    }

    const paintBetween = (
        k: ColourName,
        a: (a: number) => number,
        b: (a: number) => number,
        x0: number,
        x1: number,
        st = 8
    ) => {
        edge(a, x0, x1, st);
        edge(b, x0, x1, st, true);
        pen.closePath();
        paint(k);
    };

    const addLens = (x: number, y: number, w: number, h: number) => {
        pen.moveTo(x - w, y);
        pen.quadraticCurveTo(x - w * 0.1, y - h, x + w, y);
        pen.quadraticCurveTo(x + w * 0.2, y + h, x - w, y);
    };

    function inPlace(x: number, y: number, s: number, wl: number, draw: () => void, sx = s) {
        pen.save();
        pen.beginPath();
        pen.rect(0, -400, 2000, 400 + wl);
        pen.clip();
        pen.translate(x, y);
        pen.scale(sx, s);
        draw();
        pen.restore();
    }

    const paintRock = (g: Rock, a: ColourName, b: ColourName) => {
        paint("tree", g.t);
        paint(a, g.b);
        paint(b, g.d);
    };

    /** water that plays around the foot of a rock */
    const paintCollar = (x: number, y: number, w: number, t: number, s: number) => {
        pen.beginPath();
        for (let i = -3; i <= 3; i++) {
            const u = i / 3.4;
            const k = 0.55 + 0.45 * sin(t * 1.3 + i * 1.9 + s);
            addLens(x + u * w, y + 1 + Math.abs(u) * -1.5 + k, w * 0.2 * (0.6 + k * 0.7), 1.1 + 1.5 * k);
        }
        paint("foam");
    };

    /** fog as torn paper: long flat strips that lie over each other, with frayed ends that creep out and draw back */
    function paintFog(k: ColourName, k2: ColourName, x: number, y: number, w: number, h: number, t: number, s: number) {
        const strips = (n: number, from: number, thick: number, reach: number) => {
            pen.beginPath();
            for (let j = 0; j < n; j++) {
                const v = n > 1 ? j / (n - 1) : 0;
                const q = j * 2.3 + s * 1.7 + from;
                const W = w * reach * (0.62 + 0.38 * v);
                const a = x - W * (1 + 0.22 * sin(q) + 0.13 * sin(t * 0.23 + q * 2));
                const b = x + W * (1 + 0.22 * sin(q * 1.6 + 1) + 0.13 * sin(t * 0.19 + q * 3));
                const yy = y - h * (0.9 - v * 0.9) + sin(t * 0.31 + q) * h * 0.03;
                const th = h * thick * (0.8 + 0.4 * Math.abs(sin(q * 1.3)));
                const N = 44;
                const up = [];
                const lo = [];
                for (let i = 0; i <= N; i++) {
                    const u = (i / N) * 2 - 1;
                    const e = 1 - Math.abs(u);
                    const px = mix(a, b, i / N);
                    const fray = e < 0.42 ? 0.45 + 0.55 * Math.abs(sin(px * 0.09 + q * 3)) : 1;
                    const body = clamp(e * 2.6) ** 0.9;
                    up.push([
                        px,
                        yy -
                            th *
                                body *
                                fray *
                                (0.66 + 0.5 * sin(px * 0.024 + q + t * 0.17) * sin(px * 0.009 - q * 2 + t * 0.11)) -
                            (0.5 + 0.5 * sin(px * 0.031 + q * 1.3 - t * 0.15)) * th * 0.35 * body
                    ]);
                    lo.push([
                        px,
                        yy +
                            th *
                                0.62 *
                                body *
                                (e < 0.5 ? 0.3 + 0.7 * Math.abs(sin(px * 0.067 + q * 5)) : 1) *
                                (0.8 + 0.2 * sin(px * 0.034 - q - t * 0.13))
                    ]);
                }
                pen.moveTo(a, yy);
                for (const p of up) {
                    pen.lineTo(p[0], p[1]);
                }
                for (const p of lo.reverse()) {
                    pen.lineTo(p[0], p[1]);
                }
            }
        };
        strips(4, 0, 0.27, 1);
        paint(k);
        strips(3, 4, 0.045, 0.62);
        paint(k2);
    }

    function paintEye(x: number, y: number, w: number, h: number, o: number, lx: number) {
        if (o < 0.03 && state.arms > 0.5) {
            pen.beginPath();
            pen.moveTo(x - w * 1.05, y + h * 0.5);
            pen.quadraticCurveTo(x - w * 0.5, y - h * 0.95, x + w * 0.1, y - h * 0.8);
            pen.quadraticCurveTo(x + w * 0.8, y - h * 0.6, x + w * 1.1, y + h * 0.45);
            pen.quadraticCurveTo(x, y - h * 0.5, x - w * 1.05, y + h * 0.5);
            paint("light");
            pen.beginPath();
            pen.moveTo(x - w * 1.1, y + h * 0.6);
            pen.quadraticCurveTo(x, y - h * 0.55, x + w * 1.15, y + h * 0.5);
            pen.quadraticCurveTo(x, y - h * 0.1, x - w * 1.1, y + h * 0.6);
            pen.fillStyle = "#1c2b33";
            pen.fill();
            return;
        }
        if (o < 0.03) {
            pen.beginPath();
            addLens(x, y + h * 0.2, w, 1);
            pen.fillStyle = tones.rock;
            pen.fill();
            return;
        }
        pen.beginPath();
        pen.moveTo(x - w, y + h * 0.15);
        pen.quadraticCurveTo(x - w * 0.1, y - h * mix(1.7, 2.6, state.arms) * o, x + w, y + h * 0.05);
        pen.quadraticCurveTo(x + w * 0.1, y + h * mix(1.2, -0.35, state.arms) * o, x - w, y + h * 0.15);
        pen.fillStyle = tones.eye;
        pen.fill();
        pen.save();
        pen.clip();
        pen.fillStyle = "#0b181c";
        pen.beginPath();
        pen.ellipse(x + lx * w * 0.26, y - h * 0.5 * state.arms * o, w * 0.56, h * 0.95, 0, 0, 7);
        pen.fill();
        pen.fillStyle = "#ffb75a";
        pen.beginPath();
        pen.ellipse(
            x + lx * w * 0.26 - w * 0.16,
            y - h * (0.14 + 0.5 * state.arms * o),
            w * 0.13,
            h * (0.22 + 0.06 * (fire.flick || 1)),
            0,
            0,
            7
        );
        pen.fill();
        pen.restore();
    }

    function paintGiant(t: number, lit: number) {
        const gx = state.gx + aside;
        const br = sin(t * 0.55) * 0.8;
        const e = wishes.eye ?? state.eye;
        const blink = wishes.eye == null && t % 6.7 < 0.32 ? Math.abs((t % 6.7) - 0.16) / 0.16 : 1;
        const look = wishes.look ?? (state.eye ? clamp(sin(t * 0.37) * 1.6 - 0.7, -1, 0.5) : -0.6);
        const y = state.gy + br * 0.6 + (wishes.dy || 0) - dip * 26;
        const gs = state.gs * (1 + 0.2 * dip);
        if (state.wl > state.gy + 40 * state.gs) {
            inPlace(gx, y - br * 0.4 + br * 0.8, gs, state.wl, () => {
                paint("rock", paths.body);
                paint("dark", paths.bodyD);
                paint("rock", paths.knee);
                paint("light", paths.kneeL);
            });
        }
        inPlace(gx, y, gs, state.wl, () => {
            pen.rotate((wishes.tilt || 0) + (state.arms ? -0.05 * state.arms : 0));
            paint("tree", paths.hair);
            paint("weed", paths.kelp);
            paint("rock", paths.head);
            paint("dark", paths.dark);
            paint("light", paths.light);
            pen.save();
            pen.translate(0, -5.5 * state.brow);
            pen.rotate(0.07 * state.brow);
            paint("light", paths.brow);
            pen.restore();
            paint("dark", paths.cracks);
            paint("dark", state.arms > 0.6 ? paths.smile : paths.mouth);
            if (state.sun > 0.02) {
                pen.globalAlpha = state.sun;
                paint("rim", paths.rim);
                pen.globalAlpha = 1;
            }
            if (state.warm > 0.02) {
                pen.globalAlpha = state.warm * (0.55 + 0.2 * (fire.flick || 1));
                pen.fillStyle = "#c0683a";
                pen.fill(paths.rim);
                pen.globalAlpha = 1;
            }
            if (lit > 0.02) {
                pen.globalAlpha = lit * 0.8;
                paint("beam", paths.light);
                paint("beam", paths.rim);
                pen.globalAlpha = 1;
            }
            const o = Math.max(e * blink, lit > 0.3 && state.fog > 0.5 ? clamp((lit - 0.3) * 2) * 0.8 : 0);
            paintEye(-4, -9, 12.5, 8.4, o, look);
            paintEye(-42.5, -11.5, 6.6, 7.4, wishes.one ? 0 : o, look);
            paint("tree", paths.turf);
            paint("weed", paths.kelp2);
        });
    }

    function paintWaves(t: number, x0: number, x1: number, under: number, over: number) {
        for (let w = 0; w < 5; w++) {
            const k = ((t / 17 + w / 5) % 1) * 1.36;
            const s = w * 2.4 + Math.floor(t / 17 + w / 5) * 1.7;
            const p = Math.min(1, k);
            const pp = p ** 1.9;
            if (k < 1) {
                const y = (x: number) => mix(SEA_LINE + 2, shore(x), pp) + wobble(x, 0, s) * 2.6 * p;
                const m = shore(1000);
                if (mix(SEA_LINE, m, pp) < under || mix(SEA_LINE, m, pp) >= over) continue;
                const e = (x: number) => clamp(wobble(x * (1.5 - p * 0.7), t * 0.35, s) + 0.42) * (1 + 7.5 * pp);
                const b = clamp((p - 0.6) / 0.4);
                paintBetween(
                    "trough",
                    x => y(x) + 0.2,
                    x => y(x) + e(x) * 0.75,
                    x0,
                    x1
                );
                paintBetween(
                    state.glow > 0.5 ? "sheet" : "glint",
                    x => y(x) - e(x) * 0.55,
                    x => y(x) - e(x) * 0.18,
                    x0,
                    x1
                );
                if (b > 0) {
                    paintBetween(
                        "foam",
                        x => y(x) - e(x) * 0.5 * b,
                        x =>
                            y(x) +
                            e(x) * b * (0.42 + 0.3 * Math.abs(sin(x * 0.19 + s + t * 0.9)) + 0.2 * sin(x * 0.07 - t)),
                        x0,
                        x1,
                        4
                    );
                }
            } else {
                if (shore(1000) < under) continue;
                const q = (k - 1) / 0.36;
                const run = q < 0.34 ? 1 - (1 - q / 0.34) ** 2 : 1 - ((q - 0.34) / 0.66) ** 1.7;
                const f = (x: number) =>
                    shore(x) -
                    2 +
                    run * (15 + 5 * wobble(x * 0.8, 0, s)) +
                    run * 2.2 * Math.abs(sin(x * 0.045 + s + wobble(x, 0, s) * 2));
                const th = 2.6 * (1 - q) + 0.5;
                paintBetween("sheet", x => shore(x) - 3, f, x0, x1, 6);
                paintBetween(
                    "foam",
                    x => f(x) - th * clamp(0.75 + wobble(x * 2.2, t * 0.6, s)),
                    x => f(x) + 0.5,
                    x0,
                    x1,
                    4
                );
                if (q > 0.3) {
                    paintBetween(
                        "foam",
                        x => mix(shore(x), f(x), 0.5) + sin(x * 0.11 + s) * 1.4,
                        x =>
                            mix(shore(x), f(x), 0.5) +
                            sin(x * 0.11 + s) * 1.4 +
                            clamp(wobble(x * 2.6, t * 0.4, s + 2) - q * 0.5) * 3.4,
                        x0,
                        x1,
                        5
                    );
                }
            }
        }
    }

    function drawAll(t: number) {
        const x0 = viewLeft - 8;
        const x1 = viewLeft + viewWidth + 8;
        COLOUR_NAMES.forEach((n, i) => (tones[n] = rgb(colours[i])));
        pen.setTransform(pixels * zoom, 0, 0, pixels * zoom, -viewLeft * pixels * zoom, 230 * pixels * zoom);
        pen.clearRect(0, -230, 2000, 340);
        const turn = (wishes.turn ?? t * 0.8) % 6.283;
        const lampOn = state.lamp * (wishes.lamp ?? 1);
        const dx = cos(turn);
        const lit =
            state.lamp * state.fog > 0.05 ? (wishes.turn ? 0 : clamp(1 - Math.abs(turn - 0.5) / 0.42) * state.lamp) : 0;
        const lx = 884;
        const ly = SEA_LINE - 45;
        const beam = () => {
            const L = 1100 * dx;
            const w = 30 + 46 * Math.abs(sin(turn));
            pen.beginPath();
            pen.moveTo(lx, ly - 1.5);
            pen.lineTo(lx + L, ly - w * 1.1);
            pen.lineTo(lx + L, ly + w);
            pen.lineTo(lx, ly + 1.5);
            pen.closePath();
        };
        if (state.fog > 0.02) {
            paintFog(
                "fog2",
                "fog1",
                mix(1700, 1160, state.fog),
                SEA_LINE,
                330 * state.fog + 60,
                52 * state.fog + 8,
                t,
                4
            );
            paintFog("fog1", "far", mix(300, 930, state.fog), SEA_LINE, 270 * state.fog + 60, 34 * state.fog + 8, t, 1);
        }
        if (lampOn > 0.02 && Math.abs(dx) > 0.12) {
            pen.save();
            beam();
            pen.globalAlpha = state.lamp * clamp((Math.abs(dx) - 0.12) * 1.6) * mix(0.2, 0.42, state.fog);
            paint("beam");
            pen.restore();
        }
        // the sea
        pen.fillStyle = tones.far;
        pen.fillRect(x0, SEA_LINE, x1 - x0, 140);
        paintBetween(
            "sea",
            x => SEA_LINE + 11 + wobble(x * 0.7, t * 0.3, 1) * 3,
            () => 100,
            x0,
            x1,
            14
        );
        paintBetween(
            "near",
            x => mix(SEA_LINE + 11, shore(x), 0.52) + wobble(x, t * 0.35, 4) * 4,
            () => 100,
            x0,
            x1,
            12
        );
        const lamp = state.sun > 0.5 ? 905 : 936;
        const sp = state.sun > 0.5 ? 1.5 : 1;
        pen.beginPath();
        for (const [a, b, d, e] of DOTS) {
            const near = a < 0.5;
            const y = SEA_LINE + 1.5 + b * b * (shore(1000) - SEA_LINE - 6);
            const x = near ? lamp + (e - 0.5) * (12 + (y - SEA_LINE) * 1.5) : x0 + e * (x1 - x0);
            const g = Math.max(0, sin(t * (0.6 + d * 0.9) + d * 40));
            if (g > 0.05) {
                addLens(x, y, (3 + (y - SEA_LINE) * 0.22) * g * (near ? sp * 1.3 : 0.8), 0.7 + (y - SEA_LINE) * 0.02);
            }
        }
        paint("glint");
        if (state.glow > 0.05) {
            pen.beginPath();
            for (const [a, b, d, e] of DOTS) {
                const g = sin(t * (0.9 + a) + e * 30);
                if (g < 0.45) continue;
                const x = x0 + ((d + t * 0.002 * a) % 1) * (x1 - x0);
                const y = mix(SEA_LINE + 8, shore(1000) + 14, b);
                const z = (0.4 + b * 0.9) * g;
                pen.moveTo(x + z, y);
                pen.arc(x, y, z, 0, 7);
            }
            pen.globalAlpha = state.glow;
            paint("foam");
            pen.globalAlpha = 1;
        }
        if (state.pale > 0.4 && !wishes.birds) {
            pen.beginPath();
            for (let i = 0; i < 3; i++) {
                const v = (t * (0.021 + i * 0.004) + i * 0.37) % 1;
                addGull(
                    x0 - 20 + v * (x1 - x0 + 40),
                    SEA_LINE - 32 - i * 11 + sin(t * 0.5 + i * 2) * 5,
                    2.6 + i * 0.5,
                    sin(t * 0.7 + i * 2) > 0.1 ? t * 8 : 1.1 + sin(t) * 0.2
                );
            }
            paint("foam");
        }
        // the far rocks
        inPlace(872, SEA_LINE + 5, 1, SEA_LINE + 8, () => paintRock(paths.cape, "frock", "fdark"));
        inPlace(884, SEA_LINE - 14, 0.86, SEA_LINE, () => {
            pen.fillStyle = rgb([0, 1, 2].map(i => mix(colours[16][i], 250, state.pale)));
            pen.fill(paths.house);
            pen.fill(paths.hut);
            paint("fdark", paths.houseD);
            pen.fillStyle = lampOn > 0.4 ? "#fff0b8" : tones.fdark;
            pen.fillRect(-2.6, -39.5, 5.2, 6.6);
            paint("dark", paths.lamp);
        });
        inPlace(1226, SEA_LINE + 5, 1, SEA_LINE + 8, () => paintRock(paths.cape2, "frock", "fdark"));
        inPlace(1010, SEA_LINE + 3, 0.62, SEA_LINE + 6, () => paintRock(paths.arch, "frock", "fdark"));
        if (state.fog > 0.02) {
            paintFog(
                "fog2",
                "fog1",
                mix(200, 940, state.fog),
                SEA_LINE + 9,
                130 * state.fog + 40,
                25 * state.fog + 6,
                t,
                3
            );
        }
        const y1 = SEA_LINE + 12 + (1 - state.tide) * 12;
        inPlace(948, SEA_LINE + 5, 0.86, y1, () => paintRock(paths.s2, "frock", "fdark"));
        paintCollar(948, y1, 11, t, 2);
        if (wishes.sea) {
            wishes.sea(pen, t);
        }
        // the ground of the sea: wet sand, and what the tide leaves on it
        paintBetween(
            "wet",
            x => shore(x) - 1,
            () => 100,
            x0,
            x1,
            10
        );
        paintBetween(
            "sand",
            x => mix(-2, shore(x) + 21, state.tide) + 12 * (1 - state.tide) + wobble(x, 0, 9) * 2.4,
            () => 100,
            x0,
            x1,
            9
        );
        pen.beginPath();
        for (const [a, b, d, e] of DOTS) {
            const x = x0 + e * (x1 - x0);
            const y = shore(x) + 5 + b * (80 - shore(x));
            addLens(x, y, 6 + a * 22, 0.5 + d);
        }
        paint("ripple");
        const low = 1 - state.tide;
        if (low > 0.3) {
            pen.beginPath();
            for (let i = 0; i < 11; i++) {
                addLens(
                    912 + sin(i * 2.7) * 5,
                    -6 + i * 4.6,
                    (13 - i * 0.6) * (0.55 + 0.45 * sin(t * 0.6 + i * 1.7)),
                    1.3
                );
            }
            pen.globalAlpha = clamp(low * 2 - 0.6);
            pen.fillStyle = "#a35a40";
            pen.fill();
            pen.globalAlpha = 1;
        }
        if (state.wreck > 0.02) {
            inPlace(903, 26 + (1 - state.wreck) * 28, 1.05, 26, () => paint("dark", paths.wreck));
        }
        if (low > 0.4) {
            const k = clamp((low - 0.4) * 1.7);
            [
                [1046, 6, 0.45],
                [1016, 8, 0.5],
                [984, 9, 0.56],
                [954, 12, 0.66],
                [928, 17, 0.8],
                [899, 23, 0.95],
                [866, 32, 1.2],
                [816, 44, 1.5],
                [748, 58, 1.9]
            ].forEach(([x, y, s], i) => {
                const g = clamp(k * 6 - i);
                if (g <= 0) return;
                pen.save();
                pen.translate(x, y);
                pen.scale(-s * g, s * g);
                paint("ripple", paths.print);
                pen.scale(0.8, 0.7);
                pen.fillStyle = "#7fe0c2";
                pen.globalAlpha = 0.55 + 0.3 * sin(t * 0.8 - i * 0.9);
                pen.fill(paths.print);
                pen.restore();
            });
        }
        const line = state.wl;
        paintWaves(t, x0, x1, -99, Math.min(line, 60));
        paintGiant(t, lit);
        if (line < 30) {
            paintCollar(state.gx + aside - 2, line - 0.5, 58 * state.gs, t, 0);
        } else if (line < 60) {
            pen.beginPath();
            for (let i = -4; i < 5; i++) {
                addLens(state.gx + aside + i * 25 + 5 * sin(i * 3), line + 1 + (i & 1), 22 + 3 * sin(t * 0.7 + i), 3.4);
            }
            paint("sheet");
        }
        paintWaves(t, x0, x1, Math.min(line, 60), 999);
        if (state.arms > 0.02) {
            paintArms();
        }
        if (state.fog > 0.02) {
            paintFog(
                "fog1",
                "fog2",
                mix(1700, 1130, state.fog),
                SEA_LINE + 27,
                170 * state.fog + 30,
                23 * state.fog + 5,
                t,
                5
            );
            paintFog(
                "fog3",
                "fog2",
                mix(300, 890, state.fog),
                SEA_LINE + 62,
                210 * state.fog + 30,
                36 * state.fog + 5,
                t,
                8
            );
        }
        if (wishes.top) {
            wishes.top(pen, t);
        }
    }

    /** in the morning he leans on our bank, over the water */
    function paintArms() {
        pen.save();
        pen.translate(state.gx + aside, state.gy - dip * 26 + (1 - smoothstep(state.arms)) * 90);
        pen.scale(state.gs * (1 + 0.2 * dip), state.gs * (1 + 0.2 * dip));
        paint("rock", paths.arms);
        paint("light", paths.armsL);
        paint("dark", paths.gaps);
        paint("rock", paths.fingers);
        paint("light", paths.nails);
        pen.restore();
    }

    /** short phones have little room above the horizon: there the whole place gets smaller, and the canopy hangs from the edge of the screen */
    function fitCanvas() {
        const mid = cam.h ? cam.x + 180 * cam.s : innerWidth / 2;
        const z = clamp(0.3 + (innerHeight * 0.7) / 810, 0.66, 1);
        const k = Math.min(2, devicePixelRatio || 1);
        const w = Math.min(2000, Math.round(Math.max(innerWidth, 390) / z) + 24);
        const x = Math.round(1000 - mid / z - 12);
        if (w === viewWidth && x === viewLeft && k === pixels && z === zoom) return false;
        viewWidth = w;
        viewLeft = x;
        pixels = k;
        zoom = z;
        aside = (1 - z) * 36 + (innerWidth > 704 ? 16 : 0);
        canvas.width = Math.round(viewWidth * pixels * z);
        canvas.height = Math.round(332 * pixels * z);
        canvas.style.cssText = `left:${viewLeft}px;top:-230px;width:${viewWidth}px;height:332px`;
        world.style.setProperty("--oc-z", z.toFixed(3));
        world.style.setProperty(
            "--oc-y",
            Math.round(
                312 * z -
                    innerHeight * 0.37 -
                    (innerWidth < innerHeight ? 0 : innerHeight < 500 ? 118 : 34) -
                    (innerHeight < 640 ? 16 : 0)
            ) + "px"
        );
        return true;
    }

    let timeGoal = 0;

    let changeBegan = -1e9;

    let drawingMs = 0;

    let skipped = false; /* a slow phone draws the sea every second frame */
    function step(t: number) {
        fitCanvas();
        const want = state.arms * (world.dataset["view"] === "sky" ? 1 : 0);
        dip = still() ? want : dip + (want - dip) * 0.06;
        const k = clamp((performance.now() - changeBegan) / CHANGE_MS);
        const start = changingFrom;
        if (start) {
            const g = STATES[timeGoal];
            const late = clamp(k * 1.35 - 0.35);
            const e = smoothstep(k);
            const l = smoothstep(late);
            for (const n of Object.keys(g) as (keyof State)[]) {
                state[n] = mix(
                    start.s[n],
                    g[n],
                    n === "eye" || n === "warm"
                        ? smoothstep(clamp(k * 2.6 - 1.6))
                        : n === "gy" || n === "gs" || n === "arms" || n === "gx"
                          ? l
                          : e
                );
            }
            colours = PALETTES[timeGoal].map((a, i) => a.map((v, j) => mix(start.c[i][j], v, e)));
            if (k >= 1) {
                changingFrom = null;
            }
        }
        drawnAt = performance.now();
        if (story) {
            const u = (drawnAt - story.at) / story.ms;
            if (u >= 1 || u < 0) {
                stop();
            } else {
                story.f(u, t);
            }
        }
        drawAll((lastClock = t));
        drawingMs += (performance.now() - drawnAt - drawingMs) * 0.1;
    }

    const stop = () => {
        story = null;
        for (const k of Object.keys(wishes) as (keyof Wishes)[]) {
            delete wishes[k];
        }
    };

    const start = (ms: number, f: (u: number, t: number) => void) => {
        stop();
        story = { at: performance.now(), ms, f };
    };

    /* ---------- the edge of the forest ---------- */
    let hotEdges = ""; // the brightest edges of the bark: their own small picture, so that they can follow the fire
    function bark(r: Random, t: Trunk, side: number, o: { n?: number } = {}) {
        // side: 1 when the fire is to the right
        let dk = "";
        let lt = "";
        let rim = "";
        let w1 = "";
        let w2 = "";
        const n = o.n || 6;
        const S = (u: number, h: number, y0: number, y1: number) =>
            t.strip(Math.min(u, u - side * h), Math.max(u, u - side * h), t.vy(y0), t.vy(y1));
        for (let i = 0; i < n; i++) {
            const u = -0.94 + (1.88 * (i + r() * 0.4)) / n;
            dk += t.strip(u, Math.min(0.93, u + 0.08 + r() * 0.16), t.vy(66 - r() * 10), t.vy(-120 - r() * 900));
            for (let j = 0; j < 4; j++) {
                const y = -j * 210 - r() * 200;
                const uu = u + 0.1 + r() * 0.14;
                if (uu > 0.72) continue;
                lt += t.strip(uu, uu + 0.05 + r() * 0.09, t.vy(y + 60), t.vy(y - 60 - r() * 130));
                dk += t.strip(uu + 0.08, uu + 0.13 + r() * 0.06, t.vy(y - 90), t.vy(y - 190 - r() * 160));
            }
        }
        for (let y = 40; y > -1200; y -= 60 + r() * 70) {
            rim += S(side * 1.01, 0.05 + r() * 0.05, y, y - 60 - r() * 90);
        }
        for (let i = 0; i < 6; i++) {
            const u = side * (1 - i * 0.15 - r() * 0.04);
            const y = 58 - i * 2;
            const h = (96 - i * 13) * (0.75 + r() * 0.45);
            w1 += S(u, 0.1, y, y - h);
            if (i < 4) {
                w2 += S(u, i ? 0.035 : 0.05, y - 4, y - h * (0.55 - i * 0.07));
            }
        }
        hotEdges += w2;
        return shape("a1", dk) + shape("a2", lt) + shape("a3", rim) + shape("w1", w1);
    }

    function woods() {
        const r = seededRandom(9);
        hotEdges = brushStroke(856, 49, 888, 59, 0.7, 0.08);
        let far = "";
        let mid = "";
        // slim trunks further back, for wide screens
        for (const [x, w, h, l] of [
            [742, 9, 900, 14, 0],
            [700, 14, 1100, -20, 0],
            [612, 11, 900, 10, 0],
            [566, 20, 1300, 24, 0],
            [474, 12, 1000, -12, 0],
            [428, 22, 1300, 20, 0],
            [330, 16, 1200, 10, 0],
            [250, 20, 1200, 10, 0],
            [1262, 10, 900, 16, 0],
            [1318, 15, 1100, -14, 0],
            [1396, 10, 1000, 18, 0],
            [1450, 22, 1300, 26, 0],
            [1552, 14, 1000, -10, 0],
            [1610, 24, 1300, 18, 0],
            [1716, 18, 1100, 12, 0]
        ]) {
            const t = trunk(r, [
                [x, 40, w * 1.9],
                [x + 1, 16, w * 1.15],
                [x + l * 0.3, -h * 0.3, w],
                [x + l, -h, w * 0.6]
            ]);
            const s = x < 1000 ? 1 : -1;
            far +=
                shape("b0", t.out()) +
                shape("b1", t.strip(-0.7 * s, -0.2 * s, 0, 0.8) + t.strip(0.1, 0.3, 0.05, 0.5)) +
                shape("b2", t.strip(s * 0.82, s * 1.02, 0.01, 0.3) + t.strip(s * 0.8, s * 1.02, 0.3, 0.7));
            for (let i = 0; i < 5; i++) {
                const v = 0.22 + r() * 0.5;
                const p = t.at(0, v);
                const b = bough(r, p[0], p[1], 40 + r() * 60, r() < 0.5 ? 1 : -1, 14 + r() * 26, { moss: 0.7, gap: 9 });
                far += shape("b0", b[0] + b[2]) + shape("b1", b[1]);
            }
        }
        // the old cedar on the left, the bent spruce on the right
        const L = trunk(r, [
            [804, 72, 78],
            [806, 60, 64],
            [808, 44, 54],
            [811, 18, 46],
            [813, -20, 40],
            [813, -90, 36],
            [809, -200, 33],
            [800, -420, 31],
            [806, -800, 26],
            [812, -1500, 16]
        ]);
        const R = trunk(r, [
            [1218, 72, 64],
            [1215, 58, 51],
            [1211, 40, 42],
            [1205, 12, 34],
            [1196, -34, 28],
            [1191, -90, 25],
            [1192, -160, 23],
            [1206, -260, 22],
            [1222, -430, 21],
            [1212, -800, 18],
            [1204, -1450, 9]
        ]);
        mid +=
            shape(
                "a0",
                rootPath(850, 60, 62, 11, 1, 6) +
                    rootPath(838, 74, 46, 12, 1, 14) +
                    rootPath(775, 66, 90, 12, -1, 12) +
                    L.out([
                        [870, 80],
                        [830, 74],
                        [800, 84],
                        [760, 78]
                    ])
            ) +
            bark(r, L, 1, { n: 7 }) +
            shape("w1", brushStroke(850, 49, 906, 65, 1.6, 0.08));
        mid +=
            shape(
                "a0",
                rootPath(1172, 58, 48, 9, -1, 9) +
                    rootPath(1186, 72, 60, 11, -1, 15) +
                    rootPath(1240, 64, 80, 11, 1, 12) +
                    R.out([
                        [1262, 80],
                        [1226, 76],
                        [1190, 82],
                        [1160, 76]
                    ])
            ) +
            bark(r, R, -1, { n: 5 }) +
            shape("w1", brushStroke(1170, 50, 1128, 66, 1.4, -0.08)) +
            shape(
                "a0",
                curve([
                    [1174, -116],
                    [1165, -108],
                    [1161, -96],
                    [1164, -84],
                    [1174, -72],
                    [1188, -80],
                    [1188, -106]
                ])
            ) +
            shape(
                "a1",
                curve([
                    [1174, -102],
                    [1168, -96],
                    [1170, -88],
                    [1177, -88],
                    [1179, -96]
                ])
            );
        let wall = "";
        let crowns = "";
        for (const [a, b, s] of [
            [-40, 640, 1],
            [1330, 2040, -1]
        ]) {
            const q = seededRandom(a + 90);
            const p = [[a, 60, 1]];
            for (let x = a; x < b; x += 26 + q() * 40) {
                const e = s > 0 ? (b - x) / 300 : (x - a) / 300;
                p.push([x, 20 - Math.min(1, e) * 170 - q() * 60 * Math.min(1, e + 0.2)]);
            }
            p.push([b, 60, 1]);
            wall += curve(p);
            for (let i = 0; i < 26; i++) {
                const x = a + q() * (b - a);
                const e = Math.min(1, (s > 0 ? b - x : x - a) / 300);
                crowns += flag(q, x, 40, 90 + e * 190 + q() * 70, -s, 0.3);
            }
        }
        return `<svg style="top:-1500px" width="2000" height="1600" viewBox="0 -1500 2000 1600">${shape("b3", wall)}${shape("b3", crowns)}${far}</svg>${ground()}<svg style="top:-1500px" width="2000" height="1600" viewBox="0 -1500 2000 1600">${mid}</svg><svg class="oc-hot" style="left:780px;top:-60px" width="440" height="140" viewBox="780 -60 440 140">${shape("w2", hotEdges)}</svg>`;
    }

    /* ---------- the story moments ---------- */
    const addGull = (x: number, y: number, s: number, w: number) => {
        const a = sin(w) * s;
        pen.moveTo(x - s * 1.9, y - a * 0.5);
        pen.quadraticCurveTo(x - s, y - a * 1.3 - s * 0.3, x, y);
        pen.quadraticCurveTo(x + s, y - a * 1.3 - s * 0.3, x + s * 1.9, y - a * 0.5);
        pen.quadraticCurveTo(x + s * 0.9, y - a * 0.8 + s * 0.12, x + s * 0.2, y + s * 0.34);
        pen.lineTo(x - s * 0.2, y + s * 0.34);
        pen.quadraticCurveTo(x - s * 0.9, y - a * 0.8 + s * 0.12, x - s * 1.9, y - a * 0.5);
    };

    const flock = (u: number) => {
        const e = 1 - (1 - clamp(u * 1.3)) ** 2;
        wishes.dy = u < 0.16 ? sin(u * 160) * 0.5 : 0;
        wishes.birds = true;
        wishes.top = (c, t) => {
            c.beginPath();
            for (let i = 0; i < 17; i++) {
                const [a, b, d] = DOTS[i];
                const v = u * 1.18 - 0.02 - a * 0.14;
                if (v <= 0 || v > 1) continue;
                const r = v * 9.5 + b;
                const w = 26 + 62 * sin(Math.min(1, v * 1.5) * 1.57);
                const x = state.gx + (b - 0.5) * 50 * (1 - e) - sin(r) * w - v * v * 210 + v * 10;
                const y = state.gy - 70 * state.gs - v * 26 + cos(r) * 15 * v + (d - 0.5) * 26 * v;
                addGull(x, y, 2.2 + d * 1.5 + 1.2 * sin(r + 1), t * (9 + a * 5) + i);
            }
            paint(state.sun > 0.5 || state.arms > 0.5 ? "foam" : "rim");
        };
    };

    /** a whale: breath, back, fluke. At night the small lights of the sea draw it */
    const whale = (u: number) => {
        wishes.sea = (c, t) => {
            const x = 903 + u * 16;
            const y = SEA_LINE + 21;
            const k = state.glow > 0.5;
            const body = k ? "sheet" : "rock";
            const edgeC = k ? "foam" : "glint";
            c.save();
            c.translate(x, y);
            c.scale(1.75, 1.75);
            c.translate(-x, -y);
            c.beginPath();
            c.rect(700, -230, 700, 230 + y);
            c.clip();
            for (const [a, b, h] of [
                [0.04, 0.3, 9],
                [0.36, 0.62, 13]
            ]) {
                if (u > a && u < b) {
                    const v = (u - a) / (b - a);
                    const up = sin(v * 3.14) * h;
                    const xx = x - 10 + v * 16;
                    c.beginPath();
                    c.moveTo(xx - 27, y + 2);
                    c.bezierCurveTo(xx - 20, y - up * 1.15, xx + 6, y - up * 1.2, xx + 15, y - up * 0.55);
                    c.lineTo(xx + 18.5, y - up * 0.8);
                    c.quadraticCurveTo(xx + 20, y - up * 0.3, xx + 30, y + 2);
                    c.closePath();
                    paint(body);
                    c.beginPath();
                    c.moveTo(xx - 26, y);
                    c.bezierCurveTo(xx - 19, y - up * 1.15, xx + 5, y - up * 1.2, xx + 14, y - up * 0.55);
                    c.bezierCurveTo(xx + 4, y - up * 1.02, xx - 17, y - up * 0.95, xx - 26, y);
                    paint(edgeC);
                    const p = clamp(v * 1.9 - 0.15);
                    if (p > 0 && p < 1) {
                        const q = sin(Math.min(1, p * 1.6) * 1.57);
                        const f = 1 - p ** 3;
                        c.beginPath();
                        for (let i = -2; i <= 2; i++) {
                            const l = (24 - i * i * 2.4) * q;
                            const w = 2.6 * f + 0.1;
                            const tx = xx - 20 + i * 4.6 * q;
                            const ty = y - up * 0.6 - l;
                            c.moveTo(xx - 20.5, y - up * 0.6);
                            c.quadraticCurveTo(xx - 20 + i * 1.2, ty + 4, tx - w, ty + p * 9);
                            c.quadraticCurveTo(tx, ty - w * 1.6 + p * 7, tx + w, ty + p * 10);
                            c.quadraticCurveTo(xx - 19 + i * 1.6, ty + 9, xx - 19.5, y - up * 0.6);
                        }
                        paint("foam");
                    }
                }
            }
            if (u > 0.6) {
                // the stem leans, then two bent flukes with a notch between them open and let the water run off
                const v = clamp((u - 0.6) / 0.36);
                const up = sin(v * 3.14) ** 0.65 * 27;
                const open = 0.45 + 0.55 * sin(clamp(v * 1.25) * 3.14) ** 0.5;
                const xx = x + 6;
                const ty = y - up * 0.84;
                const a = (v - 0.5) * -0.34;
                c.save();
                c.translate(xx, y);
                c.rotate(a);
                c.translate(-xx, -y);
                const half = (m: number, k: number) => {
                    const X = (d: number) => xx + m * d * open;
                    c.bezierCurveTo(X(5), ty - 5 * k, X(12), ty - 9.4 * k, X(20.5), ty - 8.6 * k);
                    c.bezierCurveTo(X(23.5), ty - 7.6 * k, X(24.8), ty - 3.4 * k, X(24), ty + 1.6);
                    c.bezierCurveTo(X(21), ty - 1.6, X(17), ty - 1, X(14), ty + 0.8);
                    c.bezierCurveTo(X(9), ty + 2.6, X(4.6), ty + 3.4, X(2.1), ty + 7);
                };
                c.beginPath();
                c.moveTo(xx, ty + 1);
                half(1, 1);
                c.bezierCurveTo(xx + 2.4, ty + up * 0.4, xx + 4.6, y - up * 0.16, xx + 9, y + 3);
                c.lineTo(xx - 8, y + 3);
                c.bezierCurveTo(xx - 4.2, y - up * 0.16, xx - 2.4, ty + up * 0.4, xx - 2.1, ty + 7);
                c.lineTo(xx, ty + 1);
                paint(body);
                c.beginPath();
                c.moveTo(xx, ty + 1);
                half(-1, 0.86);
                c.closePath();
                paint(body);
                c.beginPath();
                for (const m of [1, -1]) {
                    const X = (d: number) => xx + m * d * open;
                    const k = m > 0 ? 1 : 0.86;
                    c.moveTo(X(1), ty);
                    c.bezierCurveTo(X(5.4), ty - 5.6 * k, X(12), ty - 9.9 * k, X(20.6), ty - 9 * k);
                    c.bezierCurveTo(X(23.8), ty - 8 * k, X(25.2), ty - 3.6 * k, X(24), ty + 1.6);
                    c.bezierCurveTo(X(23.6), ty - 3, X(22), ty - 6 * k, X(19.6), ty - 6.9 * k);
                    c.bezierCurveTo(X(12.4), ty - 7.8 * k, X(6), ty - 4 * k, X(1), ty);
                }
                for (let i = 0; i < 9; i++) {
                    const d = ((i / 8) * 2 - 1) * 21;
                    const l = (3 + 5 * Math.abs(sin(i * 2.7))) * clamp(v * 3) * (1 - v) * 1.7;
                    const yy = ty - 1.6 + (1 - Math.abs(d) / 21) * 4.4 - Math.abs(Math.abs(d) - 11) * 0.02;
                    const X = xx + d * open;
                    if (l < 0.4) continue;
                    c.moveTo(X - 0.7, yy);
                    c.quadraticCurveTo(X - 0.5, yy + l * 0.6, X, yy + l);
                    c.quadraticCurveTo(X + 0.6, yy + l * 0.6, X + 0.7, yy);
                    const f = (t * (0.8 + 0.1 * i) + i * 0.37) % 1;
                    const dy = yy + l + f * f * (y - yy - l);
                    if (v < 0.85) {
                        c.moveTo(X + 0.6, dy);
                        c.arc(X, dy, 0.55, 0, 7);
                    }
                }
                paint(edgeC);
                c.restore();
            }
            c.restore();
            paintCollar(x + (u > 0.6 ? 10 : -4), y - 0.5, 34 * sin(clamp(u * 1.02) * 3.14) ** 0.4, t, 1);
        };
    };

    /** he opens one eye, first only a slit, looks at the fire, then at you */
    const look = (u: number) => {
        wishes.one = true;
        wishes.eye = bell(u, 0.08, 0.26, 0.8, 0.9) * (u > 0.45 && u < 0.49 ? 0.1 : u < 0.45 ? 0.55 : 0.85);
        wishes.look = u < 0.5 ? -0.9 : mix(-0.9, 0.25, smoothstep(clamp((u - 0.5) / 0.08)));
        wishes.dy = -1.5 * bell(u, 0.1, 0.4, 0.7, 0.95);
    };

    /** a ship without anybody on it. It is only there while the light stands on it */
    const ship = (u: number) => {
        if (!paths.ship) {
            paths.ship = new Path2D(rockPath(SHIP.hull, 3, 0.05, 1) + SHIP.masts);
            paths.sails = new Path2D(SHIP.sails.map((p, i) => rockPath(p, 70 + i, 0.08, 1)).join(""));
            paths.shade = new Path2D(SHIP.shade);
        }
        wishes.turn =
            u < 0.22
                ? mix(3.6, 6.35, smoothstep(u / 0.22))
                : u < 0.74
                  ? 6.35 + sin(u * 26) * 0.05
                  : mix(6.35, 11.6, smoothstep((u - 0.74) / 0.26));
        wishes.lamp = u > 0.7 && u < 0.8 ? 0 : 1;
        const a = bell(u, 0.2, 0.32, 0.69, 0.705);
        if (a <= 0) {
            wishes.top = undefined;
            return;
        }
        wishes.eye = bell(u, 0.36, 0.46, 0.66, 0.7) * 0.75;
        wishes.look = mix(0.6, -1, clamp((u - 0.3) / 0.4));
        wishes.top = (c, t) => {
            c.save();
            c.translate(mix(1192, 1012, (u - 0.2) / 0.52), SEA_LINE + 27 + sin(t * 0.9) * 1.2);
            c.rotate(sin(t * 0.7) * 0.03);
            c.scale(-0.95, 0.95);
            c.globalAlpha = a;
            c.fillStyle = "#b9c8c2";
            c.fill(paths.sails);
            c.fillStyle = "#8fa5a4";
            c.fill(paths.shade);
            c.fillStyle = "#14282f";
            c.fill(paths.ship);
            c.fillStyle = "#d9f2b4";
            c.beginPath();
            for (const x of [-37, -30, 14]) {
                c.rect(x, -3.4, 3, 2.6 + 0.6 * sin(t * 5 + x));
            }
            c.fill();
            c.restore();
            c.globalAlpha = 1;
            paintFog("fog2", "fog1", mix(1190, 1020, (u - 0.2) / 0.52), SEA_LINE + 38, 92 * a, 9, t, 2);
        };
    };

    /** he breathes out, and his breath comes over to the fire */
    const breath = (u: number) => {
        wishes.dy = -3 * bell(u, 0, 0.22, 0.26, 0.5);
        wishes.eye = state.arms > 0.5 ? 0 : 1 - bell(u, 0.12, 0.24, 0.6, 0.75);
        wishes.top = (c, t) => {
            const mx = state.gx + aside - 44 * state.gs;
            const my = state.gy + 33 * state.gs;
            for (let i = 2; i >= 0; i--) {
                const h = smoothstep(clamp((u - 0.2 - i * 0.05) / 0.5)) * (1 - i * 0.16);
                const q = smoothstep(clamp((u - 0.42 - i * 0.03) / 0.52)) * (1 - i * 0.16);
                if (h - q < 0.02) continue;
                const P = (v: number) => [
                    mx - 2 - v * 172,
                    my + i * 3 + v * (i - 0.6) * 17 + sin(v * 7 - t * 0.9 + i * 1.4) * 6 * v
                ];
                const w = (v: number, k: number) =>
                    (1 + 6 * v) *
                    sin(clamp((v - q) / (h - q)) * 3.14) ** 0.6 *
                    (0.65 + 0.35 * Math.abs(sin(v * 19 + i * 2 + k)));
                c.beginPath();
                for (let j = 0; j <= 40; j++) {
                    const v = mix(q, h, j / 40);
                    const p = P(v);
                    c.lineTo(p[0], p[1] - w(v, 0));
                }
                for (let j = 40; j >= 0; j--) {
                    const v = mix(q, h, j / 40);
                    const p = P(v);
                    c.lineTo(p[0], p[1] + w(v, 2) * 0.45);
                }
                c.closePath();
                paint(i ? "fog2" : state.arms > 0.5 ? "glint" : "fog1");
            }
        };
    };

    /** the fingers feel their way around the trunk, wait, and let go one by one */
    function grab(world: HTMLElement) {
        if (still()) return;
        world.querySelectorAll(".oc-hand > svg").forEach((f: Element, i) =>
            running.animate(
                f,
                [
                    { transform: "scaleX(0)", opacity: 1 },
                    { transform: "scaleX(0)", opacity: 1, offset: 0.06 + i * 0.05 },
                    { transform: "scaleX(1.06)", opacity: 1, offset: 0.14 + i * 0.055 },
                    { transform: "scaleX(1)", opacity: 1, offset: 0.18 + i * 0.055 },
                    {
                        transform: i & 1 ? "translateY(-2.4px) rotate(3deg)" : "none",
                        opacity: 1,
                        offset: 0.48 + i * 0.02
                    },
                    { transform: "none", opacity: 1, offset: 0.54 + i * 0.02 },
                    { transform: "none", opacity: 1, offset: 0.84 - i * 0.035 },
                    { transform: "scaleX(0)", opacity: 1, offset: 0.92 - i * 0.035 },
                    { transform: "scaleX(0)", opacity: 1 }
                ],
                { duration: 10000, easing: "ease-in-out" }
            )
        );
        start(10000, u => {
            wishes.look = mix(-0.6, -1.5, bell(u, 0.3, 0.4, 0.85, 0.95));
        });
    }

    return {
        name: "The listening shore",
        times: [
            { key: "gold", name: "High water, low sun" },
            { key: "fog", name: "The fog comes in" },
            { key: "glow", name: "Sea fire" },
            { key: "ebb", name: "The sea is gone" },
            { key: "dawn", name: "He came closer" }
        ],
        back: () =>
            `${sky()}<div class="layer oc-view" data-f=".9"><div class="oc-z"><canvas></canvas></div></div><div class="layer oc-woods" data-f="1"><div class="oc-z">${woods()}${boughs(HIGH, 21)}${fingersArt()}</div></div><div class="layer oc-roof" data-f=".3"><div class="oc-z oc-hang">${boughs(ROOF, 33)}</div></div>`,
        floor,
        enter() {
            running.stop();
            viewLeft = -1;
            canvas = find<HTMLCanvasElement>(world, ".oc-view canvas");
            pen = context(canvas);
            viewWidth = 0;
            if (!paths.head) {
                carve();
            }
            running.every(() => {
                if (!document.hidden && performance.now() - drawnAt > 90 && (changingFrom || story || fitCanvas())) {
                    step(lastClock);
                }
            }, 100); /* the page rests its frames while somebody writes: changes still finish */
        },
        time(i, jump) {
            timeGoal = i;
            if (jump || still()) {
                stop();
                changingFrom = { s: { ...STATES[i] }, c: PALETTES[i] };
                changeBegan = -1e9;
                step(lastClock);
            } else {
                changingFrom = { s: { ...state }, c: colours.map(a => [...a]) };
                changeBegan = performance.now();
            }
        },
        frame(_dt, t) {
            if (performance.now() - drawnAt < 13 || (drawingMs > 1.4 && (skipped = !skipped))) return;
            step(t);
        },
        leave() {
            running.stop();
            stop();
            world.style.removeProperty("--oc-z");
            world.style.removeProperty("--oc-y");
            releaseCanvases(world);
        },
        moments: {
            flock: { ms: 9000, times: ["gold", "dawn"], run: () => start(9000, flock) },
            whale: { ms: 10000, times: ["glow", "gold", "dawn"], run: () => start(10000, whale) },
            breath: { ms: 8000, times: ["dawn", "ebb"], run: () => start(8000, breath) },
            ship: { ms: 12000, times: ["fog"], run: () => start(12000, ship) },
            oneeye: { ms: 7500, times: ["glow", "fog"], run: () => start(7500, look) },
            hand: { ms: 10000, times: ["ebb"], run: grab }
        }
    };
};
