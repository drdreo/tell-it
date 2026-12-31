/* ---------- The Sleeper: a stone giant fell asleep beside a waterfall, the rainforest grew over him ---------- */

import { Point, Random, mix, round1, seededRandom, smoothstep, softLine } from "./drawing";
import { CreateForest } from "./forest.types";
import { asksName, context, find, releaseCanvases } from "./page";
import { createRunning } from "./running";
export { styles } from "./jungle.styles";

/** The place of (u along, v across) on a bent leaf */
type Spine = (u: number, v: number) => Point;
type LeafKind = keyof typeof HALF_LEAF;
type Air = (typeof AIR)[number];
type Eye = (typeof EYES)[number];

/** u: share of its time, 0 to 1. X and Y: from the units of the layers to the screen, z: their scale */
type Painter = (
    g: CanvasRenderingContext2D,
    u: number,
    t: number,
    X: (x: number) => number,
    Y: (x: number) => number,
    z: number
) => void;

/** Something small that happens now. a: its age in seconds */
interface Act {
    draw: Painter;
    end?: () => void;
    ms: number;
    a: number;
}

/** A tongue of water in the fall. c: number of its colour */
interface Strand {
    c: number;
    x: number;
    p: number;
    v: number;
    l: number;
    w: number;
}

interface Drop {
    x: number;
    p: number;
    z: number;
    v: number;
}

/** A firefly. y2: its height when the stories are read, k: how much it blinks together with the others */
interface Firefly {
    x: number;
    y: number;
    y2: number;
    p: number;
    a: number;
    b: number;
    s: number;
    k: number;
    r: number;
    o: number;
}

/** What is there while the forest is shown */
interface View {
    world: HTMLElement;
    ground: HTMLElement;
    leaves: HTMLElement[];
    fall: CanvasRenderingContext2D;
    air: CanvasRenderingContext2D;
    snake: CanvasRenderingContext2D;
    cat: CanvasRenderingContext2D;
    /** The fall in the old colours, while they fade */
    copy: CanvasRenderingContext2D | null;
    fallK: number;
    airK: number;
    w: number;
    h: number;
    z: number;
    zoom: number;
    home: boolean;
    /** Something was painted on the canvas for the air */
    dirty: boolean;
    /** Key of the time whose colours are shown */
    key: string;
    late: number[];
    /** How many copies with old colours are still there */
    old: number;
    d1: number;
    d2: number;
    /** Seconds until he looks somewhere else, until a drop hits a leaf, until the flying foxes come */
    gaze: number;
    hit: number;
    foxes: number;
    /** His eyes follow the snake */
    held: boolean;
    swim: number;
}

const { sin, cos, PI, max, min, abs, floor, round, hypot } = Math;

const tone = (c: string) => (/^(mist|rim|[a-gm-pr-tw]\db?)$/.test(c) ? `style="fill:var(--${c})"` : `class="ju-${c}"`);

const path = (c: string, d: string, more = "") => `<path ${tone(c)} d="${d}" ${more}/>`;

const group = (c: string, h: string, more = "") => `<g class="ju-${c}" ${more}>${h}</g>`;

const svgBox = (h: string, c = "", more = "") =>
    `<svg width="2000" height="900" class="${c}" ${more} aria-hidden="true">${h}</svg>`;

/** a picture of its own that turns around x, y: the graphics chip moves it, nothing has to be drawn again */
const turning = (c: string, h: string, x = 0, y = 0, st = "") =>
    `<svg class="ju-${c}" width="1" height="1" style="transform-origin:${round1(x)}px ${round1(y)}px;${st}">${h}</svg>`;

/** a soft line through points; a point with a third value is a corner */

const polygon = (p: Point[]) =>
    p.map((q: Point, i) => (i ? "L" : "M") + round1(q[0]) + " " + round1(q[1])).join("") + "Z";

/** trunks, roots, lianas: points are x, y, half width. a and b cut a strip out of the width, -1 to 1 */
function limb(p: Point[], a = -1, b = 1, rough = 0, r = seededRandom(7)) {
    const n = p.length;
    const L = [];
    const Q = [];
    const at = (i: number) => p[max(0, min(n - 1, i))];
    const st = n > 5 ? 2 : 3;
    for (let i = 0; i < n - 1; i++) {
        for (let j = 0; j < st + (i === n - 2 ? 1 : 0); j++) {
            const t = j / st;
            const A = at(i - 1);
            const B = at(i);
            const D = at(i + 1);
            const E = at(i + 2);
            const h = (k: number) =>
                0.5 *
                (2 * B[k] +
                    (D[k] - A[k]) * t +
                    (2 * A[k] - 5 * B[k] + 4 * D[k] - E[k]) * t * t +
                    (3 * B[k] - A[k] - 3 * D[k] + E[k]) * t * t * t);
            const g = (k: number) =>
                0.5 *
                (D[k] -
                    A[k] +
                    2 * (2 * A[k] - 5 * B[k] + 4 * D[k] - E[k]) * t +
                    3 * (3 * B[k] - A[k] - 3 * D[k] + E[k]) * t * t);
            const x = h(0);
            const y = h(1);
            const w = max(0.3, h(2));
            const dx = g(0);
            const dy = g(1);
            const l = hypot(dx, dy) || 1;
            const na = a * w * (1 + (r() - 0.5) * rough);
            const nb = b * w * (1 + (r() - 0.5) * rough);
            L.push([x - (dy / l) * na, y + (dx / l) * na]);
            Q.unshift([x - (dy / l) * nb, y + (dx / l) * nb]);
        }
    }
    L[0][2] = Q[Q.length - 1][2] = L[L.length - 1][2] = Q[0][2] = 1;
    return softLine([...L, ...Q], true, 0.16);
}

/* ---------- leaves: every kind is cut around a bent middle line ---------- */
/** L length, a direction, b how much it bends, w half width, k1 and k2 turn the two halves away from us */
const spine =
    (x: number, y: number, L: number, a: number, b: number, w: number, k1 = 1, k2 = 1) =>
    (u: number, v: number) => {
        const B = b || 0.001;
        const t = a + B * u;
        const s = v < 0 ? k1 : k2;
        return [
            x + (L / B) * (sin(t) - sin(a)) - sin(t) * v * w * s,
            y - (L / B) * (cos(t) - cos(a)) + cos(t) * v * w * s
        ];
    };

const sharp = (q: Point) => [q[0], q[1], 1];

const line = (s: Spine, a: Point, b: Point) => {
    const p = s(a[0], a[1]);
    const q = s((a[0] + b[0]) / 2 - 0.015, (a[1] + b[1]) / 2);
    const z = s(b[0], b[1]);
    return `M${round1(p[0])} ${round1(p[1])}Q${round1(q[0])} ${round1(q[1])} ${round1(z[0])} ${round1(z[1])}`;
};

const HALF_LEAF = {
    monstera(s: Spine, k: number, r: Random) {
        const n = 5;
        const p = [sharp(s(0, 0)), s(-0.1, k * 0.26), s(-0.13, k * 0.6), s(-0.02, k * 0.92)];
        const prof = (u: number) => Math.pow(sin(PI * min(1, 0.34 + u * 0.66)), 0.8);
        const cut = [0.26, 0.3, 0.34, 0.42];
        for (let i = 0; i < n; i++) {
            const a = (i / n) * 0.9;
            const b = ((i + 0.72) / n) * 0.9;
            p.push(
                s(a + 0.06, k * prof(a) * (0.9 + r() * 0.08)),
                s((a + b) / 2 + 0.11, k * prof((a + b) / 2) * (1 + r() * 0.04)),
                s(b + 0.1, k * prof(b) * 0.84)
            );
            if (i < n - 1) {
                p.push(
                    sharp(s(b + 0.005, k * prof(b) * (cut[i] + r() * 0.1))),
                    sharp(s(b + 0.035, k * prof(b) * cut[i]))
                );
            }
        }
        p.push(sharp(s(1.04, 0)));
        return p;
    },
    banana(s: Spine, k: number, r: Random) {
        const p = [sharp(s(0, 0))];
        const prof = (u: number) => min(1, 0.25 + u * 4) * Math.pow(max(0, 1 - Math.pow(u, 3.2)), 0.7);
        let u = 0.03;
        while (u < 0.95) {
            p.push(s(u, k * prof(u) * (0.95 + r() * 0.08)));
            const g = 0.06 + r() * 0.13;
            if (r() < 0.62) {
                const d = 0.25 + r() * 0.5;
                p.push(
                    sharp(s(u + g * 0.5, k * prof(u + g * 0.5))),
                    sharp(s(u + g * 0.5 - 0.025, k * prof(u) * d)),
                    sharp(s(u + g * 0.5 + 0.014, k * prof(u + g * 0.5) * (0.93 + r() * 0.05)))
                );
            }
            u += g;
        }
        p.push(sharp(s(1, 0)));
        return p;
    },
    taro(s: Spine, k: number, r: Random) {
        return [
            sharp(s(0.02, 0)),
            s(-0.13, k * 0.16),
            s(-0.3, k * 0.44),
            s(-0.26, k * 0.72),
            s(-0.08, k * 0.96),
            s(0.14, k * (0.98 + r() * 0.06)),
            s(0.36, k * 0.86),
            s(0.58, k * (0.66 + r() * 0.06)),
            s(0.8, k * 0.32),
            sharp(s(1.03, 0))
        ];
    },
    leaf(s: Spine, k: number, r: Random) {
        return [
            sharp(s(0, 0)),
            s(0.14, k * 0.6),
            s(0.36, k * (0.96 + r() * 0.08)),
            s(0.62, k * 0.84),
            s(0.84, k * 0.4),
            sharp(s(1.03, 0))
        ];
    }
};

/** t: tones of the two halves, the ribs, and the rim that catches light */
function leaf(kind: LeafKind, s: Spine, r: Random, [a, b, v, rim]: string[]) {
    const A = HALF_LEAF[kind](s, -1, r);
    const B = HALF_LEAF[kind](s, 1, r);
    let veins = "";
    const m = { monstera: 5, banana: 0, taro: 5, leaf: 3 }[kind];
    for (let i = 0; i < m; i++) {
        const u = 0.06 + (i / m) * 0.72;
        for (const k of [-1, 1]) {
            veins += line(
                s,
                [u, 0],
                [
                    u + (kind === "taro" ? 0.12 - i * 0.01 : 0.15),
                    k * (kind === "taro" ? 0.78 - i * 0.11 : 0.66 - i * 0.06)
                ]
            );
        }
    }
    return (
        path(a, softLine(A)) +
        path(b, softLine(B)) +
        (rim
            ? path(
                  rim,
                  softLine([
                      ...B.slice(1, -1),
                      ...B.slice(1, -1)
                          .reverse()
                          .map((q: Point, i, z: Point[]) => {
                              const c = s(0.5, 0);
                              const l = hypot(q[0] - c[0], q[1] - c[1]) || 1;
                              const w = 3.4 * sin((PI * (i + 0.5)) / z.length);
                              return [q[0] + ((c[0] - q[0]) / l) * w, q[1] + ((c[1] - q[1]) / l) * w];
                          })
                  ])
              )
            : "") +
        path(v + " ju-ln", veins + line(s, [-0.02, 0], [0.97, 0]), `stroke-width="1.6"`)
    );
}

/** a long leaf of many small ones: palm, fern */
function frond(s: Spine, n: number, len: number, r: Random, lean = 0.9, from = 0.08) {
    let d = limb([0, 0.25, 0.5, 0.75, 1].map(u => [...s(u, 0), 1.7 * (1 - u) + 0.4]));
    for (let i = 0; i < n; i++) {
        const u = from + ((1 - from) * i) / n;
        const l = len * sin(PI * min(1, 0.22 + u * 0.75)) * (0.85 + r() * 0.3);
        const p = s(u, 0);
        const q = s(u + 0.02, 0);
        const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
        for (const k of [-1, 1]) {
            const t = a + k * (lean - u * 0.35 + (r() - 0.5) * 0.14);
            const w = l * 0.11 + 0.5;
            const e = [p[0] + cos(t) * l, p[1] + sin(t) * l + l * 0.1];
            const m = [p[0] + cos(t) * l * 0.45, p[1] + sin(t) * l * 0.45 - l * 0.02];
            d += `M${round1(p[0])} ${round1(p[1])}Q${round1(m[0] - sin(t) * w)} ${round1(m[1] + cos(t) * w)} ${round1(e[0])} ${round1(e[1])}Q${round1(m[0] + sin(t) * w)} ${round1(m[1] - cos(t) * w)} ${round1(p[0])} ${round1(p[1])}`;
        }
    }
    return d;
}

/** a crown: a cloud with a flat belly, leaf tips stand out of its edge */
function crown(r: Random, x: number, y: number, w: number, h: number, tip = 9, n = 9) {
    const p = [];
    for (let i = 0; i <= n; i++) {
        const u = i / n;
        const a = PI + PI * u;
        p.push([x + cos(a) * w * (0.94 + r() * 0.12), y + sin(a) * h * (0.72 + r() * 0.5)]);
    }
    for (let i = 1; i < n - 2; i++) {
        const u = i / (n - 2);
        p.push([x + w * (1 - 2 * u) * 0.93, y + h * (0.1 + r() * 0.3) * sin(PI * u) + h * 0.06]);
    }
    let d = softLine(p, true, 0.2);
    if (tip) {
        p.forEach(q => {
            if (r() < 0.25) return;
            const a = Math.atan2(q[1] - y, ((q[0] - x) * h) / w) + (r() - 0.5) * 1.1;
            const l = tip * (0.7 + r() * 0.9);
            const s = spine(
                q[0] - cos(a) * tip * 0.5,
                q[1] - sin(a) * tip * 0.4,
                l * 1.4,
                a,
                r() - 0.5 + (cos(a) > 0 ? 0.5 : -0.5),
                l * 0.3
            );
            d += softLine(HALF_LEAF.leaf(s, -1, r).concat(HALF_LEAF.leaf(s, 1, r).reverse().slice(1, -1)), true, 0.15);
        });
    }
    return d;
}

const plain = (s: Spine, r: Random) =>
    softLine(HALF_LEAF.leaf(s, -1, r).concat(HALF_LEAF.leaf(s, 1, r).reverse().slice(1, -1)), true, 0.15);

/** leaves that hang down like hair from a line of points */
function fringe(r: Random, pts: Point[], l: number, n: number, w = 0.3) {
    let d = "";
    pts.forEach(([x, y, dir = PI / 2]: Point) => {
        for (let i = 0; i < n; i++) {
            const a = dir + (r() - 0.5) * 1.7;
            const L = l * (0.55 + r() * 0.8);
            d += plain(spine(x + (r() - 0.5) * l * 1.3, y + (r() - 0.5) * l * 0.6, L, a, (PI / 2 - a) * 0.5, L * w), r);
        }
    });
    return d;
}

const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/* ---------- the sky and the far forest ---------- */
function skyArt() {
    const r = seededRandom(41);
    const band = (y: number, amp: number) => {
        const p = [[-60, y, 1]];
        for (let x = 0; x < 2080; x += 50 + r() * 130) {
            p.push([x, y + (r() - 0.5) * 2 * amp]);
        }
        return softLine([...p, [2080, y, 1], [2080, 700, 1], [-60, 700, 1]]);
    };
    const stars = (n: number) => {
        let d = "";
        for (let i = 0; i < n; i++) {
            const x = r() * 2000;
            const y = -1450 + r() * 1400;
            const s = 0.7 + r() * r() * 1.9;
            d += `M${round1(x - s)} ${round1(y)}L${round1(x)} ${round1(y - s * 1.3)}L${round1(x + s)} ${round1(y + 0.2)}L${round1(x)} ${round1(y + s * 1.2)}Z`;
        }
        return d;
    };
    const way = softLine([
        [640, -1500],
        [700, -1200],
        [830, -960],
        [900, -700],
        [1040, -480],
        [1150, -260],
        [1210, -60],
        [1330, -80],
        [1270, -300],
        [1190, -560],
        [1080, -760],
        [1010, -980],
        [930, -1230],
        [860, -1500]
    ]);
    const way2 = softLine([
        [740, -1500],
        [790, -1220],
        [900, -960],
        [960, -720],
        [1075, -520],
        [1180, -300],
        [1240, -90],
        [1262, -210],
        [1190, -440],
        [1070, -690],
        [980, -940],
        [880, -1210],
        [810, -1500]
    ]);
    return (
        `<path class="ju-s0" d="M-60 -1500H2080V700H-60Z"/>` +
        path("s1", band(-640, 26)) +
        path("s2", band(-330, 20)) +
        path("s3", band(-175, 14)) +
        path("s4", band(-92, 9)) +
        group("ways", path("way", way) + path("way2", way2)) +
        group("stars", path("star", stars(90)) + path("star", stars(60)))
    );
}

const disc = (x: number, y: number, R: number, s = 3) => {
    const r = seededRandom(s);
    const p = [];
    for (let i = 0; i < 11; i++) {
        const a = (i / 11) * 2 * PI;
        p.push([x + cos(a) * R * (0.985 + r() * 0.03), y + sin(a) * R * (0.985 + r() * 0.03)]);
    }
    return softLine(p, true, 0.183);
};

const moon = () =>
    `<div class="ju-moon">${turning("halo", path("halo2", disc(0, 0, 92, 5)) + path("halo1", disc(0, 0, 58, 8)))}${turning(
        "lune",
        path("lune1", disc(0, 0, 32, 3)) +
            path(
                "mooncut",
                softLine([
                    [-15, -17],
                    [-4, -20],
                    [1, -13],
                    [-6, -7],
                    [-17, -8]
                ]) +
                    softLine([
                        [5, 3],
                        [16, 0],
                        [20, 8],
                        [13, 15],
                        [4, 12]
                    ]) +
                    softLine([
                        [-14, 9],
                        [-7, 7],
                        [-5, 13],
                        [-11, 16]
                    ]) +
                    softLine([
                        [11, -14],
                        [16, -13],
                        [15, -8],
                        [11, -9]
                    ])
            )
    )}</div>`;

/** an emergent tree: a tall pale trunk with flat clouds of leaves */
function giant(r: Random, x: number, y: number, H: number, w: number, t: string[]) {
    const lean = (r() - 0.5) * H * 0.16;
    const top = [x + lean, y - H];
    let d = limb([
        [x, y + 40, 7],
        [x + lean * 0.3, y - H * 0.4, 3.6],
        [top[0], top[1], 2.6]
    ]);
    let hi = "";
    const m = 3 + floor(r() * 2);
    for (let i = 0; i < m; i++) {
        const k = i / (m - 1) - 0.5;
        const cx = top[0] + k * w * 1.3 + (r() - 0.5) * 8;
        const cy = top[1] + abs(k) * H * 0.3 - r() * 10 + (i % 2) * 8;
        const W = w * (0.42 + r() * 0.22);
        const h = W * (0.3 + r() * 0.12);
        d +=
            limb([
                [x + lean * 0.8, y - H * 0.72, 2.4],
                [(cx + top[0]) / 2, cy + h * 1.6, 1.8],
                [cx, cy, 1.4]
            ]) + crown(r, cx, cy, W, h, 5, 8);
        hi += crown(r, cx - W * 0.1, cy - h * 0.24, W * 0.74, h * 0.6, 0, 7);
    }
    return path(t[0], d) + path(t[1], hi);
}

function palm(r: Random, x: number, y: number, H: number, l: number, t: string[]) {
    const lean = (r() - 0.4) * H * 0.4;
    const tx = x + lean;
    const ty = y - H;
    let a = limb([
        [x, y + 30, 3.6],
        [x + lean * 0.25, y - H * 0.5, 2.3],
        [tx, ty, 2]
    ]);
    let b = "";
    for (let i = 0; i < 9; i++) {
        const q = -PI + (PI * i) / 8 + (r() - 0.5) * 0.25;
        const s = spine(tx, ty, l * (0.85 + r() * 0.3), q, (cos(q) >= 0 ? 1 : -1) * (1.1 + r() * 0.5), 1);
        const d = frond(s, 11, l * 0.36, r, 1);
        if (i % 3) {
            a += d;
        } else {
            b += d;
        }
    }
    return path(t[1], b) + path(t[0], a);
}

function farForest() {
    const r = seededRandom(97);
    const ridge = (y: number, amp: number, st: number) => {
        const p = [[-40, 260, 1]];
        let d = "";
        for (let x = -40; x < 2080; x += st * (0.7 + r() * 0.7)) {
            const Y = y + sin(x * 0.006 + y) * amp + (r() - 0.5) * amp;
            d += crown(r, x, Y + 14, st * (0.7 + r() * 0.4), st * (0.42 + r() * 0.3), 0, 6);
            p.push([x, Y + 14]);
        }
        return d + softLine([...p, [2080, 260, 1]]);
    };
    return (
        path("f1", ridge(-52, 16, 46)) +
        giant(r, 640, -40, 96, 46, ["f1", "f1b"]) +
        giant(r, 1330, -40, 120, 50, ["f1", "f1b"]) +
        group(
            "mist ju-ma",
            path(
                "mist",
                softLine([
                    [560, -36],
                    [700, -52],
                    [820, -44],
                    [960, -56],
                    [1060, -46],
                    [1230, -54],
                    [1400, -38],
                    [1240, -30],
                    [1090, -26],
                    [980, -34],
                    [840, -22],
                    [690, -28]
                ])
            )
        ) +
        path("f2", ridge(-14, 10, 38)) +
        giant(r, 560, -6, 120, 52, ["f2", "f2b"]) +
        path(
            "f2",
            crown(r, 1006, -34, 66, 50, 9, 11) +
                crown(r, 966, -14, 44, 34, 8, 8) +
                crown(r, 1046, -10, 46, 36, 8, 8) +
                softLine([
                    [930, -20, 1],
                    [1090, -14, 1],
                    [1090, 200, 1],
                    [930, 200, 1]
                ])
        ) +
        path(
            "f2b",
            crown(r, 994, -54, 40, 20, 6, 8) + crown(r, 1042, -26, 24, 12, 5, 7) + crown(r, 958, -26, 24, 11, 5, 7)
        ) +
        palm(r, 978, 14, 44, 24, ["f1", "f1b"]) +
        giant(r, 420, 0, 90, 44, ["f2", "f2b"]) +
        giant(r, 1600, -6, 130, 54, ["f2", "f2b"])
    );
}

/* ---------- the cliff and the fall ---------- */
const FALL = { x: 1121, w: 29, top: -300, bottom: 30 };

function cliff() {
    const r = seededRandom(1234);
    const edge = [
        [1068, -300],
        [1074, -236],
        [1056, -196],
        [1062, -150],
        [1046, -112],
        [1054, -66],
        [1040, -34],
        [1044, 0],
        [1026, 24],
        [1022, 120]
    ];
    const top = [
        [2080, -262],
        [1900, -300],
        [1760, -276],
        [1600, -338],
        [1480, -300],
        [1380, -322],
        [1290, -286],
        [1230, -300],
        [1180, -262],
        [1160, -240]
    ];
    let d2 = "";
    let d3 = "";
    let d1 = "";
    const rock = (x: number, y: number, w: number, h: number) => {
        const j = (k: number) => (r() - 0.5) * k;
        return polygon([
            [x + j(5), y + j(8)],
            [x + w * 0.6 + j(6), y - 5 + j(6)],
            [x + w + j(4), y + 5 + j(8)],
            [x + w - 2 + j(5), y + h * 0.7 + j(8)],
            [x + w * 0.5 + j(8), y + h + j(8)],
            [x + 2 + j(5), y + h * 0.8 + j(6)]
        ]);
    };
    for (let x = 1044; x < 2040; x += 30 + r() * 34) {
        let y = -290 + r() * 60;
        const w = 24 + r() * 26;
        while (y < 20) {
            const h = 60 + r() * 90;
            const q = r();
            if (abs(x + w / 2 - FALL.x) > 52) {
                if (q < 0.5) {
                    d1 += rock(x, y, w * 0.8, h);
                } else if (q < 0.86) {
                    d2 += rock(x, y, w, h);
                    if (r() < 0.7) {
                        d3 += rock(x + 1, y + 2, w * 0.3, h * 0.6);
                    }
                }
            }
            y += h * (0.9 + r() * 0.5);
        }
    }
    const ledge = (x: number, y: number, w: number) =>
        path(
            "m1",
            fringe(
                r,
                steps(x, x + w, round(w / 9)).map(q => [q, y + (r() - 0.5) * 6]),
                17,
                3
            )
        ) +
        path(
            "m2",
            fringe(
                r,
                steps(x + 4, x + w - 4, round(w / 12)).map(q => [q, y - 5 + (r() - 0.5) * 5]),
                12,
                2
            )
        );
    const fern = (x: number, y: number, l: number, t: string) =>
        path(
            t,
            [-2.7, -2.1, -1.55, -1, -0.45]
                .map(a =>
                    frond(
                        spine(x, y, l * (0.8 + r() * 0.4), a + (r() - 0.5) * 0.2, cos(a) > 0 ? 1.3 : -1.3, 1),
                        12,
                        l * 0.3,
                        r
                    )
                )
                .join("")
        );
    return (
        path("r2", softLine([...edge.map(q => [...q, 1]), [2080, 120, 1], ...top.map(q => [...q, 1])])) +
        path("r1", d1) +
        path("r3", d2) +
        path("r4", d3) +
        path(
            "r1",
            softLine([
                [1088, -240, 1],
                [1086, -150],
                [1080, -60],
                [1072, 40, 1],
                [1172, 40, 1],
                [1164, -70],
                [1158, -160],
                [1156, -240, 1]
            ])
        ) +
        ledge(1046, -104, 26) +
        ledge(1160, -58, 44) +
        ledge(1176, -170, 60) +
        ledge(1252, -96, 70) +
        ledge(1370, -190, 90) +
        ledge(1500, -80, 80) +
        ledge(1640, -210, 120) +
        fern(1058, -186, 22, "m2") +
        fern(1172, -112, 26, "m2") +
        fern(1216, -20, 30, "m1") +
        fern(1340, -30, 34, "m2") +
        fern(1450, -120, 34, "m1") +
        fern(1048, -30, 17, "m2")
    );
}

/** the bow that the moon makes in the spray: five flat bands that stand with one foot in the pool */
const moonbowArt = () => {
    const cx = 888;
    const cy = 118;
    const r = seededRandom(3);
    const arc = (R: number, k: number) =>
        steps(PI * 1.02, PI * 2.02, 22).map(a => [
            cx + cos(a) * (R + (r() - 0.5) * k),
            cy + sin(a) * (R + (r() - 0.5) * k)
        ]);
    return [0, 1, 2, 3, 4]
        .map(i => {
            const R = 268 - i * 8.5;
            return turning(
                "band",
                path("bow" + i, softLine([...arc(R, 1.6), ...arc(R - 9, 1.2).reverse()], true, 0.15)),
                0,
                0,
                `--d:${i * 0.7}s`
            );
        })
        .join("");
};

const cliffFront = () => {
    const r = seededRandom(55);
    const stone = (x: number, y: number, w: number, h: number, t = ["r2", "r3", "r1"]) =>
        path(
            t[0],
            softLine([
                [x - w, y + h * 0.5, 1],
                [x - w * 0.86, y - h * 0.2],
                [x - w * 0.4, y - h * 0.8],
                [x + w * 0.2, y - h],
                [x + w * 0.75, y - h * 0.45],
                [x + w, y + h * 0.5, 1]
            ])
        ) +
        path(
            t[1],
            softLine([
                [x - w * 0.74, y - h * 0.2],
                [x - w * 0.36, y - h * 0.7],
                [x + w * 0.18, y - h * 0.9],
                [x + w * 0.3, y - h * 0.62],
                [x - w * 0.2, y - h * 0.42],
                [x - w * 0.5, y]
            ])
        ) +
        path(
            t[2],
            softLine([
                [x + w * 0.4, y - h * 0.5],
                [x + w * 0.74, y - h * 0.4],
                [x + w, y + h * 0.5, 1],
                [x + w * 0.3, y + h * 0.5, 1]
            ])
        );
    const lip = (x: number, y: number, w: number, h: number) =>
        path("m0", crown(r, x, y, w, h, 14, 10)) +
        path("m1", crown(r, x - w * 0.1, y - h * 0.2, w * 0.72, h * 0.6, 10, 9)) +
        path("m2", crown(r, x - w * 0.2, y - h * 0.45, w * 0.4, h * 0.3, 7, 7));
    return (
        path(
            "r1",
            softLine([
                [1070, -330, 1],
                [1076, -240, 1],
                [1096, -262, 1],
                [1108, -248, 1],
                [1126, -266, 1],
                [1142, -250, 1],
                [1164, -238, 1],
                [1172, -330, 1]
            ])
        ) +
        lip(1086, -292, 50, 30) +
        lip(1156, -296, 56, 34) +
        lip(1120, -318, 62, 36) +
        path(
            "m0",
            fringe(
                r,
                steps(1078, 1164, 11).map(x => [x, -268 + 6 * sin(x)]),
                34,
                3,
                0.34
            )
        ) +
        path(
            "m1",
            fringe(
                r,
                steps(1084, 1160, 8).map(x => [x, -280]),
                28,
                2,
                0.34
            )
        ) +
        stone(1078, 30, 17, 20) +
        stone(1062, 36, 14, 12) +
        stone(1168, 30, 20, 26) +
        stone(1192, 36, 18, 17) +
        stone(1150, 38, 11, 9) +
        stone(1250, 34, 36, 30) +
        stone(1330, 38, 26, 16) +
        stone(1500, 36, 60, 34) +
        leaning()
    );
};

const TOP = [
    [1040, -101],
    [1080, -112],
    [1130, -119],
    [1190, -117],
    [1250, -121],
    [1330, -128]
];

const branchTopAt = (x: number) => {
    let i = 0;
    while (i < 4 && x > TOP[i + 1][0]) {
        i++;
    }
    const [a, b] = [TOP[i], TOP[i + 1]];
    return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
};

const leaning = () => {
    const r = seededRandom(71);
    const a = [
        [1074, 66, 13],
        [1066, 10, 9],
        [1060, -50, 8],
        [1050, -112, 9],
        [1046, -186, 7.5],
        [1064, -256, 6.5],
        [1096, -304, 5]
    ];
    const b = TOP.map(([x, y], i) => [x, y + [10, 8.5, 7.5, 6.5, 5.5, 3.5][i], [10, 8.5, 7.5, 6.5, 5.5, 3.5][i]]);
    const v = [
        [1088, -306, 2.4],
        [1048, -236, 2.2],
        [1052, -150, 2.4],
        [1046, -90, 2.2],
        [1070, -40, 2.2],
        [1062, 20, 2.6],
        [1078, 60, 3]
    ];
    return (
        path(
            "b1",
            limb(a, -1, 1, 0.2, r) +
                limb([
                    [1048, -172, 6],
                    [1030, -200, 4],
                    [1000, -218, 1.8]
                ]) +
                limb([
                    [1062, 0, 7],
                    [1050, 30, 5],
                    [1030, 52, 3]
                ]) +
                limb([
                    [1068, 10, 7],
                    [1086, 36, 5],
                    [1104, 52, 3]
                ])
        ) +
        path("b1", limb(b, -1, 1, 0.25, r)) +
        path("b2", limb(a, 0.1, 0.8, 0.4, r) + limb(b, -0.85, -0.2, 0.5, r)) +
        path("b2", limb(v, -1, 1, 0.2, r)) +
        path(
            "b1",
            limb([
                [1150, -112, 1.3],
                [1154, -80, 1.1],
                [1149, -40, 0.9]
            ]) +
                limb([
                    [1188, -110, 1.3],
                    [1184, -70, 1.1],
                    [1190, -52, 0.8]
                ])
        ) +
        group("lit", path("h1", limb(a.slice(0, 4), 0.55, 0.95, 0.5, r)))
    );
};

/** leaves in front of trunk and branch: something can go in there and not come out again */
const thicket = () => {
    const r = seededRandom(43);
    const T = ["m1", "m2", "m3"];
    const D = ["m0", "m1", "m2"];
    const h = (x: number, y: number, L: number, a: number, w: number, t: string[], k = 0.6) =>
        leaf("leaf", spine(x, y, L, a, (PI / 2 - a) * 0.5, w, 1, k), r, t);
    return (
        h(1006, -214, 58, 1.8, 10, D) +
        h(1022, -206, 92, 1.45, 13, D) +
        h(1036, -196, 60, 1.75, 11, T) +
        h(1012, -196, 34, 2.2, 8, T) +
        path(
            "m0",
            crown(r, 1056, -132, 36, 26, 14, 10) +
                crown(r, 1064, -106, 28, 18, 12, 8) +
                fringe(
                    r,
                    [
                        [1034, -122],
                        [1048, -104],
                        [1066, -96],
                        [1080, -112]
                    ],
                    32,
                    3
                )
        ) +
        h(1040, -150, 52, 2.5, 13, D) +
        h(1070, -146, 50, 0.5, 13, D) +
        h(1050, -156, 46, 1.2, 13, T) +
        h(1062, -128, 48, 1.75, 13, T, 0.8) +
        h(1044, -126, 40, 2.3, 11, T) +
        path(
            "m2",
            fringe(
                r,
                [
                    [1054, -150],
                    [1068, -120]
                ],
                20,
                3
            )
        ) +
        path(
            "m0",
            crown(r, 1262, -126, 40, 30, 14, 10) +
                fringe(
                    r,
                    [
                        [1240, -112],
                        [1262, -100],
                        [1280, -110]
                    ],
                    34,
                    3
                )
        ) +
        path("m1", crown(r, 1258, -134, 26, 16, 10, 8)) +
        h(1066, -20, 34, 0.9, 9, T) +
        h(1058, -16, 26, 2.2, 8, D)
    );
};

/** the ones who watch when he is awake */
const peek = (x: number, y: number, q: number, c = 1) =>
    turning(
        "peek",
        path(
            "eye" + c,
            [-1, 1]
                .map(k =>
                    softLine(
                        [
                            [x + k * q * 1.5 - q, y + k * 0.2],
                            [x + k * q * 1.5 - q * 0.1, y - q * 0.78],
                            [x + k * q * 1.5 + q, y],
                            [x + k * q * 1.5 + q * 0.1, y + q * 0.7]
                        ],
                        true,
                        0.22
                    )
                )
                .join("")
        ) +
            path(
                "pupil",
                [-1, 1]
                    .map(k =>
                        softLine([
                            [x + k * q * 1.5 - q * 0.24, y],
                            [x + k * q * 1.5, y - q * 0.62],
                            [x + k * q * 1.5 + q * 0.24, y],
                            [x + k * q * 1.5, y + q * 0.58]
                        ])
                    )
                    .join("")
            ),
        x,
        y,
        `--d:${round1(2.6 + ((x * 7 + y * 13) % 41) / 9)}s`
    );

const peeks = (l: Point[]) => l.map(([x, y, q, c]: Point) => peek(x, y, q, c)).join("");

/** the crowns over the cliff, they frame the sky when one looks up */
function heights() {
    const r = seededRandom(808);
    let s = "";
    s += path(
        "b1",
        limb([
            [1216, -250, 13],
            [1206, -420, 10],
            [1226, -620, 8],
            [1200, -900, 6]
        ]) +
            limb([
                [1210, -440, 6],
                [1176, -520, 4],
                [1150, -560, 2.5]
            ]) +
            limb([
                [1290, -270, 12],
                [1310, -480, 9],
                [1296, -760, 7]
            ]) +
            limb([
                [1560, -300, 18],
                [1540, -520, 12],
                [1590, -800, 8]
            ])
    );
    const c = (x: number, y: number, w: number, h: number) =>
        path("m0", crown(r, x, y, w, h, 15, 11)) +
        path("m1", crown(r, x - w * 0.12, y - h * 0.16, w * 0.74, h * 0.6, 11, 9)) +
        path("m2", crown(r, x - w * 0.22, y - h * 0.4, w * 0.42, h * 0.3, 8, 7));
    return (
        s +
        c(1300, -930, 170, 90) +
        c(1226, -690, 104, 62) +
        c(1330, -560, 130, 70) +
        c(1172, -546, 44, 26) +
        c(1244, -396, 96, 54) +
        c(1400, -400, 120, 60) +
        c(1560, -760, 190, 90) +
        c(1640, -480, 200, 90) +
        c(1196, -286, 66, 34) +
        c(1330, -300, 80, 40) +
        c(1470, -330, 90, 44) +
        c(1780, -330, 160, 70)
    );
}

/* ---------- the sleeper. His own coordinates: a head of 200 x 240, turned a little to the fire on his left ---------- */
const ROOTS = [
    // from the trunk down over the head, always x, y, half width
    [
        [64, -14, 17],
        [40, 22, 13],
        [22, 66, 10],
        [9, 112, 8],
        [14, 160, 8.5],
        [2, 214, 9],
        [-10, 262, 14],
        [-14, 330, 18]
    ],
    [
        [80, -8, 13],
        [66, 30, 10],
        [44, 62, 7.5],
        [29, 96, 6],
        [25, 140, 5],
        [38, 184, 4.6],
        [36, 232, 5.5],
        [44, 330, 9]
    ],
    [
        [98, -10, 13],
        [103, 26, 8.5],
        [92, 54, 6],
        [104, 76, 4.4],
        [108, 100, 2.8],
        [104, 122, 1.4]
    ],
    [
        [118, -8, 15],
        [142, 24, 12],
        [165, 54, 9],
        [182, 92, 7.5],
        [184, 138, 7],
        [172, 182, 6.4],
        [178, 230, 7],
        [186, 330, 11]
    ],
    [
        [126, -12, 12],
        [160, 18, 9],
        [184, 50, 7],
        [178, 92, 6],
        [190, 132, 6],
        [186, 176, 5.5],
        [170, 214, 6],
        [160, 262, 7],
        [166, 330, 11]
    ],
    [
        [92, 40, 4],
        [76, 62, 3.6],
        [62, 72, 2.8],
        [50, 82, 1.6]
    ],
    [
        [150, 34, 5],
        [140, 56, 3.8],
        [146, 70, 2.8],
        [140, 80, 1.4]
    ],
    [
        [24, 128, 4],
        [50, 158, 3],
        [54, 188, 3],
        [66, 216, 3.4],
        [62, 262, 4.6],
        [70, 330, 7]
    ],
    [
        [182, 150, 4],
        [160, 176, 3],
        [160, 204, 3],
        [146, 226, 3.2],
        [150, 266, 4.4],
        [146, 330, 6]
    ]
];

const EYES = [
    {
        hole: [
            [39, 118],
            [52, 105],
            [72, 101],
            [89, 109],
            [97, 121],
            [81, 130],
            [62, 132],
            [47, 128]
        ],
        ball: [
            [42, 118],
            [54, 107],
            [72, 104],
            [87, 111],
            [94, 121],
            [80, 128],
            [62, 130],
            [48, 126]
        ],
        iris: [72, 116.5],
        lid: [
            [38, 118],
            [51, 103],
            [72, 99],
            [90, 107],
            [98, 121],
            [81, 131],
            [61, 133],
            [46, 129]
        ],
        lidlit: [
            [52, 109],
            [70, 103],
            [86, 110],
            [90, 117],
            [72, 113],
            [56, 116]
        ],
        low: [
            [42, 128],
            [60, 134],
            [82, 132],
            [97, 123],
            [90, 136],
            [64, 141],
            [48, 136]
        ],
        lash: [
            [36, 116],
            [46, 127],
            [62, 131.5],
            [81, 129],
            [99, 119],
            [84, 134],
            [62, 137],
            [45, 131]
        ],
        cover: [
            [37, 126],
            [50, 118],
            [68, 114.5],
            [86, 117],
            [100, 124],
            [95, 137],
            [66, 143],
            [45, 137]
        ],
        line: [
            [34, 128],
            [50, 116.4],
            [68, 112],
            [87, 115],
            [103, 126],
            [86, 119],
            [68, 116.4],
            [52, 120]
        ],
        glow: [
            [41, 126.4],
            [53, 119.6],
            [68, 116.4],
            [85, 118.6],
            [97, 125],
            [84, 123.4],
            [68, 121.6],
            [54, 123.8]
        ]
    },
    {
        hole: [
            [131, 116],
            [142, 104],
            [158, 102],
            [170, 110],
            [174, 119],
            [161, 126],
            [146, 126]
        ],
        ball: [
            [134, 116],
            [144, 106],
            [158, 104],
            [168, 111],
            [172, 118],
            [160, 124],
            [146, 124]
        ],
        iris: [154, 114.5],
        lid: [
            [130, 116],
            [141, 102],
            [158, 100],
            [171, 108],
            [175, 119],
            [161, 127],
            [145, 128]
        ],
        lidlit: [
            [143, 107],
            [157, 103],
            [168, 110],
            [170, 115],
            [158, 111],
            [146, 113]
        ],
        low: [
            [135, 124],
            [147, 129],
            [162, 128],
            [173, 121],
            [170, 131],
            [156, 135],
            [142, 133]
        ],
        lash: [
            [128, 114],
            [136, 122],
            [146, 126],
            [161, 124.5],
            [176, 117],
            [163, 129],
            [145, 131],
            [134, 126]
        ],
        cover: [
            [130, 121],
            [143, 114.6],
            [157, 112.6],
            [170, 114.6],
            [177, 118],
            [171, 132],
            [156, 137],
            [140, 133]
        ],
        line: [
            [128, 123],
            [143, 113.2],
            [157, 110.6],
            [170, 113],
            [180, 121],
            [169, 116.8],
            [157, 114.6],
            [145, 116.8]
        ],
        glow: [
            [134, 121.4],
            [145, 116.4],
            [157, 114.6],
            [168, 116.6],
            [175, 120.6],
            [167, 120.4],
            [157, 119],
            [147, 119.8]
        ]
    }
];

function head() {
    const r = seededRandom(321);
    const skin = [
        [30, 52],
        [15, 84],
        [11, 118],
        [17, 150],
        [26, 180],
        [46, 208],
        [74, 227],
        [104, 234],
        [132, 225],
        [156, 202],
        [170, 172],
        [179, 140],
        [181, 108],
        [177, 76],
        [168, 48],
        [140, 26],
        [90, 18],
        [52, 28]
    ];
    const neck = path(
        "t1",
        softLine([
            [52, 208, 1],
            [150, 210, 1],
            [168, 330, 1],
            [46, 330, 1]
        ])
    );
    const face =
        path("t3", softLine(skin)) +
        path(
            "t2",
            softLine([
                [30, 52],
                [15, 84],
                [11, 118],
                [17, 150],
                [26, 180],
                [46, 208],
                [74, 227],
                [96, 233],
                [86, 220],
                [66, 198],
                [54, 172],
                [44, 150],
                [36, 124],
                [40, 94],
                [48, 62]
            ])
        ) +
        path(
            "t2",
            softLine([
                [104, 234],
                [132, 225],
                [156, 202],
                [168, 176],
                [150, 196],
                [130, 211],
                [108, 216],
                [88, 214],
                [84, 224]
            ])
        ) +
        path(
            "t4",
            softLine([
                [64, 60],
                [90, 50],
                [96, 70],
                [84, 78],
                [62, 74]
            ])
        ) +
        path(
            "t4",
            softLine([
                [116, 52],
                [146, 44],
                [164, 58],
                [170, 74],
                [150, 74],
                [130, 80],
                [118, 74]
            ])
        ) +
        path(
            "t1",
            softLine([
                [32, 106],
                [48, 92],
                [76, 91],
                [98, 104],
                [98, 126],
                [80, 139],
                [54, 139],
                [38, 127]
            ]) +
                softLine([
                    [126, 104],
                    [145, 90],
                    [165, 92],
                    [177, 106],
                    [174, 124],
                    [158, 134],
                    [139, 131],
                    [128, 118]
                ])
        ) +
        path(
            "t4",
            softLine([
                [24, 101],
                [38, 84],
                [66, 76],
                [94, 86],
                [111, 103],
                [99, 107],
                [79, 95],
                [56, 94],
                [37, 103]
            ]) +
                softLine([
                    [121, 102],
                    [134, 85],
                    [154, 76],
                    [173, 82],
                    [181, 99],
                    [169, 96],
                    [150, 93],
                    [134, 101]
                ])
        ) +
        path(
            "t5",
            softLine([
                [40, 87],
                [66, 77],
                [92, 86],
                [106, 98],
                [90, 90],
                [66, 82]
            ]) +
                softLine([
                    [136, 85],
                    [155, 77],
                    [173, 83],
                    [179, 94],
                    [168, 87],
                    [152, 83]
                ])
        ) +
        path(
            "t2",
            softLine([
                [106, 92],
                [111, 124],
                [113, 150],
                [120, 167],
                [104, 170],
                [91, 163],
                [90, 152],
                [99, 137],
                [102, 112]
            ])
        ) +
        path(
            "t4",
            softLine([
                [106, 90],
                [121, 93],
                [129, 120],
                [139, 145],
                [142, 158],
                [132, 167],
                [118, 167],
                [111, 150],
                [109, 122]
            ])
        ) +
        path(
            "t5",
            softLine([
                [112, 94],
                [119, 95],
                [126, 120],
                [133, 143],
                [131, 155],
                [121, 150],
                [116, 126]
            ])
        ) +
        path(
            "t1",
            softLine([
                [94, 165],
                [106, 170],
                [122, 169],
                [134, 167],
                [141, 160],
                [136, 172],
                [116, 178],
                [100, 175]
            ])
        ) +
        path(
            "t0",
            softLine([
                [99, 167],
                [109, 169],
                [106, 174],
                [99, 172]
            ]) +
                softLine([
                    [121, 169],
                    [133, 166],
                    [130, 172],
                    [122, 174]
                ])
        ) +
        path(
            "t4",
            softLine([
                [144, 140],
                [163, 139],
                [175, 130],
                [176, 148],
                [166, 172],
                [153, 181],
                [150, 164]
            ])
        ) +
        path(
            "t5",
            softLine([
                [158, 142],
                [174, 134],
                [174, 148],
                [166, 166],
                [160, 156]
            ])
        ) +
        path(
            "t2",
            softLine([
                [60, 150],
                [80, 148],
                [90, 156],
                [86, 172],
                [72, 184],
                [70, 168]
            ])
        ) +
        path(
            "t2",
            softLine([
                [74, 192],
                [92, 185],
                [108, 183],
                [118, 187],
                [129, 182],
                [144, 183],
                [160, 189],
                [140, 195],
                [116, 198],
                [92, 197]
            ])
        ) +
        path(
            "t4",
            softLine([
                [84, 199],
                [112, 202],
                [148, 196],
                [137, 209],
                [114, 213],
                [96, 209]
            ])
        ) +
        path(
            "t5",
            softLine([
                [118, 203],
                [142, 199],
                [134, 206],
                [120, 209]
            ])
        ) +
        path(
            "t2",
            softLine([
                [96, 214],
                [115, 218],
                [138, 212],
                [128, 222],
                [112, 224],
                [102, 221]
            ])
        ) +
        // he is built of blocks: joints, chips and one corner that fell off
        path(
            "t1 ju-ln",
            "M15 79Q32 76 47 79M58 60L60 45M86 44Q92 58 90 74M19 153Q38 158 56 155L72 157M146 154Q160 157 178 151M126 40Q130 56 127 72M34 188Q50 184 62 186M150 205L158 196M104 214L106 233M127 28L128 40Q146 42 168 46",
            `stroke-width="1.5"`
        ) +
        path(
            "t1",
            softLine([
                [168, 48, 1],
                [150, 32, 1],
                [158, 44, 1],
                [160, 52, 1],
                [172, 60, 1]
            ]) +
                softLine([
                    [27, 162, 1],
                    [36, 160, 1],
                    [39, 170, 1],
                    [31, 177, 1],
                    [24, 174, 1]
                ])
        );
    const moss =
        path(
            "m1",
            crown(r, 60, 80, 24, 9, 5, 8) +
                crown(r, 106, 96, 9, 7, 4, 6) +
                crown(r, 34, 176, 12, 9, 5, 7) +
                crown(r, 96, 214, 14, 5, 4, 6) +
                crown(r, 152, 80, 12, 5, 4, 6)
        ) + path("m2", crown(r, 57, 76, 15, 5, 3, 7) + crown(r, 105, 92, 5, 4, 0, 6) + crown(r, 32, 172, 7, 5, 3, 6));
    const sun = group(
        "sun",
        path(
            "sun1",
            softLine([
                [150, 40],
                [166, 50],
                [174, 74],
                [160, 66],
                [146, 70],
                [138, 58]
            ]) +
                softLine([
                    [112, 70],
                    [124, 74],
                    [128, 92],
                    [118, 92]
                ]) +
                softLine([
                    [122, 100],
                    [130, 118],
                    [139, 142],
                    [141, 154],
                    [134, 150],
                    [126, 128]
                ]) +
                softLine([
                    [164, 134],
                    [176, 128],
                    [177, 146],
                    [170, 160],
                    [163, 152]
                ]) +
                softLine([
                    [136, 199],
                    [150, 197],
                    [140, 208],
                    [130, 209]
                ]) +
                softLine([
                    [136, 85],
                    [155, 77],
                    [173, 83],
                    [179, 94],
                    [166, 88],
                    [150, 86]
                ]) +
                softLine([
                    [148, 104],
                    [159, 102],
                    [170, 110],
                    [160, 111]
                ]) +
                softLine([
                    [70, 80],
                    [90, 85],
                    [102, 96],
                    [88, 92]
                ]) +
                softLine([
                    [60, 60],
                    [78, 55],
                    [84, 64],
                    [70, 68]
                ])
        )
    );
    const roots = ROOTS.map(
        (q, i) =>
            path(i % 3 === 1 ? "b1" : "b2", limb(q, -1, 1, 0.3, r)) +
            path(i % 3 === 1 ? "b2" : "b3", limb(q, -0.78, -0.18, 0.5, r))
    );
    const warm = group(
        "lit",
        group(
            "l1",
            path(
                "h1",
                softLine([
                    [106, 233],
                    [132, 224],
                    [155, 202],
                    [169, 172],
                    [178, 142],
                    [180, 124],
                    [172, 146],
                    [162, 170],
                    [148, 190],
                    [130, 207],
                    [112, 215],
                    [98, 216],
                    [92, 224]
                ]) +
                    softLine([
                        [96, 167],
                        [116, 172],
                        [134, 168],
                        [142, 158],
                        [137, 171],
                        [116, 178],
                        [100, 174]
                    ]) +
                    softLine([
                        [150, 162],
                        [164, 144],
                        [174, 136],
                        [172, 150],
                        [162, 170],
                        [152, 178]
                    ]) +
                    softLine([
                        [92, 203],
                        [112, 204],
                        [142, 199],
                        [134, 208],
                        [114, 212],
                        [98, 209]
                    ])
            )
        ) +
            group(
                "l2",
                path(
                    "h2",
                    softLine([
                        [112, 233],
                        [134, 223],
                        [156, 201],
                        [169, 173],
                        [178, 144],
                        [172, 166],
                        [156, 194],
                        [134, 216]
                    ]) +
                        softLine([
                            [118, 175],
                            [133, 170],
                            [141, 161],
                            [136, 172],
                            [120, 178]
                        ]) +
                        softLine([
                            [116, 209],
                            [134, 205],
                            [141, 200],
                            [134, 209],
                            [118, 212]
                        ]) +
                        softLine([
                            [134, 126],
                            [147, 131],
                            [162, 129],
                            [172, 123],
                            [166, 132],
                            [152, 134],
                            [140, 132]
                        ])
                )
            )
    );
    const warmRoots = group(
        "lit",
        path(
            "h1",
            [
                [3, 0.72],
                [4, 0.76],
                [8, 0.5]
            ]
                .map(([i, a]) => limb(ROOTS[i].slice(2), -1, -a, 0.5, r))
                .join("")
        ) +
            group(
                "l2",
                path(
                    "h2",
                    [
                        [3, 0.84],
                        [4, 0.88]
                    ]
                        .map(([i, a]) => limb(ROOTS[i].slice(3), -1, -a, 0.6, r))
                        .join("")
                )
            )
    );
    const at = (h: string) => `<g transform="${HEAD_PLACE}">${h}</g>`;
    const each = (f: (eye: Eye, i: number) => string) => EYES.map(f).join("");
    return {
        under: at(neck + face + each(o => path("t0", softLine(o.hole)) + path("glow3", softLine(o.ball)))),
        // the parts of the face that move: irises, lids, two mouths and the smile of closed eyes
        live:
            `<div class="ju-headat">` +
            each(({ iris: [x, y] }) =>
                turning(
                    "iris",
                    path("glow2", disc(x, y, 9.5, 4)) +
                        path("glow1", disc(x, y, 6.6, 9)) +
                        path("pupil", disc(x, y, 4.3, 6)) +
                        path(
                            "em1",
                            softLine([
                                [x - 2, y + 2.6],
                                [x - 2.2, y],
                                [x + 0.3, y - 3.6, 1],
                                [x + 2.2, y + 0.4],
                                [x + 1.6, y + 2.8]
                            ])
                        ),
                    x,
                    y
                )
            ) +
            each((o, i) =>
                turning(
                    "lid ju-e" + i,
                    path("t3", softLine(o.lid)) + path("t4", softLine(o.lidlit)),
                    o.iris[0],
                    i ? 100 : 99
                )
            ) +
            turning(
                "low",
                each(o => path("t2", softLine(o.low)) + path("t0", softLine(o.lash)))
            ) +
            turning(
                "calmmouth",
                path(
                    "t0",
                    softLine([
                        [68, 190],
                        [90, 195],
                        [116, 198],
                        [142, 194],
                        [163, 188],
                        [143, 197.5],
                        [116, 202],
                        [88, 199]
                    ])
                )
            ) +
            turning(
                "happy",
                each(
                    o => path("t3", softLine(o.cover)) + path("t0", softLine(o.line)) + path("em2", softLine(o.glow))
                ) +
                    path(
                        "t0",
                        softLine([
                            [66, 185],
                            [76, 192],
                            [94, 198],
                            [116, 201],
                            [142, 196],
                            [158, 187],
                            [164, 180],
                            [160, 190],
                            [144, 199.5],
                            [116, 205],
                            [90, 201.5],
                            [72, 194.5]
                        ])
                    ) +
                    path(
                        "t2",
                        softLine([
                            [60, 177],
                            [65, 180],
                            [66, 188],
                            [61, 186]
                        ]) +
                            softLine([
                                [166, 168],
                                [172, 170],
                                [172, 180],
                                [167, 184]
                            ])
                    )
            ) +
            "</div>",
        over: at(sun + moss + warm + roots.slice(5).join("") + roots.slice(0, 5).join("") + warmRoots)
    };
}

/** the tree on his head: trunk, crown, and hair of leaves */
function fig() {
    const r = seededRandom(2024);
    const trunk = [
        [884, -150, 34],
        [878, -196, 27],
        [890, -270, 24],
        [874, -390, 21],
        [892, -540, 17],
        [880, -700, 12]
    ];
    const c = (x: number, y: number, w: number, h: number, k = 1) =>
        path("m0", crown(r, x, y, w, h, 15, 11)) +
        path("m1", crown(r, x + w * 0.1, y - h * 0.14, w * 0.76, h * 0.62, 11, 9)) +
        (k ? path("m2", crown(r, x + w * 0.2, y - h * 0.4, w * 0.42, h * 0.3, 8, 7)) : "");
    const back =
        path(
            "b1",
            limb(trunk, -1, 1, 0.2, r) +
                limb([
                    [884, -420, 12],
                    [820, -500, 9],
                    [760, -560, 6]
                ]) +
                limb([
                    [884, -300, 10],
                    [940, -350, 7],
                    [990, -372, 4]
                ]) +
                limb([
                    [880, -520, 9],
                    [930, -600, 6],
                    [960, -660, 4]
                ]) +
                limb([
                    [876, -260, 11],
                    [800, -300, 8],
                    [720, -310, 5]
                ])
        ) + path("b2", limb(trunk, -0.2, 0.5, 0.5, r));
    const drops = [
        [948, -214, 60],
        [838, -214, 96],
        [930, -330, 40],
        [790, -290, 120]
    ]
        .map(([x, y, l]) =>
            limb([
                [x, y - 44, 1.6],
                [x + 5, y + l * 0.4, 1.2],
                [x - 3, y + l, 0.9]
            ])
        )
        .join("");
    const front =
        c(770, -640, 120, 66) +
        c(960, -690, 84, 50) +
        c(880, -780, 120, 60) +
        c(700, -560, 110, 60) +
        c(1002, -384, 58, 32) +
        c(752, -330, 110, 58) +
        c(826, -424, 90, 46) +
        c(930, -262, 78, 38, 0) +
        c(832, -236, 72, 40, 0) +
        c(870, -214, 60, 28, 0);
    const hair =
        path(
            "m0",
            fringe(
                r,
                [
                    [828, -176],
                    [846, -190],
                    [862, -196],
                    [884, -200],
                    [906, -196],
                    [928, -190],
                    [946, -178],
                    [956, -168]
                ],
                26,
                5
            )
        ) +
        path(
            "m1",
            fringe(
                r,
                [
                    [832, -186],
                    [852, -200],
                    [874, -206],
                    [900, -204],
                    [924, -198],
                    [944, -186]
                ],
                21,
                4
            )
        ) +
        path(
            "m2",
            fringe(
                r,
                [
                    [846, -204],
                    [880, -212],
                    [916, -206]
                ],
                16,
                2
            )
        );
    return { back, front: path("b1", drops) + front + hair };
}

/** what is left of his shoulder, arm and the house he once held up */
function sleeperBody() {
    const r = seededRandom(66);
    let s = "";
    const block = (x: number, y: number, w: number, h: number, t: string) => {
        const j = () => (r() - 0.5) * 4;
        return path(
            t,
            polygon([
                [x + j(), y + j()],
                [x + w + j(), y + j()],
                [x + w + j(), y + h + j()],
                [x + j(), y + h + j()]
            ])
        );
    };
    s +=
        path(
            "t1",
            softLine([
                [806, -84, 1],
                [770, -78],
                [716, -52],
                [676, -8],
                [660, 60],
                [664, 200, 1],
                [860, 200, 1],
                [850, 0]
            ])
        ) +
        path(
            "t2",
            softLine([
                [806, -78, 1],
                [772, -72],
                [722, -46],
                [690, -4],
                [694, 20],
                [730, -18],
                [776, -44],
                [812, -50, 1]
            ])
        );
    s += path(
        "t0 ju-ln",
        "M752 -68Q746 -30 760 4M700 -26Q726 -10 716 40M792 -80Q786 -40 800 0M690 4Q740 0 800 -4",
        `stroke-width="1.6"`
    );
    // the wall with two arches
    s += path(
        "t1",
        polygon([
            [356, 120],
            [352, -60],
            [388, -66],
            [390, -112],
            [440, -116],
            [444, -150],
            [500, -152],
            [530, -140],
            [534, -104],
            [590, -100],
            [600, -58],
            [640, -54],
            [648, 120]
        ])
    );
    for (let y = -140, k = 0; y < 60; y += 19, k++) {
        for (let x = 356 + (k % 2) * 16; x < 640; x += 34 + r() * 10) {
            const top = x < 388 ? -60 : x < 440 ? -110 : x < 528 ? -146 : x < 592 ? -98 : -52;
            if (y > top && r() < 0.56) {
                s += block(x + 1, y, 26 + r() * 7, 15, r() < 0.7 ? "t2" : "t3");
            }
        }
    }
    const arch = (x: number, y: number, w: number, h: number) =>
        path(
            "t3",
            softLine([
                [x - w - 9, y + h, 1],
                [x - w - 9, y],
                [x - w * 0.6 - 6, y - w - 6],
                [x, y - w * 1.5 - 5],
                [x + w * 0.6 + 6, y - w - 6],
                [x + w + 9, y],
                [x + w + 9, y + h, 1]
            ])
        ) +
        path(
            "f2",
            softLine([
                [x - w, y + h, 1],
                [x - w, y],
                [x - w * 0.6, y - w],
                [x, y - w * 1.5],
                [x + w * 0.6, y - w],
                [x + w, y],
                [x + w, y + h, 1]
            ])
        ) +
        path(
            "t0",
            softLine([
                [x - w, y + h, 1],
                [x - w, y],
                [x - w * 0.6, y - w],
                [x, y - w * 1.5],
                [x - w * 0.2, y - w * 0.9],
                [x - w * 0.55, y],
                [x - w * 0.6, y + h, 1]
            ])
        );
    s += arch(478, -40, 28, 130) + arch(584, 0, 20, 90);
    const h = (x: number, y: number, w: number, l: number) =>
        path(
            "m0",
            fringe(
                r,
                steps(x, x + w, round(w / 9)).map(q => [q, y + (r() - 0.5) * 8]),
                l,
                4
            )
        ) +
        path(
            "m1",
            fringe(
                r,
                steps(x, x + w, round(w / 12)).map(q => [q, y - 7 + (r() - 0.5) * 6]),
                l * 0.8,
                3
            )
        ) +
        path(
            "m2",
            fringe(
                r,
                steps(x + 6, x + w - 6, round(w / 26)).map(q => [q, y - 12]),
                l * 0.6,
                2
            )
        );
    const root = (p: Point[]) => path("b1", limb(p, -1, 1, 0.3, r)) + path("b2", limb(p, -0.7, -0.1, 0.4, r));
    return (
        s +
        root([
            [520, -230, 20],
            [516, -150, 17],
            [536, -100, 10],
            [540, -20, 8],
            [560, 60, 10],
            [580, 150, 16]
        ]) +
        root([
            [508, -160, 12],
            [450, -120, 9],
            [420, -60, 7],
            [430, 10, 7],
            [404, 120, 12]
        ]) +
        root([
            [514, -150, 8],
            [508, -90, 5],
            [520, -30, 4],
            [512, 60, 6],
            [516, 140, 8]
        ]) +
        h(390, -116, 60, 20) +
        h(560, -98, 80, 20) +
        h(690, -36, 116, 22) +
        h(352, -60, 40, 20) +
        path(
            "m0",
            crown(r, 520, -250, 130, 62, 15, 12) +
                crown(r, 420, -330, 110, 54, 15, 10) +
                crown(r, 610, -330, 100, 50, 15, 10)
        ) +
        path(
            "m1",
            crown(r, 540, -262, 90, 38, 11, 10) +
                crown(r, 430, -340, 74, 32, 11, 9) +
                crown(r, 620, -340, 68, 30, 11, 9)
        ) +
        path("m2", crown(r, 560, -280, 46, 17, 8, 8) + crown(r, 440, -352, 34, 14, 8, 7))
    );
}

/** a leaf that fills up in the rain until it is too heavy */
const cupLeaf = () => {
    const r = seededRandom(29);
    return (
        `<svg class="ju-stream" width="1" height="1">${path(
            "drop",
            softLine([
                [1036, -148, 1],
                [1046, -146, 1],
                [1047, -110],
                [1050, -60],
                [1049, 0],
                [1056, 42],
                [1045, 48],
                [1034, 42],
                [1040, 0],
                [1039, -60],
                [1038, -110]
            ])
        )}${path(
            "w3",
            softLine([
                [1041, -140, 1],
                [1044, -90],
                [1046, -20],
                [1044, 30, 1],
                [1042, -40]
            ])
        )}</svg><svg class="ju-cup" width="1" height="1">` +
        path(
            "m0",
            limb([
                [936, -186, 2.6],
                [954, -180, 2.2],
                [968, -166, 1.6]
            ])
        ) +
        leaf("taro", spine(966, -168, 82, 0.04, 0.5, 26, 0.5, 0.72), r, ["m2", "m1", "m3"]) +
        group(
            "fill",
            path(
                "w2",
                softLine([
                    [978, -170],
                    [996, -176],
                    [1018, -170],
                    [1034, -154],
                    [1030, -148],
                    [1008, -153],
                    [986, -160]
                ])
            ) +
                path(
                    "w3",
                    softLine([
                        [992, -172],
                        [1010, -170],
                        [1026, -156],
                        [1012, -162]
                    ])
                )
        ) +
        `</svg>`
    );
};

const HEAD_PLACE = `translate(768 -182) rotate(5 100 130) scale(.96)`;

const glints = () =>
    [
        [884, 52, 1],
        [1128, 50, 2],
        [1230, 56, 3]
    ]
        .map(([x, y, i]) => {
            const r = seededRandom(70 + i);
            let d = "";
            for (let j = 0; j < 6; j++) {
                d += lens((r() - 0.5) * 90, (r() - 0.5) * 22, 9 + r() * 20, 1.2 + r(), r);
            }
            return `<svg class="ju-glint" width="1" height="1" style="left:${x}px;top:${y}px;--t:${3.4 + i * 1.3}s">${path("w3", d)}</svg>`;
        })
        .join("");

const mists = () =>
    [
        [-150, 26, 210, 9, 23],
        [70, 40, 230, 10, 31],
        [10, 52, 170, 7, 27]
    ]
        .map(([x, y, w, h, d], i) => {
            const r = seededRandom(60 + i);
            const up = steps(-1, 1, 7).map(u => [x + u * w, y - h * (1 - u * u) * (0.6 + r() * 0.9)]);
            const dn = steps(0.9, -0.9, 5).map(u => [x + u * w, y + h * (1 - u * u) * (0.3 + r() * 0.5)]);
            up[0][2] = up[7][2] = 1;
            return `<svg class="ju-mist2" width="1" height="1" style="--t:${d}s;--n:${-i * 9}s">${path("mist", softLine([...up, ...dn], true, 0.2))}</svg>`;
        })
        .join("");

/* ---------- the pool and the ground ---------- */
const lens = (x: number, y: number, w: number, h: number, r: Random) =>
    `M${round1(x - w)} ${round1(y)}Q${round1(x - w * (0.3 + r() * 0.2))} ${round1(y - h)} ${round1(x + w * 0.1)} ${round1(y - h * 0.5)}T${round1(x + w)} ${round1(y + h * 0.1)}Q${round1(x + w * 0.3)} ${round1(y + h)} ${round1(x - w * 0.2)} ${round1(y + h * 0.5)}T${round1(x - w)} ${round1(y)}Z`;

function poolArt() {
    const r = seededRandom(91);
    let a = "";
    let b = "";
    for (let i = 0; i < 26; i++) {
        a += lens(660 + r() * 900, 40 + r() * 34, 14 + r() * 44, 1.2 + r() * 1.6, r);
    }
    for (let i = 0; i < 12; i++) {
        b += lens(1040 + r() * 160, 40 + r() * 26, 8 + r() * 22, 1 + r() * 1.3, r);
    }
    return (
        path(
            "w1",
            softLine([
                [600, 34, 1],
                [800, 31],
                [1000, 33],
                [1200, 31],
                [1640, 34, 1],
                [1700, 260, 1],
                [560, 260, 1]
            ])
        ) +
        path("w2", a) +
        path("w3", b) +
        group(
            "mirror",
            path(
                "glow2",
                [
                    [842, 38, 9],
                    [845, 43, 6],
                    [841, 48, 10],
                    [846, 54, 5],
                    [843, 60, 7],
                    [914, 39, 7],
                    [917, 45, 5],
                    [913, 50, 8],
                    [916, 57, 4]
                ]
                    .map(q => lens(q[0], q[1], q[2], 1.6, r))
                    .join("")
            )
        )
    );
}

function ground() {
    const r = seededRandom(17);
    const p = [[-60, 40, 1]];
    for (let x = -20; x < 2060; x += 18 + r() * 34) {
        const e = abs(x - 1010);
        p.push([
            x,
            (e < 62
                ? 36
                : e < 110
                  ? 36 + (e - 62) * 0.66
                  : e < 320
                    ? 68 - (e - 110) * 0.02
                    : max(26, 64 - (e - 320) * 0.14)) +
                (r() - 0.5) * 7
        ]);
    }
    const edge = softLine([...p, [2080, 40, 1], [2080, 2400, 1], [-60, 2400, 1]]);
    let l1 = "";
    let l2 = "";
    let grass = "";
    for (let i = 0; i < 70; i++) {
        const y = 90 + r() * r() * 520;
        const x = 1000 + (r() - 0.5) * 1500;
        const s = spine(x, y, 9 + r() * 12, r() * 6.3, r() - 0.5, 3 + r() * 2);
        if (i % 3) {
            l1 += plain(s, r);
        } else {
            l2 += plain(s, r);
        }
    }
    for (let x = 640; x < 1400; x += 5 + r() * 26) {
        const h = 6 + r() * 15;
        const e = abs(x - 1010);
        const y = (e < 62 ? 40 : e < 110 ? 40 + (e - 62) * 0.66 : 72 - e * 0.02) + r() * 5;
        const k = (r() - 0.5) * h;
        grass += `M${round1(x)} ${round1(y)}Q${round1(x + k * 0.3)} ${round1(y - h * 0.6)} ${round1(x + k)} ${round1(y - h)}Q${round1(x + k * 0.5 + 1.6)} ${round1(y - h * 0.5)} ${round1(x + 2.4)} ${round1(y)}Z`;
    }
    // two old trees stand on wings of wood
    const but = (x: number, k: number, w = 1) => {
        const fin = (x0: number, y0: number, x1: number, y1: number, th: number, a: string, b: string) => {
            const X = (t: number) => x0 + (x1 - x0) * t;
            const Y = (t: number) => y0 + (y1 - y0) * t;
            const up = [
                [x0, y0, 1],
                [X(0.1), Y(0.36)],
                [X(0.26), Y(0.66)],
                [X(0.56), Y(0.9)],
                [x1, y1, 1]
            ];
            return (
                path(
                    a,
                    softLine([
                        ...up,
                        [X(0.6), y1 + th * 0.8],
                        [X(0.2), y1 + th],
                        [x0 - (x1 - x0) * 0.1, y1 + th * 0.6, 1]
                    ])
                ) +
                path(b, softLine([...up, [X(0.5), Y(0.97)], [X(0.17), Y(0.76)], [X(0.04), Y(0.4)]])) +
                group(
                    "lit",
                    (x1 - x0) * (1000 - x) > 0
                        ? path("h1", softLine([...up.slice(1), [X(0.55), Y(0.93)], [X(0.24), Y(0.7)]]))
                        : ""
                )
            );
        };
        const q = [
            [x, -760, 30],
            [x - k * 6, -500, 33],
            [x + k * 2, -260, 38],
            [x, -60, 46],
            [x, 90, 58]
        ];
        const v = (o: number, y0: number, y1: number, t: string) =>
            path(
                t,
                limb(
                    steps(0, 1, 4).map(u => [
                        x + o + sin(u * 4 + o) * 5,
                        y0 + (y1 - y0) * u,
                        (2.5 + 5 * sin(PI * u)) * w
                    ]),
                    -1,
                    1,
                    0.3,
                    r
                )
            );
        return (
            fin(x - k * 20, -120, x - k * 210, 118, 12, "b1", "b2") +
            fin(x + k * 24, -90, x + k * 190, 128, 12, "b1", "b1") +
            path("b1", limb(q, -1, 1, 0.12, r)) +
            path("b2", limb(q, k > 0 ? 0.1 : -0.9, k > 0 ? 0.9 : -0.1, 0.4, r)) +
            v(-14, -560, -120, "b1") +
            v(9, -420, 40, "b1") +
            v(24 * k, -300, -20, "b1") +
            fin(x - k * 8, -40, x - k * 118, 176, 16, "b1", "b2") +
            fin(x + k * 10, -30, x + k * 96, 190, 14, "b1", "b2") +
            path(
                "m1",
                fringe(
                    r,
                    [
                        [x - 30, -150],
                        [x + 20, -210],
                        [x - 10, -230],
                        [x + 34, -120]
                    ],
                    26,
                    4
                )
            ) +
            path(
                "m2",
                fringe(
                    r,
                    [
                        [x - 26, -160],
                        [x + 16, -222]
                    ],
                    20,
                    3
                )
            )
        );
    };
    const shroom = (x: number, y: number, s: number) =>
        path(
            "fu2",
            softLine([
                [x - s, y, 1],
                [x - s * 0.8, y - s * 0.7],
                [x, y - s * 1.05],
                [x + s * 0.85, y - s * 0.65],
                [x + s, y, 1],
                [x, y + s * 0.22]
            ])
        ) +
        path(
            "fu1",
            softLine([
                [x - s * 0.7, y - s * 0.3],
                [x - s * 0.3, y - s * 0.85],
                [x + s * 0.3, y - s * 0.8],
                [x + s * 0.1, y - s * 0.5]
            ])
        ) +
        path(
            "fu3",
            softLine([
                [x - s * 0.2, y + s * 0.1, 1],
                [x + s * 0.2, y + s * 0.1, 1],
                [x + s * 0.26, y + s * 1.2, 1],
                [x - s * 0.14, y + s * 1.2, 1]
            ])
        );
    const ferns = [
        [596, 118, 44],
        [676, 96, 34],
        [1312, 98, 36],
        [1398, 122, 48],
        [1452, 180, 40],
        [520, 196, 46],
        [760, 92, 22],
        [1226, 92, 22]
    ]
        .map(([x, y, l], i) =>
            path(
                i % 2 ? "m1" : "m0",
                [-2.8, -2.3, -1.8, -1.35, -0.85, -0.35]
                    .map(a =>
                        frond(
                            spine(x, y, l * (0.8 + r() * 0.4), a + (r() - 0.5) * 0.25, cos(a) > 0 ? 1.4 : -1.4, 1),
                            11,
                            l * 0.28,
                            r
                        )
                    )
                    .join("")
            )
        )
        .join("");
    return (
        path("g2", edge) +
        path(
            "g3",
            softLine([
                [560, 96],
                [760, 80],
                [1000, 84],
                [1240, 78],
                [1460, 98],
                [1300, 110],
                [1100, 100],
                [900, 104],
                [700, 106]
            ])
        ) +
        path("g1", l1) +
        path("g3", l2) +
        path("m0", grass) +
        ferns +
        but(424, -1) +
        but(1580, 1) +
        group(
            "fungi",
            [
                [820, 104, 5],
                [830, 108, 7.5],
                [842, 103, 4.4],
                [1168, 100, 6.5],
                [1180, 104, 4.6],
                [1156, 104, 3.6],
                [700, 128, 8],
                [716, 132, 5],
                [1330, 122, 8],
                [1346, 126, 5],
                [620, 150, 6]
            ]
                .map(([x, y, s]) => shroom(x, y, s))
                .join("")
        )
    );
}

/* ---------- the camp stands on old paving stones, the light of the fire lies on them ---------- */
const PRINTS = [
    [134, 158, 176],
    [119, 170, 188],
    [124, 187, 178],
    [107, 198, 184],
    [113, 215, 166],
    [101, 230, 160],
    [121, 238, 138],
    [112, 247, 132],
    [94, 262, 206],
    [98, 281, 190],
    [80, 293, 212],
    [84, 312, 196],
    [66, 325, 214]
];

const FOOT =
    softLine([
        [-3.4, -5],
        [-1, -7.4],
        [2.6, -6.4],
        [3.6, -3],
        [2, 1],
        [2.6, 5],
        [1.6, 9],
        [-1.4, 9.6],
        [-3.4, 7],
        [-2.6, 2]
    ]) +
    [
        [-3.6, -8.4, 1.5],
        [-1, -10.4, 1.25],
        [1.4, -10, 1.1],
        [3.6, -8.4, 1]
    ]
        .map(([x, y, q]) =>
            softLine(
                [
                    [x - q, y],
                    [x, y - q * 1.4],
                    [x + q, y],
                    [x, y + q * 1.2]
                ],
                true,
                0.25
            )
        )
        .join("");

function floorArt() {
    const r = seededRandom(5);
    const ragged = (a: number, b: number, y: number, n: number, k: number) => {
        const p = [];
        for (let i = 0; i < n; i++) {
            const t = (i / n) * 2 * PI;
            const q = i % 2 ? 1 : k;
            p.push([180 + cos(t) * a * q * (0.95 + r() * 0.1), y + sin(t) * b * q * (0.95 + r() * 0.1)]);
        }
        return softLine(p, true, 0.15);
    };
    const tones = ["", "", "", ""];
    const slab = (x: number, y: number, w: number, h: number, k: number, a = 0) => {
        const p = [];
        for (let i = 0; i < 7; i++) {
            const t = (i / 7) * 2 * PI + a + r() * 0.45;
            const q = 0.86 + r() * 0.2;
            p.push([x + cos(t) * w * q, y + sin(t) * h * q, r() < 0.8 ? 1 : 0]);
        }
        tones[k] += softLine(p, true, 0.12);
    };
    [
        [150, 222, 17, 7, 3],
        [205, 217, 19, 7, 3],
        [222, 246, 15, 8, 3],
        [139, 250, 16, 8, 3],
        [176, 274, 22, 9, 3],
        [214, 268, 13, 6, 3],
        [110, 232, 14, 8, 2],
        [124, 278, 21, 10, 2],
        [236, 284, 19, 9, 2],
        [250, 226, 15, 8, 2],
        [184, 194, 17, 6, 2],
        [150, 200, 12, 5, 2],
        [226, 200, 14, 5, 2],
        [80, 252, 12, 8, 1],
        [272, 254, 14, 9, 1],
        [92, 206, 16, 7, 1],
        [166, 304, 21, 9, 1],
        [214, 308, 18, 8, 1],
        [266, 198, 15, 6, 1],
        [118, 184, 13, 5, 1],
        [90, 292, 17, 9, 0],
        [274, 296, 18, 9, 0],
        [170, 172, 19, 5, 0],
        [212, 176, 12, 4.4, 0],
        [140, 162, 12, 4, 0],
        [48, 226, 14, 7, 0],
        [310, 226, 15, 7, 0],
        [250, 326, 16, 7, 0],
        [120, 324, 18, 7, 0]
    ].forEach(([x, y, w, h, k]) => slab(x, y, w, h, k, r() * 3));
    const grass = (n: number, y0: number, s: number) => {
        let d = "";
        for (let i = 0; i < n; i++) {
            const t = r() * 2 * PI;
            const x = 180 + cos(t) * 158 * s * (0.94 + r() * 0.14);
            const y = y0 + sin(t) * 84 * s * (0.94 + r() * 0.14);
            const h = 5 + r() * 8;
            const k = (r() - 0.5) * h;
            d += `M${round1(x)} ${round1(y)}Q${round1(x + k * 0.3)} ${round1(y - h * 0.6)} ${round1(x + k)} ${round1(y - h)}Q${round1(x + k * 0.4 + 1.4)} ${round1(y - h * 0.5)} ${round1(x + 2.2)} ${round1(y)}Z`;
        }
        return d;
    };
    return (
        `<svg width="360" height="400">` +
        path("g3", ragged(172, 100, 244, 44, 0.95)) +
        path("p1", tones.join("")) +
        group(
            "lit ju-pools",
            group("l1", path("q1", ragged(150, 80, 252, 40, 0.93))) +
                path("q1b", tones[0]) +
                path("q2", ragged(108, 56, 252, 34, 0.92)) +
                path("q2b", tones[1]) +
                group("l2 ju-in", path("q3", ragged(66, 33, 252, 26, 0.9))) +
                path("q3b", tones[2]) +
                path("q4", tones[3])
        ) +
        PRINTS.map(
            ([x, y, a], i) =>
                `<g class="ju-print" transform="translate(${x} ${y}) rotate(${a}) scale(${i % 2 ? -1.15 : 1.15} 1.15)">${path("wet", FOOT)}${path(
                    "wetlit",
                    softLine([
                        [-3.4, 4],
                        [-3.6, 7.6],
                        [-0.6, 9.6],
                        [2.4, 8],
                        [-0.4, 8.2],
                        [-2.4, 6.6]
                    ]) +
                        softLine([
                            [-3.6, -4.6],
                            [-4, -1.4],
                            [-2.6, 1.4],
                            [-2.8, -1.6]
                        ])
                )}</g>`
        ).join("") +
        path("m1", grass(46, 252, 1)) +
        group("lit", path("q3", grass(16, 250, 0.9))) +
        `</svg>`
    );
}

const resting = (h: string) => `<svg width="1" height="1">${h}</svg>`;

const buds = (l: Point[]) =>
    path(
        "bud",
        l
            .map(([x, y, s, a = 0]: Point) =>
                plain(spine(x - cos(a) * s * 0.45, y - sin(a) * s * 0.45, s * 1.1, a, 0.3, s * 0.28), seededRandom(9))
            )
            .join("")
    );

const LIANAS = [
    [
        [1030, -420],
        [1036, -300],
        [1026, -226]
    ],
    [
        [1072, -520],
        [1060, -400],
        [1066, -330]
    ],
    [
        [960, -560],
        [952, -470],
        [964, -392]
    ],
    [
        [836, -330],
        [830, -236]
    ],
    [
        [1112, -560],
        [1104, -450],
        [1112, -372]
    ],
    [
        [900, -560],
        [908, -480],
        [898, -404]
    ],
    [
        [812, -520],
        [818, -420],
        [808, -352]
    ]
];

const HEADFLOWERS = [
    [826, -150, 9, 2.4],
    [846, -166, 6.5, 1.9],
    [868, -150, 8.5, 1.4],
    [899, -172, 7, 1.7],
    [921, -152, 10, 1.2],
    [944, -146, 6.5, 0.6],
    [952, -128, 5, 0.5]
];

const CLIFFFLOWERS = [
    [1046, -146, 7, 1.9],
    [1072, -120, 5.4, 1.2],
    [1166, -70, 8, 2.2],
    [1184, -62, 6, 1.4],
    [1228, -178, 9, 1.6],
    [1270, -104, 9, 1.8],
    [1300, -100, 7, 1.2],
    [1400, -200, 11, 1.7],
    [1530, -90, 12, 1.5]
];

const TIMES = [
    { key: "heat", name: "Steam and low sun" },
    { key: "rain", name: "The warm rain" },
    { key: "bloom", name: "Night of the moonflowers" },
    { key: "witching", name: "The stone wakes" },
    { key: "moonbow", name: "The moonbow" }
];

/* ---------- water, rain, steam and fireflies are painted like the fire ---------- */
// flow: which way the water falls. wide: how much. rain, fly, steam: how much of it. lit: how much the water shines. glow: fireflies on or off
const AIR = [
    {
        flow: 0.8,
        wide: 0.78,
        rain: 0,
        fly: 0,
        steam: 1,
        c: ["#4f8f7c", "#8fbf98", "#d2dfae", "#fbf2c6"],
        mist: "#f4e6b0"
    },
    {
        flow: 1.25,
        wide: 1.3,
        rain: 1,
        fly: 0,
        steam: 0.3,
        c: ["#33716f", "#639f97", "#9fccc0", "#dcefe2"],
        mist: "#8fb8ad"
    },
    {
        flow: 0.75,
        wide: 0.8,
        rain: 0,
        fly: 1,
        steam: 0.25,
        c: ["#1c5562", "#37808a", "#77b3b4", "#d3ede0"],
        mist: "#3f7780"
    },
    {
        flow: -0.5,
        wide: 0.72,
        rain: 0,
        fly: 0,
        steam: 0.8,
        c: ["#123d47", "#23626a", "#4f9c97", "#b6f0d6"],
        mist: "#1f4e53"
    },
    {
        flow: 0.7,
        wide: 0.85,
        rain: 0,
        fly: 1,
        steam: 0.3,
        c: ["#24647a", "#4a94a2", "#97cbc8", "#f0f7e0"],
        mist: "#5b97a0"
    }
].map((a, i) => ({ ...a, high: +(i === 4), c: a.c.map(channels), mist: channels(a.mist) }));

function channels(h: string) {
    return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
}

const rgb = (c: Point) => `rgb(${c.map(v => round(v))})`;

const copy = (a: Air) => ({ ...a, c: a.c.map(c => [...c]), mist: [...a.mist] });

const addSmooth = (g: CanvasRenderingContext2D, p: Point[]) => {
    const n = p.length;
    const m = (a: Point, b: Point) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let q = m(p[n - 1], p[0]);
    g.moveTo(q[0], q[1]);
    for (let i = 0; i < n; i++) {
        q = m(p[i], p[(i + 1) % n]);
        g.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
    }
    g.closePath();
};

const gently = (u: number) => smoothstep(max(0, min(1, u)));

const fillShape = (g: CanvasRenderingContext2D, c: string, p: Point[]) => {
    g.fillStyle = c;
    g.beginPath();
    addSmooth(g, p);
    g.fill();
};

const clear = (g: CanvasRenderingContext2D) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 999, 999);
};

function paintBat(g: CanvasRenderingContext2D, x: number, y: number, s: number, ph: number, tilt: number) {
    const a = sin(ph);
    const q = cos(ph) * 0.3;
    g.save();
    g.translate(x, y - a * s * 2);
    g.rotate(tilt);
    g.beginPath();
    for (const k of [-1, 1]) {
        const X = (v: number) => k * v * s;
        const Y = (v: number) => v * s;
        g.moveTo(X(1), Y(-2));
        g.quadraticCurveTo(X(5), Y(-6 * a - 3), X(9), Y(-7 * a - 4));
        g.quadraticCurveTo(X(16), Y(-9 * a - 4), X(20), Y(-10 * a + 5 * q + 4));
        g.quadraticCurveTo(X(15), Y(-6 * a), X(14), Y(-5 * a + 5));
        g.quadraticCurveTo(X(10), Y(-4 * a), X(8.4), Y(-3 * a + 6));
        g.quadraticCurveTo(X(5), Y(1 - a), X(1), Y(6));
        g.closePath();
    }
    g.moveTo(0, -6 * s);
    g.quadraticCurveTo(3.4 * s, -4 * s, 2.4 * s, 1 * s);
    g.quadraticCurveTo(1.6 * s, 6 * s, 0, 7 * s);
    g.quadraticCurveTo(-1.6 * s, 6 * s, -2.4 * s, 1 * s);
    g.quadraticCurveTo(-3.4 * s, -4 * s, 0, -6 * s);
    g.moveTo(-2.4 * s, -4 * s);
    g.lineTo(-2.8 * s, -8 * s);
    g.lineTo(-0.4 * s, -5.6 * s);
    g.moveTo(2.4 * s, -4 * s);
    g.lineTo(2.8 * s, -8 * s);
    g.lineTo(0.4 * s, -5.6 * s);
    g.fill();
    g.restore();
}

const flyingFoxes =
    (n: number) =>
    (
        g: CanvasRenderingContext2D,
        u: number,
        t: number,
        X: (a: number) => number,
        Y: (a: number) => number,
        z: number
    ) => {
        g.fillStyle = "#081426";
        for (let i = 0; i < n; i++) {
            const q = u * 1.7 - i * 0.055 - (i % 3) * 0.03;
            if (q < 0 || q > 1) continue;
            const s = (0.62 + (i % 4) * 0.16) * z * (0.7 + q * 0.5);
            paintBat(
                g,
                X(1240 - q * 480),
                Y(-60 - sin(q * 2.6) * (70 + (i % 4) * 14) - (i % 3) * 15 + sin(t * 1.3 + i) * 4),
                s,
                t * (6.4 + (i % 3)) + i * 1.9,
                -0.25 + q * 0.3
            );
        }
    };

function paintParrot(g: CanvasRenderingContext2D, x: number, y: number, s: number, ph: number, a: number, c: string[]) {
    const f = sin(ph);
    const P2 = (p: Point[]) =>
        p.map(([u, v]: Point) => [x + (u * cos(a) - v * sin(a)) * s, y + (u * sin(a) + v * cos(a)) * s]);
    const wing = (o: number, k: number) => {
        const up = f * k;
        return [
            [4 + o, -1],
            [1 + o, -9 * up - 1],
            [-5 + o, -19 * up],
            [-10 + o, -22 * up + 1],
            [-9 + o, -14 * up + 2],
            [-8 + o, -7 * up + 2],
            [-6 + o, 1.6]
        ];
    };
    fillShape(g, c[3], P2(wing(2.4, 0.86)));
    fillShape(
        g,
        c[1],
        P2([
            [-7, 0],
            [-16, 0.6 + f],
            [-28, 2.4 + f * 2],
            [-34, 3.4 + f * 3],
            [-26, 4 + f * 2],
            [-14, 3],
            [-6, 2.6]
        ])
    );
    fillShape(
        g,
        c[0],
        P2([
            [13, -2.6],
            [9, -4.6],
            [4, -4],
            [-4, -2.6],
            [-11, 0],
            [-10, 2.6],
            [-2, 3.8],
            [6, 2.8],
            [11, 0.8]
        ])
    );
    fillShape(
        g,
        "#fbf0d8",
        P2([
            [12, -3],
            [9.4, -3.6],
            [9, -1.2],
            [11.4, -0.4]
        ])
    );
    fillShape(
        g,
        "#1c1a22",
        P2([
            [12.4, -3],
            [15.6, -1.8],
            [15.4, 1.4],
            [13.6, -0.2]
        ])
    );
    fillShape(g, c[0], P2(wing(0, 1)));
    fillShape(
        g,
        c[2],
        P2(wing(-1.4, 0.98).map(([u, v], i) => [u * (i > 2 ? 1 : 1) - (i < 2 ? 2 : 0), v * (i < 2 ? 0.5 : 1)]))
    );
    fillShape(g, c[1], P2(wing(-3.6, 0.98).map(([u, v], i) => [u, i < 2 ? v * 0.3 : v * 0.98])));
}

const MACAWS = [
    ["#d8432f", "#2c6fa8", "#f2b13e", "#9e2c2a"],
    ["#e9a02f", "#1f7f9c", "#2f9aa8", "#a8671f"],
    ["#c93a34", "#255f96", "#eaa636", "#8c2628"]
];

const paintParrots = (
    g: CanvasRenderingContext2D,
    u: number,
    t: number,
    X: (x: number) => number,
    Y: (x: number) => number,
    z: number
) =>
    MACAWS.forEach((c, i) => {
        const q = u * 1.28 - i * 0.13;
        if (q < 0 || q > 1) return;
        const pt = (v: number) => [
            X(1236 - v * 470),
            Y(-34 - sin(v * 2.9) * (92 - i * 16) - i * 10 + sin(v * 15 + i) * 3)
        ];
        const [x, y] = pt(q);
        const [x2, y2] = pt(q + 0.01);
        const a = Math.atan2(y2 - y, x2 - x);
        g.save();
        g.translate(x, y);
        g.scale(1, -1);
        paintParrot(g, 0, 0, (1.3 + i * 0.08) * z, -t * 9 - i * 2, -a, c);
        g.restore();
    });

/** the whale that the fireflies know from somewhere: points on its outline, its tail and one eye */
const WHALE = (() => {
    const p = [];
    for (let i = 0; i < 20; i++) {
        const u = i / 19;
        p.push([-62 + 118 * u, -21 * Math.pow(sin(PI * min(1, 0.16 + u * 0.84)), 0.8) * (1 - u * 0.35)]);
    }
    for (let i = 0; i < 15; i++) {
        const u = i / 14;
        p.push([-60 + 108 * u, 15 * Math.pow(sin(PI * min(1, 0.1 + u * 0.86)), 0.7)]);
    }
    p.push(
        [64, -8],
        [72, -15],
        [80, -20],
        [70, -3],
        [79, 2],
        [86, 5],
        [84, -21],
        [-42, -3],
        [-24, 17],
        [-17, 25],
        [-10, 30],
        [-6, 22],
        [-56, 4],
        [-46, 7],
        [-36, 8],
        [-34, -34],
        [-39, -43],
        [-47, -47],
        [-29, -44],
        [-22, -47]
    );
    return p;
})();

/** the outline of something long: points x, y, half width */
const ribbon = (p: Point[]) => {
    const L: Point[] = [];
    const Q: Point[] = [];
    p.forEach(([x, y, w]: Point, i) => {
        const a = p[max(0, i - 1)];
        const b = p[min(p.length - 1, i + 1)];
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const l = hypot(dx, dy) || 1;
        L.push([x - (dy / l) * w, y + (dx / l) * w]);
        Q.unshift([x + (dy / l) * w, y - (dx / l) * w]);
    });
    return [...L, ...Q];
};

/** elbow or knee between two points. k: to which side it bends */
const bend = ([x, y]: Point, [u, v]: Point, a: number, b: number, k: number) => {
    const d = min(a + b - 0.1, hypot(u - x, v - y));
    const q = Math.atan2(v - y, u - x) + k * Math.acos(max(-1, min(1, (a * a + d * d - b * b) / (2 * a * d))));
    return [x + cos(q) * a, y + sin(q) * a];
};

const ROSES = (() => {
    const r = seededRandom(38);
    const p = [];
    for (let i = 0; i < 8; i++) {
        for (let j = 0; j < 2 + (i % 2); j++) {
            p.push([
                -40 + i * 9 + r() * 4,
                -37 + j * (i % 2 ? 7 : 9) + r() * 3 + (i % 2 ? 0 : 3),
                2 + r() * 1.1,
                r() * 6
            ]);
        }
    }
    return p;
})();

/** one of the roots on his face is no root */
const SNAKE_PATH = (() => {
    const p = [
        [946, -196],
        [930, -166],
        [904, -142],
        [876, -130],
        [860, -112],
        [872, -92],
        [885, -66],
        [874, -42],
        [854, -22],
        [838, -2],
        [842, 24],
        [856, 50],
        [860, 84]
    ];
    const o = [[...p[0], 0]];
    for (let i = 0; i < p.length - 1; i++) {
        for (let j = 1; j < 7; j++) {
            const t = j / 6;
            const [a, b, c, d] = [p[max(0, i - 1)], p[i], p[i + 1], p[min(p.length - 1, i + 2)]];
            const q = (k: number) =>
                0.5 *
                (2 * b[k] +
                    (c[k] - a[k]) * t +
                    (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
                    (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
            const l = o[o.length - 1];
            o.push([q(0), q(1), l[2] + hypot(q(0) - l[0], q(1) - l[1])]);
        }
    }
    return o;
})();

const SNAKE_PATH_LENGTH = SNAKE_PATH[SNAKE_PATH.length - 1][2];

const along = (s: number) => {
    let i = 1;
    while (i < SNAKE_PATH.length - 1 && SNAKE_PATH[i][2] < s) {
        i++;
    }
    const a = SNAKE_PATH[i - 1];
    const b = SNAKE_PATH[i];
    const t = (s - a[2]) / (b[2] - a[2]);
    return [mix(a[0], b[0], t), mix(a[1], b[1], t)];
};

/** top: what keeps its colours, so it is not copied. data-pal: the colours of this part. data-wait: when it joins the change of time, in seconds */
const layer = (f: number, k: number, h: string, wait = 0, c = "", top = "") =>
    `<div class="layer ${c}" data-f="${f}"><div class="ju-z" data-pal="heat" data-wait="${wait}" style="--k:${k}px">${h}</div>${top ? `<div class="ju-z" style="--k:${k}px">${top}</div>` : ""}</div>`;

const part = (h: string, wait = 0) => `<div data-pal="heat" data-wait="${wait}">${h}</div>`;

const forelock = fig();

const sleeper = head();

export const createForest: CreateForest = kit => {
    const { world } = kit;
    const still = () => kit.still();
    const running = createRunning();

    /* ---------- the roof over the camp and the big leaves at the edges of the screen ---------- */
    let swayNo = 0;

    /** its own picture, so that only the graphics chip has to move it. Neighbours follow each other like in a gust */
    const sway = (h: string, x: number, y: number, deg = 2, more = "") => {
        const i = swayNo++;
        return `<div class="ju-sw" style="transform-origin:${round1(x)}px ${round1(y)}px;--a:${deg * (i % 2 ? 1 : 0.8)}deg;--t:${round1(6.5 + ((i * 1.7) % 3.1))}s;--n:${round1(-(x % 400) / 90 - i * 0.4)}s"><svg class="ju-drum" width="1" height="1" style="transform-origin:${round1(x)}px ${round1(y)}px">${h}</svg>${more}</div>`;
    };

    function roofArt() {
        const r = seededRandom(77);
        const N = ["n1", "n2", "n3"];
        const M = ["n0", "n1", "n2"];
        const tips = [];
        let s = "";
        for (let x = 330; x < 1690; x += 15) {
            tips.push([x + r() * 9, 34 + 12 * sin(x * 0.031) + 8 * sin(x * 0.083)]);
        }
        const b = (x: number, y: number, L: number, a: number, bend: number, w: number, t = N, k1 = 1, k2 = 0.72) => {
            const h = leaf("banana", spine(x, y, L, a, bend, w, k1, k2), r, t);
            if (x > 960 && x < 1200) {
                move += sway(h, x, y, 1.6);
            } else {
                s += h;
            }
        };
        let move = "";
        s = path(
            "n0",
            softLine([
                [300, -300, 1],
                [300, 40],
                [520, 30],
                [700, 46],
                [840, 38],
                [960, 46],
                [1080, 36],
                [1220, 48],
                [1400, 34],
                [1700, 44],
                [1700, -300, 1]
            ]) + fringe(r, tips, 34, 1, 0.34)
        );
        s += path(
            "n1",
            [820, 1186, 560, 1420]
                .map(x =>
                    [0.5, 0.95, 1.4, 1.85, 2.3, 2.75]
                        .map(a => plain(spine(x, 4, 62 + r() * 14, a + (r() - 0.5) * 0.2, (PI / 2 - a) * 0.4, 11), r))
                        .join("")
                )
                .join("")
        );
        const rows: [number, number, number, number, number, number, string[]?][] = [
            [1180, -52, 205, PI - 0.62, 0.1, 27, M],
            [800, -46, 170, 0.5, 0.5, 25, M],
            [1010, -60, 128, 1.95, -0.5, 26, M],
            [1090, -70, 185, 0.75, 0.5, 26, M],
            [1040, -66, 175, 0.72, 0.45, 27],
            [968, -60, 180, PI - 0.7, -0.45, 28],
            [600, -50, 190, 0.6, 0.3, 30],
            [700, -60, 180, 2.4, -0.4, 28, M],
            [450, -50, 200, 0.5, 0.6, 30],
            [560, -60, 170, 2.6, -0.5, 28],
            [1290, -50, 190, 2.5, -0.3, 30],
            [1330, -50, 180, 0.6, 0.5, 28, M],
            [1500, -56, 210, 2.6, -0.5, 30],
            [1560, -50, 180, 0.7, 0.4, 28]
        ];
        rows.forEach(([x, y, L, a, bend, w, t]) => b(x, y, L, a, bend, w, t));
        return (
            svgBox(s) +
            move +
            peeks([
                [846, 74, 3.6, 2],
                [1158, 86, 4],
                [620, 60, 5],
                [1390, 64, 5, 2]
            ])
        );
    }

    const cornerArt = (k: number) => {
        const r = seededRandom(k > 0 ? 12 : 31);
        const N = ["n1", "n2", "n3"];
        const M = ["n0", "n1", "n2"];
        let s = "";
        const l = (
            kind: LeafKind,
            x: number,
            y: number,
            len: number,
            a: number,
            b: number,
            w: number,
            k1 = 1,
            k2 = 1,
            t = N
        ) =>
            (s += (t === M ? resting : sway)(
                leaf(kind, spine(k * x, y, len, k > 0 ? a : PI - a, k * b, w, k > 0 ? k1 : k2, k > 0 ? k2 : k1), r, t),
                k * x,
                y,
                2.2
            ));
        if (k > 0) {
            l("banana", -40, 120, 150, -1.0, 0.9, 20, 1, 0.7, M);
            l("taro", -26, 150, 108, -0.2, 0.7, 44, 0.7, 1, M);
            l("monstera", -26, 96, 128, -0.62, 0.95, 60, 0.8, 1);
            l("taro", -30, 230, 110, -0.5, 0.5, 46, 1, 0.8);
        } else {
            l("banana", -40, 110, 160, -0.9, 1.2, 22, 0.7, 1, M);
            l("monstera", -30, 210, 132, -0.75, 0.7, 60, 1, 0.8, M);
            l("taro", -24, 100, 112, -0.3, 0.8, 46, 0.75, 1);
            l("taro", -40, 250, 118, -0.3, 0.5, 48, 1, 0.8);
        }
        return (
            s +
            (k > 0
                ? peeks([
                      [64, 168, 5],
                      [30, 250, 4, 2]
                  ])
                : peeks([
                      [-52, 196, 5, 2],
                      [-22, 128, 3.6]
                  ]))
        );
    };

    /* ---------- moonflowers: buds by day, they open in the dark ---------- */
    let flowerNo = 0;

    function flower(x: number, y: number, s: number, a = 0) {
        const r = seededRandom(900 + flowerNo++ * 7);
        const pt = (t: number, R: number) => [x + cos(t + a) * R * s, y + sin(t + a) * R * s * 0.9];
        const p = [];
        const st = [];
        for (let i = 0; i < 5; i++) {
            const t = (i / 5) * 2 * PI;
            p.push(pt(t - 0.42, 0.86), pt(t - 0.12, 1.05 + r() * 0.06), pt(t + 0.22, 1.02), pt(t + 0.56, 0.8));
            st.push([...pt(t, 0.92), 1], [...pt(t + 0.63, 0.2), 1]);
        }
        return turning(
            "petals" + (y < -315 ? " ju-hi" : ""),
            path("pe1", softLine(p, true, 0.2)) +
                path("pe2", softLine(st, true, 0.1)) +
                path("pe3", disc(x, y, s * 0.2, 5)),
            x,
            y,
            `--d:${round1(r() * 4)}s`
        );
    }

    const flowers = (l: Point[]) => l.map(([x, y, s, a]: Point) => flower(x, y, s, a)).join("");

    const lianas = () =>
        LIANAS.map((q, i) => {
            const h =
                path("b2", limb([[q[0][0] + 6, q[0][1] - 160], ...q].map(([x, y], j) => [x, y, 1.5 - j * 0.15]))) +
                path(
                    "m2",
                    q
                        .map(
                            ([x, y], j) =>
                                plain(spine(x, y - 14, 17, (i + j) % 2 ? 0.6 : 2.5, 0.3, 5), seededRandom(5)) +
                                plain(spine(x, y - 34, 15, (i + j) % 2 ? 2.4 : 0.7, 0.3, 4.5), seededRandom(6))
                        )
                        .join("")
                );
            const fl = q
                .map(([x, y], j) => [x, y + 3, 11 - j * 1.5 + (i % 3), PI / 2 + (j - 1) * 0.4])
                .filter(q => q[1] > -430);
            const all = h + buds(fl);
            return i < 3 ? sway(all, q[0][0], q[0][1] - 160, 1.1, flowers(fl)) : svgBox(all) + flowers(fl);
        }).join("");

    let shown: View | null = null;

    let airNow: Air | null = null;

    let airGoal = AIR[0];

    let fallen = 0;

    let fallSpeed = 1;

    let strands: Strand[] = [];

    let drops: Drop[] = [];

    let flies: Firefly[] = [];

    let horizon = 0;

    let frames = 0;

    const random = seededRandom(4711);

    function changeAir(now: Air, dt: number) {
        const k = min(1, dt * 0.75);
        for (const n of ["flow", "wide", "rain", "fly", "steam", "high"] as const) {
            now[n] += (airGoal[n] - now[n]) * min(1, dt * (n === "flow" ? 0.7 : 0.6));
        }
        now.c.forEach((c: Point, i) => c.forEach((v, j) => (c[j] = mix(v, airGoal.c[i][j], k))));
        now.mist.forEach((v, j) => (now.mist[j] = mix(v, airGoal.mist[j], k)));
    }

    /** zoomOnly: the window has the same size as before */
    function fitAir(W: View, zoomOnly = false) {
        if (!zoomOnly) {
            W.w = innerWidth;
            W.h = innerHeight;
            W.airK = min(1.5, W.fallK);
            W.air.canvas.width = W.w * W.airK;
            W.air.canvas.height = W.h * W.airK;
        }
        W.home = asksName();
        W.zoom = Number(getComputedStyle(world).getPropertyValue("--z")) || 1;
        if (!W.z || still()) {
            W.z = W.zoom;
        }
    }

    /** the fall: a wavy body, long tongues that run down in it (or up, in the witching hour), foam at its foot */
    function paintFall(W: View, now: Air, dt: number, t: number) {
        const g = W.fall;
        const H = FALL.bottom - FALL.top;
        const k = W.fallK;
        const X = 70;
        const half = FALL.w * now.wide * (0.86 + 0.04 * sin(t * 0.7));
        const v = now.flow * fallSpeed;
        fallen += dt * v;
        g.setTransform(k, 0, 0, k, 0, 0);
        g.clearRect(0, 0, 140, 400);
        const Y0 = 14;
        const side = (s: number, m: number) => {
            const p = [];
            for (let i = 0; i <= 9; i++) {
                const u = i / 9;
                p.push([
                    X +
                        s *
                            (half * m * (0.86 + 0.22 * u) +
                                2.6 * sin(u * 9 - fallen * 5 + s * 1.3) +
                                1.7 * sin(u * 17 - fallen * 8 + s)),
                    Y0 + u * H
                ]);
            }
            return p;
        };
        const body = (m: number) => {
            g.beginPath();
            const l = side(-1, m);
            const q = side(1, m).reverse();
            const p = [...l, ...q];
            g.moveTo(p[0][0], p[0][1]);
            for (let i = 1; i < p.length - 1; i++) {
                if (i === 9) {
                    g.lineTo(p[i][0], p[i][1]);
                } else {
                    g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
                }
            }
            g.closePath();
            g.fill();
        };
        g.fillStyle = rgb(now.c[0]);
        body(1);
        g.fillStyle = rgb(now.c[1]);
        body(0.74);
        for (let c = 0; c < 2; c++) {
            g.fillStyle = rgb(now.c[2 + c]);
            g.beginPath();
            for (const s of strands) {
                if (s.c !== c) continue;
                const q = (((s.p + fallen * s.v) % 1) + 1) % 1;
                const L = s.l * (0.6 + 0.5 * q);
                const y = Y0 - L + (H + L) * Math.pow(q, 1.25);
                const up = v < 0;
                const x = X + s.x * half * (0.84 + 0.2 * q) + 2 * sin(y * 0.05 - fallen * 4 + s.p * 9);
                const w = s.w * (0.8 + 0.3 * sin(t * 3 + s.p * 20));
                const a = up ? y + L : y;
                const b = up ? y : y + L;
                const m = mix(a, b, 0.72);
                const z = up ? -1 : 1;
                const bend = 2.4 * sin(y * 0.03 + s.p * 7);
                if (max(a, b) < Y0 - 10) continue;
                g.moveTo(x, a);
                g.quadraticCurveTo(x - w + bend, mix(a, b, 0.4), x - w, m);
                g.quadraticCurveTo(x - w, b, x, b + z * w * 0.4);
                g.quadraticCurveTo(x + w, b, x + w, m);
                g.quadraticCurveTo(x + w + bend, mix(a, b, 0.4), x, a);
            }
            g.fill();
        }
        // foam: heads of water that swell and fall together
        const f = max(0.25, 0.55 + now.wide * 0.5 - (v < 0 ? 0.45 : 0));
        [
            [1, 1],
            [0.66, 2],
            [0.36, 3]
        ].forEach(([m, c]) => {
            g.fillStyle = rgb(now.c[c]);
            g.beginPath();
            for (let i = 0; i < 7; i++) {
                const o = (i - 3) / 3;
                const R = (8 + 5 * abs(sin(t * (1.5 + i * 0.21) + i * 2.1))) * f * (1.15 - abs(o) * 0.4) * m;
                const x = X + o * half * 1.22;
                const y = Y0 + H + 3 - R * 0.35 * (v < 0 ? 1.8 : 1);
                g.moveTo(x + R, y);
                g.ellipse(x, y, R * 1.15, R * 0.82, 0, 0, 6.3);
            }
            g.fill();
        });
        if (v < 0.1) {
            g.fillStyle = rgb(now.c[3]);
            g.beginPath();
            for (let i = 0; i < 9; i++) {
                const q = (((i * 0.37 - fallen * (0.5 + (i % 3) * 0.14)) % 1) + 1) % 1;
                const x = X + sin(i * 2.4) * half * 1.5;
                const y = Y0 + H - q * 130;
                const R = 2.1 * (1 - q) + 0.5;
                g.moveTo(x, y + R * 2.6);
                g.quadraticCurveTo(x + R * 1.3, y, x, y - R);
                g.quadraticCurveTo(x - R * 1.3, y, x, y + R * 2.6);
            }
            g.fill();
        }
        if (W.copy) {
            W.copy.setTransform(1, 0, 0, 1, 0, 0);
            W.copy.clearRect(0, 0, 999, 999);
            W.copy.drawImage(g.canvas, 0, 0);
        }
    }

    /* small actors: a flock, the fireflies that find a shape, a cat of which one sees the spots */
    let actors: Act[] = [];

    const begin = (draw: Painter, ms: number, end?: () => void) => actors.push({ draw, end, ms: ms / 1000, a: 0 });

    let whaleShare = 0;

    /** a jaguar walks along the branch, looks at us and goes on into the leaves. a counts forward from his middle, b up from the branch */
    function paintJaguar(_: CanvasRenderingContext2D, u: number) {
        if (!shown || !airNow) return;
        const g = shown.cat;
        const S = 0.92;
        const x0 = mix(mix(1304, 1163, gently(u / 0.4)), 984, gently((u - 0.7) / 0.25));
        const st = (1304 - x0) / 34;
        const bob = sin(st * 12.6) * 0.7;
        const h = gently((u - 0.46) / 0.05) * (1 - gently((u - 0.68) / 0.05));
        const D = "#0a1520";
        const F = "#050c14";
        const rim = rgb(airNow.c[2]);
        g.setTransform(shown.fallK, 0, 0, shown.fallK, 0, 0);
        g.clearRect(0, 0, 230, 120);
        const pt = (a: number, b: number) => [x0 - a * S - 1036, branchTopAt(x0 - a * S * 0.6) + b * S + 206];
        const at = (p: Point[], o = 0, v = 0) => p.map(([a, b]: Point) => pt(a + o, b + v + bob));
        const foot = (a: number, p: number) => {
            const q = (st + p) % 1;
            const w = q < 0.65 ? 12 - (24 * q) / 0.65 : -12 + (24 * (q - 0.65)) / 0.35;
            return [a + w, q < 0.65 ? 0 : -7 * sin((PI * (q - 0.65)) / 0.35)];
        };
        const limbs = (c: string, p: number, hind = false) => {
            const [fx, fy] = foot(hind ? -30 : 20, p);
            const A = hind ? [-33, -29] : [19, -28];
            const K = hind ? [fx - 6, fy - 12] : [fx - 2, fy - 7];
            const E = bend(A, K, 14, hind ? 14 : 13, hind ? -1 : 1);
            fillShape(
                g,
                c,
                ribbon(
                    (hind
                        ? [
                              [A[0] - 1, A[1] - 6, 9],
                              [...A, 11],
                              [(A[0] + E[0]) / 2, (A[1] + E[1]) / 2, 9],
                              [...E, 6.4],
                              [...K, 3.5],
                              [fx - 1.6, fy - 4, 3.2],
                              [fx + 1, fy - 2.6, 2.8]
                          ]
                        : [
                              [A[0], A[1] - 6, 7],
                              [...A, 8.4],
                              [...E, 5.6],
                              [...K, 3.8],
                              [fx, fy - 3, 3.4]
                          ]
                    ).map(([a, b, w]) => [...pt(a, b), w * S])
                )
            );
            fillShape(
                g,
                c,
                [
                    [-4, -3],
                    [0, -5],
                    [5, -4],
                    [7.4, -1.6],
                    [6, 0.6],
                    [-2, 0.8],
                    [-4.6, -0.6]
                ].map(([a, b]) => pt(fx + a, fy + b))
            );
        };
        limbs(F, 0.5, true);
        limbs(F, 0.75);
        const sw = sin(u * 34);
        const tail = [
            [-42, -36, 3.6],
            [-53, -29, 3],
            [-62, -17, 2.8],
            [-71, -9, 2.7],
            [-80, -10 - sw * 2, 2.5],
            [-88, -17 - sw * 4, 2]
        ].map(([a, b, w]) => [...pt(a, b + bob), w * S]);
        fillShape(g, D, ribbon(tail));
        const body = [
            [-46, -34],
            [-42, -40],
            [-34, -43.5],
            [-20, -40.5],
            [-6, -38],
            [8, -39.5],
            [17, -44],
            [26, -42],
            [36, -40],
            [42, -34],
            [38, -26],
            [31, -19],
            [20, -14.5],
            [4, -15.5],
            [-14, -17.5],
            [-26, -20],
            [-38, -20],
            [-46, -26]
        ];
        fillShape(g, rim, at(body, 0.8, -1.5));
        fillShape(g, D, at(body));
        limbs(D, 0, true);
        limbs(D, 0.25);
        const hx = 47;
        const hy = -35 + h * -3;
        const q = h < 0.5 ? 1 - h * 0.9 : 0.55 + (h - 0.5) * 0.9;
        const head =
            h < 0.5
                ? [
                      [-12, -2],
                      [-10, -8],
                      [-7, -13.6],
                      [-3, -10],
                      [3, -8.8],
                      [8, -5.4],
                      [15, -2.2],
                      [16.4, 1.6],
                      [13, 5.4],
                      [5, 7.4],
                      [-5, 9],
                      [-13, 6]
                  ]
                : [
                      [-12, 0],
                      [-10.4, -6],
                      [-5, -9.6],
                      [0, -10.2],
                      [5, -9.6],
                      [10.4, -6],
                      [12, 0],
                      [9.4, 6],
                      [5, 10.4],
                      [0, 11.6],
                      [-5, 10.4],
                      [-9.4, 6]
                  ];
        const H = head.map(([a, b]) => [hx + a * q, hy + b]);
        if (h > 0.5) {
            for (const k of [-1, 1]) {
                const E = [
                    [-4, 2],
                    [-3.8, -2.4],
                    [0, -4.6],
                    [3.8, -2.4],
                    [4, 2],
                    [0, 4]
                ].map(([a, b]) => [hx + (k * 8.4 + a) * q, hy - 8.6 + b]);
                fillShape(g, rim, at(E, 0.7, -1.3));
                fillShape(g, D, at(E));
            }
        }
        fillShape(g, rim, at(H, 0.7, -1.3));
        fillShape(g, D, at(H));
        if (h > 0.5) {
            fillShape(
                g,
                "#2b2a2c",
                at(
                    [
                        [-5.4, 5],
                        [-2.4, 2.4],
                        [2.4, 2.4],
                        [5.4, 5],
                        [4, 9],
                        [0, 10.4],
                        [-4, 9]
                    ].map(([a, b]) => [hx + a * q, hy + b])
                )
            );
            fillShape(
                g,
                F,
                at(
                    [
                        [-2.4, 2.8],
                        [2.4, 2.8],
                        [0, 5.6]
                    ].map(([a, b]) => [hx + a * q, hy + b])
                )
            );
        }
        const dot = (a: number, b: number, r: number) => {
            const [x, y] = pt(a, b + bob);
            g.moveTo(x + r * S, y);
            g.ellipse(x, y, r * S, r * 0.84 * S, 0, 0, 6.3);
        };
        g.fillStyle = "#4a3221";
        g.beginPath();
        ROSES.forEach(([a, b, r]) => dot(a, b, r));
        g.fill();
        g.fillStyle = "#ab7f4a";
        g.beginPath();
        ROSES.forEach(([a, b, r, k]) => {
            for (let j = 0; j < 5; j++) {
                if (j !== floor(k) % 5) {
                    dot(a + cos(k + j * 1.26) * r * 1.2, b + sin(k + j * 1.26) * r * 1.05, 0.85);
                }
            }
        });
        tail.slice(2).forEach(([x, y]) => {
            g.moveTo(x + 1.3, y);
            g.arc(x, y, 1.3, 0, 6.3);
        });
        [
            [-36, -16],
            [-31, -13],
            [-40, -21],
            [17, -17],
            [22, -20],
            [19, -11],
            [hx - 6 * q, hy - 5],
            [hx, hy - 6.4],
            [hx + 5 * q, hy - 5]
        ].forEach(([a, b]) => dot(a, b, 1));
        g.fill();
        const e = (a: number, r: number) => {
            g.fillStyle = "#e4ef8e";
            g.beginPath();
            const [x, y] = pt(a, hy - 1 + bob);
            g.ellipse(x, y, r * S, 1.9 * S * (abs(u - 0.6) < 0.012 ? 0.1 : 1), 0, 0, 6.3);
            g.fill();
            g.fillStyle = "#07120f";
            g.beginPath();
            g.ellipse(x, y, 0.75, 1.6 * S, 0, 0, 6.3);
            g.fill();
        };
        if (h > 0.6) {
            e(hx - 5, 2.6);
            e(hx + 5, 2.6);
        } else if (h < 0.3) {
            e(hx + 6, 2);
        }
    }

    function paintSnake(_: CanvasRenderingContext2D, u: number, t: number) {
        if (!shown) return;
        const g = shown.snake;
        const LEN = 190;
        const stop = 122;
        const go =
            u < 0.4
                ? stop * gently(u / 0.4)
                : u < 0.62
                  ? stop
                  : mix(stop, SNAKE_PATH_LENGTH + LEN, Math.pow((u - 0.62) / 0.36, 1.5));
        const rest = gently((u - 0.36) / 0.06) * (1 - gently((u - 0.6) / 0.05));
        const off = ([x, y]: Point) => [x - 790, y + 206];
        g.setTransform(shown.fallK, 0, 0, shown.fallK, 0, 0);
        g.clearRect(0, 0, 180, 300);
        const p: Point[] = [];
        for (let s = max(40, go - LEN); s < min(go, SNAKE_PATH_LENGTH); s += 5) {
            const v = 1 - (go - s) / LEN;
            const [x, y] = along(s);
            p.push([
                ...off([x + sin(s * 0.09 - t * 1.4) * 1.6 * (1 - v), y]),
                6.6 * Math.pow(min(1, v * 1.9), 0.7) * (v > 0.9 ? 1 - (v - 0.9) * 3 : 1),
                s
            ]);
        }
        if (p.length < 3) return;
        const sh = (k: number, a: number, b: number) => p.map(([x, y, w]) => [x + a, y + b, w * k]);
        fillShape(g, "#0a1a17", ribbon(p.map(([x, y, w]) => [x + 0.6, y + 1.4, w + 1.6])));
        fillShape(g, "#3d6a3d", ribbon(p));
        fillShape(g, "#6f9a4c", ribbon(sh(0.42, -1.6, -1.6)));
        fillShape(g, "#b8743c", ribbon(sh(0.2, 3.4, 2.4)));
        for (const m of [1, 0.62]) {
            g.fillStyle = m === 1 ? "#132a1f" : "#d3ad4e";
            g.beginPath();
            for (let k = 0; k < LEN; k += 15) {
                const s = go - k - 16;
                if (s < 46 || s > SNAKE_PATH_LENGTH) continue;
                const [x, y] = off(along(s));
                const [a, b] = off(along(s + 1));
                const w = 5.2 * Math.pow(min(1, (1 - k / LEN) * 1.9), 0.7) * m;
                const q = Math.atan2(b - y, a - x);
                const P4 = [
                    [w * 1.25, 0],
                    [0, w],
                    [-w * 1.25, 0],
                    [0, -w]
                ].map(([i, j]) => [x + i * cos(q) - j * sin(q), y + i * sin(q) + j * cos(q)]);
                addSmooth(g, P4);
            }
            g.fill();
        }
        if (go > 40 && go < SNAKE_PATH_LENGTH) {
            const [x, y] = off(along(go));
            const [a, b] = off(along(go - 4));
            const q = Math.atan2(y - b, x - a) + sin(t * 1.7) * 0.22 * rest;
            const L = (l: Point[]) =>
                l.map(([i, j]: Point) => [x + (i * cos(q) - j * sin(q)) * 1.2, y + (i * sin(q) + j * cos(q)) * 1.2]);
            if (rest > 0.5 && sin(t * 5) > 0.1) {
                const [m, n, o, z] = L([
                    [9, 0],
                    [15, sin(t * 21) * 1.4],
                    [18.5, -2.2],
                    [18.5, 2.2]
                ]);
                g.strokeStyle = "#e0604a";
                g.lineWidth = 1.2;
                g.beginPath();
                g.moveTo(m[0], m[1]);
                g.lineTo(n[0], n[1]);
                g.lineTo(o[0], o[1]);
                g.moveTo(n[0], n[1]);
                g.lineTo(z[0], z[1]);
                g.stroke();
            }
            const H = [
                [-8, -4.4],
                [-2, -6.4],
                [4, -5.6],
                [9.4, -2.6],
                [10.6, 0],
                [9.4, 2.6],
                [4, 5.6],
                [-2, 6.4],
                [-8, 4.4]
            ];
            fillShape(g, "#0a1a17", L(H.map(([i, j]) => [i * 1.12, j * 1.18])));
            fillShape(g, "#4b7c45", L(H));
            fillShape(
                g,
                "#d3ad4e",
                L([
                    [-6, 0],
                    [-1, -2.6],
                    [5, 0],
                    [-1, 2.6]
                ])
            );
            for (const k of [-1, 1]) {
                fillShape(
                    g,
                    "#eaf59a",
                    L([
                        [2.4, k * 4.2],
                        [4.4, k * 5.6],
                        [6.4, k * 4],
                        [4.4, k * 3]
                    ])
                );
                fillShape(
                    g,
                    "#07120f",
                    L([
                        [3.8, k * 4.2],
                        [4.4, k * 5],
                        [5, k * 4.2],
                        [4.4, k * 3.4]
                    ])
                );
            }
        }
        // his eyes follow it
        if ((shown.gaze -= 0.034) < 0 || shown.gaze > 0.3) {
            shown.gaze = 0.2;
            const [x, y] = along(min(go, SNAKE_PATH_LENGTH));
            world.querySelectorAll<HTMLElement>(".ju-iris").forEach((e, i) => {
                const dx = x - [838, 917][i % 2];
                const dy = y - [-72, -67][i % 2];
                const l = hypot(dx, dy) || 1;
                e.style.transform = `translate(${round1((dx / l) * 9)}px, ${round1((dy / l) * 4.5)}px)`;
            });
        }
    }

    function paintAir(W: View, now: Air, dt: number, t: number) {
        const g = W.air;
        const k = W.airK;
        const w = W.w;
        const h = W.h;
        const z = W.z;
        g.setTransform(k, 0, 0, k, 0, 0);
        if (W.dirty) {
            g.clearRect(0, 0, w, h);
        }
        W.dirty = false;
        const m = /\((-?[\d.]+)[^,]*,\s*(-?[\d.]+)px/.exec(W.ground.style.transform);
        const H = m ? +m[2] : h * 0.3;
        const cx = w / 2 + (m ? +m[1] : 0);
        horizon = dt ? horizon + (H - horizon) * min(1, dt * 3.4) : H;
        const X = (x: number) => cx + (x - 1000) * z;
        const Y = (y: number) => horizon + y * z;
        actors = actors.filter(a => {
            a.a += dt;
            if (a.a >= a.ms) {
                if (a.end) {
                    a.end();
                }
                return false;
            }
            W.dirty = true;
            a.draw(g, a.a / a.ms, t, X, Y, z);
            g.globalAlpha = 1;
            return true;
        });
        if (now.steam > 0.04) {
            W.dirty = true;
            g.fillStyle = rgb(now.mist);
            for (let i = 0; i < 6; i++) {
                const x0 = X([836, 968, 1034, 1072, 1156, 1190][i]);
                const q = (t * (0.036 + (i % 3) * 0.008) + i * 0.37) % 1;
                const L = [];
                const R = [];
                const hh = (120 + (i % 3) * 36) * (0.45 + 0.6 * q) * z;
                const y0 = horizon + (38 - q * 100) * z;
                g.globalAlpha = 0.42 * min(1, now.steam) * sin(PI * q);
                for (let j = 0; j <= 11; j++) {
                    const u = j / 11;
                    const ww = (2.6 + 1.9 * sin(u * 9 - t * 1.2 + i)) * min(1, u * 5, (1 - u) * 3) * (1 + q) * z;
                    const xx = x0 + (sin(u * 7.4 - t * 0.9 + i * 2) * 7 * (0.2 + u) + q * 26 * u) * z;
                    L.push([xx - ww, y0 - u * hh]);
                    R.unshift([xx + ww, y0 - u * hh - 2]);
                }
                g.beginPath();
                addSmooth(g, [...L, ...R]);
                g.fill();
            }
            g.globalAlpha = 1;
        }
        if (now.rain > 0.03) {
            W.dirty = true;
            const n = floor(drops.length * now.rain * (0.72 + 0.28 * sin(t * 0.6)));
            const sl = 0.12 + 0.07 * sin(t * 0.43);
            for (let c = 0; c < 2; c++) {
                g.fillStyle = rgb(now.c[c ? 3 : 2]);
                g.globalAlpha = c ? 0.85 : 0.6;
                g.beginPath();
                for (let i = c; i < n; i += 2) {
                    const d = drops[i];
                    const y1 = horizon + (8 + d.z * 84) * z;
                    const q = (d.p + t * d.v) % 1;
                    const x = d.x * (w + 80) - 40;
                    const fall = min(1, q / 0.8);
                    const y = -40 + (y1 + 40) * fall;
                    const L = 22 + d.z * 40;
                    const r = 0.6 + d.z * 0.9;
                    if (fall < 1) {
                        const X = x - (y1 - y) * sl;
                        g.moveTo(X - L * sl, y - L);
                        g.lineTo(X + r, y - 2);
                        g.lineTo(X, y + r);
                        g.lineTo(X - r, y - 2);
                    } else {
                        const e = (q - 0.8) / 0.2;
                        const a = (3 + d.z * 5) * (0.4 + e);
                        const u = 1 - e;
                        for (const o of [-1, 0, 1]) {
                            g.moveTo(x + o * a * 0.4 - 0.8, y1);
                            g.lineTo(x + o * a, y1 - a * u * (o ? 0.9 : 1.5));
                            g.lineTo(x + o * a * 0.4 + 0.8, y1);
                        }
                    }
                }
                g.fill();
            }
            g.globalAlpha = 1;
        }
        if (now.fly > 0.03) {
            W.dirty = true;
            const beat = Math.pow(max(0, sin(t * 1.15)), 3);
            const wide = min(w / 2 / z, 620);
            for (let c = 0; c < 2; c++) {
                g.fillStyle = c ? "#f3ffae" : "#7fae5e";
                g.beginPath();
                for (let i = 0; i < flies.length; i++) {
                    const f = flies[i];
                    const on = min(1, max(0, now.fly * 1.6 - f.o * 0.6));
                    const w0 = WHALE[i % WHALE.length];
                    const fo = gently(whaleShare * 1.7 - (i % 9) * 0.08);
                    const x = mix(
                        cx + f.x * wide * z + sin(t * f.a + f.p) * 16 + sin(t * f.b + f.p * 2) * 9,
                        X(W.swim + w0[0] * 1.28),
                        fo
                    );
                    const y = mix(
                        horizon + mix(f.y, f.y2, now.high) * z + cos(t * f.b + f.p) * 12,
                        Y(-104 + w0[1] * 1.28 + sin(t * 1.5 - w0[0] * 0.035) * (3 + max(0, w0[0] + 20) * 0.1)),
                        fo
                    );
                    const b = mix(
                        on * mix(0.25 + 0.75 * max(0, sin(t * f.s + f.p)), beat, f.k),
                        0.86 + 0.14 * sin(t * 3 + i),
                        fo
                    );
                    const R = (c ? 1.55 : 3.4) * b * f.r;
                    if (R < 0.2) continue;
                    g.moveTo(x + R, y);
                    g.arc(x, y, R, 0, 6.3);
                }
                g.fill();
            }
        }
    }

    return {
        name: "The Sleeper in the rainforest",
        times: TIMES,
        back: () =>
            layer(0.35, 0, svgBox(skyArt()), 0, "", moon()) +
            layer(0.62, -4, svgBox(farForest()), 0.5) +
            layer(
                0.82,
                -8,
                svgBox(cliff() + heights()),
                0,
                "",
                moonbowArt() +
                    peeks([
                        [1176, -182, 3.4],
                        [1300, -56, 5],
                        [1420, -128, 5, 2],
                        [1530, -40, 5],
                        [1186, -28, 3, 2]
                    ])
            ) +
            layer(
                0.88,
                -12,
                svgBox(sleeperBody() + forelock.back + sleeper.under) +
                    sleeper.live +
                    `<canvas class="ju-snake"></canvas>` +
                    svgBox(sleeper.over + forelock.front + buds(HEADFLOWERS)) +
                    cupLeaf() +
                    lianas(),
                0,
                "",
                flowers(HEADFLOWERS) +
                    peeks([
                        [832, -170, 3.6],
                        [858, -186, 2.8, 2],
                        [946, -164, 3],
                        [700, -52, 5, 2],
                        [560, -90, 5],
                        [448, -132, 4]
                    ])
            ) +
            layer(
                0.95,
                -16,
                `<canvas class="ju-water"></canvas>` +
                    svgBox(cliffFront()) +
                    `<canvas class="ju-cat"></canvas>` +
                    svgBox(thicket() + buds(CLIFFFLOWERS)) +
                    svgBox(poolArt()) +
                    mists() +
                    glints(),
                0,
                "",
                flowers(CLIFFFLOWERS) +
                    peeks([
                        [1048, -128, 3.4],
                        [1068, -104, 2.8, 2],
                        [1246, -118, 5]
                    ]) +
                    peek(1060, -138, 3.8).replace("ju-peek", "ju-last")
            ) +
            layer(1, -22, svgBox(ground()), 0.9, "ju-near") +
            `<canvas class="ju-air"></canvas>`,
        floor: () => part(floorArt(), 0.9),
        fore: () =>
            `<div class="ju-roof">${part(roofArt())}</div><div class="ju-edge">${part(cornerArt(1))}</div><div class="ju-edge ju-r">${part(cornerArt(-1))}</div>`,
        enter() {
            const a = find<HTMLCanvasElement>(world, ".ju-water");
            const b = find<HTMLCanvasElement>(world, ".ju-air");
            const d = min(2, devicePixelRatio || 1);
            const small = (name: string, w: number, h: number) => {
                const c = find<HTMLCanvasElement>(world, ".ju-" + name);
                c.width = w * d;
                c.height = h * d;
                return context(c);
            };
            const view: View = {
                world,
                late: [],
                old: 0,
                d1: 0,
                d2: 0,
                gaze: 7,
                hit: 0,
                leaves: Array.from(world.querySelectorAll<HTMLElement>(".ju-roof .ju-drum")),
                swim: 1000,
                foxes: 14,
                fall: context(a),
                air: context(b),
                ground: find(world, ".ju-near"),
                fallK: d,
                dirty: true,
                snake: small("snake", 180, 300),
                cat: small("cat", 230, 120),
                copy: null,
                airK: 1,
                w: 0,
                h: 0,
                z: 0,
                zoom: 1,
                home: false,
                key: "",
                held: false
            };
            shown = view;
            a.width = 140 * d;
            a.height = 400 * d;
            fitAir(view);
            running.listen(window, "resize", () => fitAir(view));
            strands = Array.from({ length: 26 }, (_, i) => ({
                c: i % 3 ? 0 : 1,
                x: (random() * 2 - 1) * 0.8,
                p: random(),
                v: 0.42 + random() * 0.3,
                l: 34 + random() * 60,
                w: (i % 3 ? 2.6 : 1.5) + random() * 1.8
            }));
            drops = Array.from({ length: 110 }, () => ({
                x: random(),
                p: random(),
                z: random(),
                v: 0.95 + random() * 0.5
            }));
            flies = Array.from({ length: 60 }, () => ({
                x: random() * 2 - 1,
                y: -190 + random() * 250,
                y2: -520 + random() * 540,
                p: random() * 6,
                a: 0.2 + random() * 0.3,
                b: 0.35 + random() * 0.4,
                s: 1.4 + random(),
                k: 0.3 + random() * 0.6,
                r: 0.8 + random() * 0.6,
                o: random()
            }));
            airNow = null;
        },
        leave() {
            running.stop();
            world.querySelectorAll(".ju-old").forEach(e => e.remove());
            releaseCanvases(world);
            actors = [];
            shown = null;
        },
        /** The new colours are there at once, below a copy with the old ones that fades. So nothing has to be drawn again while it changes */
        time(i, jump) {
            airGoal = AIR[i];
            if (!shown) return;
            const view = shown;
            const key = TIMES[i].key;
            const parts = Array.from(world.querySelectorAll<HTMLElement>("[data-pal]:not(.ju-old)"));
            const hard = jump || !airNow || still();
            shown.gaze = 7;
            world.querySelectorAll(".ju-lid, .ju-iris").forEach(e => e.removeAttribute("style"));
            shown.late.forEach(id => clearTimeout(id));
            shown.late = [];
            shown.old = 0;
            shown.copy = null;
            world.querySelectorAll(".ju-old").forEach(e => e.remove());
            if (hard) {
                parts.forEach(e => (e.dataset["pal"] = key));
                airNow = copy(airGoal);
                actors = [];
                whaleShare = 0;
                fallSpeed = 1;
                clear(shown.snake);
                clear(shown.cat);
                void getComputedStyle(find<SVGElement>(world, ".ju-z path")).fill;
                shown.key = key;
                return;
            }
            const double = (e: HTMLElement) => {
                const c = e.cloneNode(true) as HTMLElement;
                const w = c.querySelector<HTMLCanvasElement>(".ju-water");
                const run = (x: Element) =>
                    x.getAnimations({ subtree: true }).filter(a => (a as CSSAnimation).animationName);
                c.classList.add("ju-old");
                e.after(c);
                view.old++;
                if (w) {
                    view.copy = context(w);
                    view.copy.drawImage(view.fall.canvas, 0, 0);
                }
                const A = run(e);
                run(c).forEach((a, n) => A[n] && (a.currentTime = A[n].currentTime));
                return c;
            };
            const fade = (e: HTMLElement, c: HTMLElement) => {
                e.dataset["pal"] = key;
                running.animate(c, [{ opacity: 1 }, { opacity: 0 }], {
                    duration: 4800,
                    easing: "ease-in-out",
                    fill: "forwards"
                }).onfinish = () => {
                    if (c.querySelector(".ju-water") && shown) {
                        shown.copy = null;
                    }
                    if (shown && c.isConnected) {
                        shown.old--;
                    }
                    c.remove();
                };
            };
            world.dataset["time"] = shown.key;
            const first = parts.filter(e => !Number(e.dataset["wait"])).map(e => ({ e, c: double(e) }));
            void getComputedStyle(first[0].c).opacity;
            world.dataset["time"] = shown.key = key;
            first.forEach(({ e, c }) => fade(e, c));
            parts
                .filter(e => Number(e.dataset["wait"]))
                .forEach(e =>
                    view.late.push(running.later(() => fade(e, double(e)), Number(e.dataset["wait"]) * 1000))
                );
            if (i === 1) {
                world
                    .querySelectorAll(".ju-roof [data-pal]")
                    .forEach(p =>
                        p
                            .querySelectorAll(".ju-drum")
                            .forEach((el, n) =>
                                running.animate(
                                    el,
                                    [
                                        { transform: "none" },
                                        { transform: `rotate(${n % 2 ? 9 : -8}deg)`, offset: 0.3 },
                                        { transform: `rotate(${n % 2 ? -4 : 5}deg)`, offset: 0.62 },
                                        { transform: "none" }
                                    ],
                                    { duration: 2600, delay: n * 130, easing: "ease-in-out" }
                                )
                            )
                    );
            }
            if (i === 2) {
                shown.foxes = 5;
            }
        },
        frame(dt, t) {
            if (!shown || !airNow) return;
            changeAir(airNow, dt);
            frames++;
            if (frames % 12 === 0 && asksName() !== shown.home) {
                fitAir(shown, true);
            }
            shown.z += (shown.zoom - shown.z) * min(1, dt * 3);
            if (dt && airGoal === AIR[3] && random() < dt * 1.6) {
                const l = world.querySelectorAll(".ju-peek");
                running.animate(
                    l[floor(random() * l.length)],
                    [{ transform: "scaleY(1)" }, { transform: "scaleY(0)" }, { transform: "scaleY(1)" }],
                    { duration: 240, delay: 0, composite: "replace" }
                );
            }
            if (dt && airGoal === AIR[3] && !shown.held && (shown.gaze -= dt) < 0) {
                const [x, y] = [
                    [0, 0],
                    [6, -1],
                    [-9, 1],
                    [4, 4],
                    [5, 3],
                    [-3, 2]
                ][floor(random() * 6)];
                const set = (c: string, v: string) =>
                    world.querySelectorAll<HTMLElement>(c).forEach(e => (e.style.transform = v));
                shown.gaze = 2.4 + random() * 3.4;
                if (random() < 0.4) {
                    set(".ju-lid", "scaleY(1)");
                    running.later(() => shown && set(".ju-lid", ""), 230);
                }
                set(".ju-iris", `translate(${x}px, ${y}px)`);
            }
            if (dt && airNow.rain > 0.4 && !shown.old && (shown.hit -= dt) < 0) {
                shown.hit = 0.12 + random() * 0.3;
                const l = shown.leaves[floor(random() * shown.leaves.length)];
                const a = (random() < 0.5 ? -1 : 1) * (1.4 + random() * 1.6);
                running.animate(
                    l,
                    [
                        { transform: "none" },
                        { transform: `rotate(${a}deg)`, offset: 0.16 },
                        { transform: `rotate(${-a * 0.5}deg)`, offset: 0.42 },
                        { transform: `rotate(${a * 0.2}deg)`, offset: 0.7 },
                        { transform: "none" }
                    ],
                    { duration: 620, easing: "ease-out" }
                );
            }
            if (dt && airNow.fly > 0.5 && (shown.foxes -= dt) < 0) {
                shown.foxes = 26;
                begin(flyingFoxes(11), 9000);
            }
            if (!dt) {
                paintFall(shown, airNow, 0, t);
                paintAir(shown, airNow, 0, t);
                return;
            }
            shown.d1 += dt;
            shown.d2 += dt;
            if (frames % 2) {
                paintFall(shown, airNow, shown.d1, t);
                shown.d1 = 0;
            } else if (frames % 4 === 0 || actors.length || airNow.rain > 0.03 || airNow.fly > 0.03) {
                paintAir(shown, airNow, shown.d2, t);
                shown.d2 = 0;
            }
        },
        moments: {
            "Three macaws": {
                ms: 7000,
                times: ["heat"],
                run() {
                    begin(paintParrots, 7000);
                }
            },
            "The leaf that had enough": {
                ms: 7000,
                times: ["rain"],
                run(w) {
                    const go = (c: string, k: Keyframe[], o: KeyframeAnimationOptions = {}) =>
                        running.animate(find(w, c), k, { duration: 7000, easing: "ease-in-out", ...o });
                    go(".ju-fill", [
                        { transform: "scale(0)" },
                        { transform: "scale(1)", offset: 0.5 },
                        { transform: "scale(1.05, .9)", offset: 0.56 },
                        { transform: "scale(.3, .5)", offset: 0.72 },
                        { transform: "scale(0)", offset: 0.8 },
                        { transform: "scale(0)" }
                    ]);
                    go(".ju-cup", [
                        { transform: "none" },
                        { transform: "rotate(5deg)", offset: 0.5 },
                        { transform: "rotate(13deg)", offset: 0.6 },
                        { transform: "rotate(11deg)", offset: 0.74 },
                        { transform: "rotate(-12deg)", offset: 0.82 },
                        { transform: "rotate(6deg)", offset: 0.89 },
                        { transform: "rotate(-3deg)", offset: 0.95 },
                        { transform: "none" }
                    ]);
                    go(".ju-stream", [
                        { opacity: 1, transform: "scaleY(0)" },
                        { opacity: 1, transform: "scaleY(0)", offset: 0.56 },
                        { opacity: 1, transform: "scaleY(1)", offset: 0.64 },
                        { opacity: 1, transform: "translateY(4px) scale(.8, 1)", offset: 0.73 },
                        { opacity: 1, transform: "translateY(100px) scale(.3, .1)", offset: 0.8 },
                        { opacity: 0, transform: "translateY(100px) scale(.3, 0)" }
                    ]);
                }
            },
            "The whale of light": {
                ms: 12000,
                times: ["bloom", "moonbow"],
                run() {
                    begin((_, u) => {
                        if (shown) {
                            shown.swim = 1096 - u * 210;
                        }
                        whaleShare = u < 0.75 ? gently(u / 0.22) : 1 - gently((u - 0.75) / 0.22);
                    }, 12000);
                }
            },
            "Spots in the dark": {
                ms: 12500,
                times: ["bloom", "rain"],
                run(w) {
                    begin(paintJaguar, 11600, () => shown && clear(shown.cat));
                    running.animate(
                        find(w, ".ju-last"),
                        [0, 0, 1, 1, 0.1, 1, 1, 0].map((v, i) => ({
                            transform: `scaleY(${v})`,
                            offset: [0, 0.85, 0.87, 0.93, 0.938, 0.946, 0.985, 1][i]
                        })),
                        12500
                    );
                }
            },
            "The root that moves": {
                ms: 12000,
                times: ["witching"],
                run() {
                    if (shown) {
                        shown.held = true;
                    }
                    begin(
                        (g, u, t) => {
                            paintSnake(g, u, t);
                            fallSpeed = 1 - gently((u - 0.3) / 0.1) * (1 - gently((u - 0.66) / 0.12));
                        },
                        11900,
                        () => {
                            if (shown) {
                                shown.held = false;
                                shown.gaze = 1;
                                clear(shown.snake);
                            }
                        }
                    );
                }
            },
            "Wet feet": {
                ms: 12000,
                times: ["witching", "bloom"],
                run(w) {
                    w.querySelectorAll(".ju-print").forEach((el, i) =>
                        running.animate(
                            el,
                            [
                                { opacity: 0 },
                                { opacity: 1, offset: 0.06 },
                                { opacity: 1, offset: 0.74 },
                                { opacity: 0 }
                            ],
                            { duration: 6400, delay: i * 380 + (i > 7 ? 1000 : 0), easing: "ease-out" }
                        )
                    );
                }
            }
        }
    };
};
