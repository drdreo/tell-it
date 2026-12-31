/* The Mirror Lake, far north. A granite island with two dead trees lies in a still lake. It is an old giant elk, asleep.
In the mirror hour only the water shows it. When the stories are read, it stands up and carries the northern lights in its antlers. */

import { Point, Random, clamp, mix, round1, seededRandom, smoothstep, softLine } from "./drawing";
import { CreateForest } from "./forest.types";
import { context, find, releaseCanvases, screenHead } from "./page";
import { createRunning } from "./running";
export { styles } from "./lake.styles";

/** A name from TONES, a colour, or five colours, one for each time of day */
type Tone = string | string[];
/** [path, tone] */
type Shape = [string, string];
interface Beast {
    body: Shape[];
    ears: Shape[];
    head: Shape[];
    rock: Shape[];
    eyes: string;
    back: string;
    rim: string;
}
type Painter = (g: CanvasRenderingContext2D, t: number) => void;

/** What happens in a story moment. t: seconds since it began */
interface Act {
    t: number;
    ms: number;
    sky?: Painter;
    water?: Painter;
    mist?: Painter;
    /** The elk in the water: 0 is there, 1 has dived */
    dive?(t: number): number;
    /** It keeps its eyes closed */
    shut?(t: number): boolean;
}

interface Ring {
    x: number;
    y: number;
    r: number;
    a: number;
    life: number;
}

/** A sheet of mist */
interface Sheet {
    x: number;
    y: number;
    w: number;
    h: number;
    v: number;
    p: number;
    on: number;
}

/** A band of the northern lights. me: it hangs in the antlers */
interface Band {
    me?: boolean;
    x0: number;
    x1: number;
    y: number;
    h: number;
    A: number;
    f: number;
    s: number;
    p: number;
    /** Four pairs of colours, from the outside to the middle */
    c: string[][];
}

interface SpruceOptions {
    step?: number;
    gaps?: number;
    skirt?: number;
    fine?: number;
    top?: number;
    fire?: number;
    from?: number;
}

interface LogOptions {
    bark?: string;
    mid?: string | null;
    lit?: string | null;
    rim?: string | null;
    cut?: string;
    ring?: string;
    edge?: string;
    /** -1: no cut face, 0: at the first end */
    end?: number;
    /** How much of the cut face can be seen */
    face?: number;
}

interface Surface {
    c: HTMLCanvasElement;
    g: CanvasRenderingContext2D;
    k: number;
    top: number;
    on?: boolean;
}

/** [the sky, the things at the shore] */
type Reflection = [HTMLCanvasElement, HTMLCanvasElement];

interface Canvases {
    water: Surface;
    sky: Surface;
    mist: Surface;
    now: Reflection;
    old: Reflection;
    bare?: Reflection;
}

const TIME_KEYS = ["gold", "dusk", "night", "mirror", "lights"];

const channels = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

const mixColors = (a: string, b: string, k: number) => {
    const p = channels(a);
    const q = channels(b);
    return (
        "#" +
        p
            .map((v, i) =>
                Math.round(v + (q[i] - v) * k)
                    .toString(16)
                    .padStart(2, "0")
            )
            .join("")
    );
};

/* ---------- tones: every colour exists five times, once for each time of day. Named ones are chosen by hand, the others are graded ---------- */
const SKY = [
    [
        "#173f4e",
        "#1a4654",
        "#1d4d5a",
        "#225762",
        "#2b666d",
        "#3f7a77",
        "#729a86",
        "#a3b189",
        "#d5c388",
        "#f1cd82",
        "#ffd88f",
        "#ffe7b4"
    ],
    [
        "#071820",
        "#0a1f2a",
        "#0b2631",
        "#0f303b",
        "#143e48",
        "#1f5058",
        "#4b5a5c",
        "#80605a",
        "#b56c58",
        "#dc8860",
        "#f0a869",
        "#f7c07f"
    ],
    [
        "#050f1c",
        "#071525",
        "#081a2c",
        "#0a2034",
        "#0c273c",
        "#0f2f45",
        "#12384e",
        "#164155",
        "#1b4a5b",
        "#225562",
        "#2b6067",
        "#356b6c"
    ],
    [
        "#040b0c",
        "#050e0f",
        "#061212",
        "#071716",
        "#091c1a",
        "#0b221f",
        "#0e2925",
        "#12312b",
        "#183b32",
        "#20463a",
        "#2a5343",
        "#37624c"
    ],
    [
        "#04121c",
        "#061826",
        "#082030",
        "#0a2838",
        "#0c303f",
        "#0f3a47",
        "#13444e",
        "#184f56",
        "#1f5c5e",
        "#286a66",
        "#33786d",
        "#3f8573"
    ]
];

const TONES: Record<string, string[]> = {
    m1: ["#6c9490", "#96605e", "#1a3d52", "#0f2925", "#17404f"],
    m1l: ["#d9b283", "#c67a63", "#25536a", "#143530", "#1f5a62"],
    m1s: ["#fff0cd", "#eeb08a", "#4f8394", "#1f4a3c", "#4aa88c"],
    m2a: ["#517f7e", "#6b4f5a", "#142f43", "#0b211f", "#123543"],
    m2b: ["#427170", "#54505c", "#102a3b", "#091c1b", "#0f2f3b"],
    m3: ["#336261", "#37515b", "#0d2533", "#081a18", "#0d2c36"],
    far: ["#275351", "#1d434d", "#0a1f2b", "#061513", "#0a2630"],
    cl: ["#c9c79b", "#3f5a62", "#0e2639", "#081716", "#0c2c3a"],
    cll: ["#fff0c4", "#d08465", "#143247", "#0d2420", "#134450"],
    mist: ["#c4d0a8", "#8d6a66", "#1f465a", "#1d4537", "#22605f"],
    mist2: ["#e6dfb4", "#b98470", "#2f5b6d", "#2f5f4a", "#368074"],
    g0: ["#a3b56b", "#2a585a", "#16394a", "#16352d", "#2b7566"],
    g1: ["#4f8266", "#17404a", "#0e2a3a", "#0b211f", "#11393f"],
    g2: ["#437660", "#143943", "#0c2534", "#0a1d1c", "#0f323a"],
    g3: ["#386a5a", "#11323b", "#0a202d", "#081918", "#0d2c34"],
    g4: ["#2d5c52", "#0f2b34", "#091c28", "#071615", "#0b262e"],
    g5: ["#214b47", "#0c242d", "#071823", "#061212", "#092028"],
    g6: ["#183d3d", "#0a1f28", "#06141d", "#051010", "#071b22"],
    ga: ["#5b8f66", "#1d4850", "#123447", "#0f2b26", "#1a4f50"],
    gb: ["#235048", "#0b222b", "#07161f", "#050f0f", "#081f26"],
    p3: ["#46735a", "#2b4540", "#1c3638", "#13251f", "#1b403e"],
    p3b: ["#3f6b54", "#24403d", "#182f33", "#10201b", "#183938"],
    p2: ["#62734f", "#5f4a38", "#584031", "#3d2c22", "#554435"],
    p2b: ["#6d7b52", "#6b5239", "#644834", "#473226", "#604c39"],
    p1b: ["#7d764c", "#81543a", "#7c4c33", "#613a27", "#7a5037"],
    p1: ["#94804f", "#9c6239", "#9c5c35", "#83482a", "#9a6038"],
    p1c: ["#a38a55", "#ad6e3f", "#ad683a", "#93522e", "#ab6c3e"],
    p0: ["#c0985b", "#d68c49", "#d9863f", "#c26a33", "#d68c49"],
    p0b: ["#cda668", "#e6a35a", "#ea9a4c", "#d47a3c", "#e6a35a"],
    c0: ["#3f7269", "#17404a", "#0d2a3b", "#0a1f1c", "#11383f"],
    c0l: ["#4a7f70", "#1f4f58", "#13374a", "#0f2b25", "#1d5553"],
    c1: ["#2f5f58", "#103039", "#0a2130", "#071816", "#0c2b34"],
    c1l: ["#3f7060", "#1a4751", "#103147", "#0c2621", "#1a5250"],
    c1w: ["#3f6a58", "#374241", "#2c3437", "#1f2521", "#2c4543"],
    c1b: ["#6c8259", "#6d4b3a", "#6b4634", "#4f3325", "#63503c"],
    c2: ["#214b48", "#0b242d", "#071924", "#051211", "#08212a"],
    c2l: ["#315e56", "#163c46", "#0d2a3d", "#0a201c", "#174c4a"],
    c2w: ["#3d6451", "#4a433f", "#3f3834", "#2d2923", "#3c4a42"],
    c2b: ["#7d8655", "#94593a", "#935433", "#6b3d26", "#8a6340"],
    e0: ["#4d6f6c", "#22434c", "#0f2a39", "#0a1d1b", "#184c55"],
    e1: ["#6f9084", "#34595f", "#1d4658", "#0f2926", "#2a7074"],
    e2: ["#9fb594", "#4d7472", "#225060", "#173832", "#2b7a72"],
    e3: ["#33524f", "#17323b", "#0a1f2c", "#071514", "#0a232c"],
    moss: ["#6f9a58", "#2f6257", "#2b5b69", "#10302a", "#2f9a7c"],
    bone: ["#8f8f7c", "#55676a", "#6b98a8", "#16332d", "#4fae92"],
    eye: ["#ffe7a0", "#ffcf72", "#ffdf9a", "#c9f2b8", "#eaffd0"],
    star0: ["#7fa3a4", "#7fa3a4", "#7d9fb4", "#6f8f80", "#8fc0b4"],
    way0: ["#0e2a35", "#0e2a35", "#10344f", "#0a1a19", "#0d3343"],
    way1: ["#123440", "#123440", "#1f4f6b", "#0d211f", "#124251"],
    way2: ["#123440", "#123440", "#3a6a82", "#0d211f", "#1a5260"],
    way3: ["#0e2a35", "#0e2a35", "#0d2b44", "#0a1a19", "#0c2f3f"],
    day: ["#c3c871", "#2a585a", "#16394a", "#16352d", "#2b7566"],
    shade: ["#1f4a45", "#142a30", "#081823", "#040d0c", "#081f26"],
    shadow: ["#25504a", "#0a1d25", "#05121b", "#030a09", "#06181f"]
};

const warm = (c: string) => {
    const [r, , b] = channels(c);
    return r > 74 && r > b * 1.42;
};

const grade = (c: string) => {
    const [r, g, b] = channels(c);
    const l = (r * 3 + g * 6 + b) / 10;
    return warm(c)
        ? [
              mixColors(mixColors(c, "#8b9a7a", 0.46), "#dfe0b0", l > 170 ? 0.12 : 0),
              c,
              mixColors(c, "#5a2412", 0.06),
              mixColors(c, "#2a1712", 0.3),
              mixColors(c, "#2f5a50", 0.08)
          ]
        : [
              mixColors(c, "#7da690", l < 42 ? 0.25 : 0.4),
              c,
              mixColors(c, "#04142a", 0.36),
              mixColors(c, "#04100e", 0.55),
              mixColors(c, "#0a4a48", 0.2)
          ];
};

/** a soft line through points; a point with a third value is a corner */

/** a torn, rocky line between points that are set by hand */
function crag(p: Point[], r: Random, rough = 0.16, depth = 3) {
    for (let k = 0; k < depth; k++) {
        p = p.flatMap((a: Point, i) => {
            const b = p[i + 1];
            if (!b) return [a];
            const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
            return l < 7
                ? [a]
                : [a, [a[0] + (b[0] - a[0]) * (0.38 + r() * 0.24), (a[1] + b[1]) / 2 + (r() - 0.5) * l * rough]];
        });
    }
    return p;
}

const jaggedLine = (p: Point[]) => p.map((q: Point, i) => (i ? "L" : "M") + round1(q[0]) + " " + round1(q[1])).join("");

const closedAt = (p: Point[], y: number) => `${jaggedLine(p)}V${y}H${round1(p[0][0])}Z`;

/** a long flat stroke of the brush */
const brushStroke = (r: Random, x: number, y: number, w: number, h: number) =>
    `M${round1(x - w / 2)} ${round1(y)}Q${round1(x - w * (0.1 + r() * 0.2))} ${round1(y - h * (0.7 + r() * 0.5))} ${round1(x + w * (0.1 + r() * 0.15))} ${round1(y - h * 0.5)}T${round1(x + w / 2)} ${round1(y + h * (r() - 0.5))}Q${round1(x + w * 0.2)} ${round1(y + h * (0.4 + r() * 0.4))} ${round1(x - w * 0.12)} ${round1(y + h * 0.5)}T${round1(x - w / 2)} ${round1(y)}Z`;

/** the hand-cut edge of a colour band, with loose strokes along it */
function colourBand(r: Random, y: number, bottom: number, amp = 7, from = 0, to = 2000, strokes = 26, sh = 3) {
    const p = [];
    for (let x = from - 40; x < to + 120; x += 50 + r() * 130) {
        p.push([x, y + (r() - 0.5) * 2 * amp, r() < 0.25 ? 1 : 0]);
    }
    let d = softLine([
        [from - 60, bottom, 1],
        ...p.map((q, i) => (i && i < p.length - 1 ? q : [...q.slice(0, 2), 1])),
        [to + 160, bottom, 1]
    ]);
    for (let i = 0; i < strokes; i++) {
        d += brushStroke(
            r,
            from + r() * (to - from),
            y - amp * 0.4 - r() * r() * amp * 2.6,
            24 + r() * 120,
            sh * (0.5 + r())
        );
    }
    return d;
}

/** grass always grows up, so one line works for lit tips behind the light and for dark blades in front of it */
function blades(r: Random, x: number, y: number, n: number, h: number, w = 1.5, wind = 0.12): [string, number] {
    let d = "";
    let at = x;
    for (let i = 0; i < n; i++) {
        const l = h * (0.45 + r() * 0.75);
        const lean = (r() - 0.5 + wind) * l * 0.75;
        const b = w * (0.7 + r() * 0.7);
        d += `L${round1(at)} ${round1(y)}Q${round1(at + lean * 0.2)} ${round1(y - l * 0.6)} ${round1(at + lean)} ${round1(y - l)}Q${round1(at + lean * 0.35 + b)} ${round1(y - l * 0.5)} ${round1(at + b)} ${round1(y)}`;
        at += b * (0.6 + r() * 0.8);
    }
    return [d, at];
}

function grassLine(r: Random, from: number, to: number, y: (a: number) => number, h: number, gap = 26, w = 1.5) {
    let x = from;
    let d = "";
    while (x < to) {
        const n = r() < 0.3 ? 1 : 2 + Math.floor(r() * 5);
        const g = blades(r, x, y(x), n, h * (0.5 + r() * 0.7), w);
        d += g[0];
        x = g[1] + gap * (0.15 + r() * r() * 2.4);
        d += `L${round1(x)} ${round1(y(x))}`;
    }
    return d;
}

const tuft = (r: Random, x: number, y: number, n: number, h: number, w = 1.6) => {
    let d = "";
    for (let i = 0; i < n; i++) {
        const u = n > 1 ? i / (n - 1) - 0.5 : (r() - 0.5) * 0.4;
        const l = h * (0.5 + r() * 0.65) * (1 - Math.abs(u) * 0.5);
        const b = x + u * n * w * 0.55;
        const e = u * l * 1.25 + (r() - 0.4) * l * 0.35;
        const k = w * (0.4 + r() * 0.3);
        d += `M${round1(b - k)} ${round1(y + 0.6)}Q${round1(b - k + e * 0.15)} ${round1(y - l * 0.6)} ${round1(b + e)} ${round1(y - l)}Q${round1(b + k + e * 0.45)} ${round1(y - l * 0.45)} ${round1(b + k)} ${round1(y + 0.8)}Z`;
    }
    return d;
};

/** a pool of light with a ragged grassy edge */
function lightPool(r: Random, rx: number, ry: number, h: number, clumps: number) {
    const N = 40;
    const ph = [r() * 6, r() * 6, r() * 6];
    const at = (a: number) => {
        const k =
            1 +
            0.06 * Math.sin(a * 2 + ph[0]) +
            0.07 * Math.sin(a * 3 + ph[1]) +
            0.04 * Math.sin(a * 5 + ph[0] * 2) +
            0.035 * Math.sin(a * 8 + ph[2]) +
            0.015 * Math.sin(a * 19 + ph[1]);
        return [180 + Math.cos(a) * rx * k, 246 + Math.sin(a) * ry * k];
    };
    let d = "";
    let first = 1;
    for (let i = 0; i < N * 3; i++) {
        const a = Math.PI + (i / (N * 3)) * Math.PI * 2;
        const q = at(a);
        const up = Math.sin(a) < 0;
        d += (first ? "M" : "L") + round1(q[0]) + " " + round1(q[1]);
        first = 0;
        if (r() < clumps && Math.abs(Math.cos(a)) < 0.996) {
            const n = 2 + Math.floor(r() * 4);
            const dir = up ? 1 : -1;
            for (let j = 0; j < n; j++) {
                const l = h * (0.4 + r() * 0.8);
                const le = (r() - 0.42) * l * 0.7;
                const x = q[0] + dir * j * 1.7;
                const y = q[1];
                d += `L${round1(x)} ${round1(y)}Q${round1(x + le * 0.2)} ${round1(y - l * 0.6)} ${round1(x + le)} ${round1(y - l)}Q${round1(x + le * 0.4 + dir)} ${round1(y - l * 0.5)} ${round1(x + dir * 1.4)} ${round1(y)}`;
            }
        }
    }
    return d + "Z";
}

/** one hanging bough. Call it with the part to draw: from u0 to the tip, needles k times as long */
function hangingBough(r: Random, x: number, y: number, L: number, s: number, dr: number, fine = 7) {
    const th = 1 + L * 0.07;
    const m = Math.max(2, Math.round(L / fine));
    const v = Array.from({ length: m + 1 }, () => [0.45 + r() * 0.95, r() - 0.4]);
    const q = (u: number) => [
        x + s * L * u,
        y + dr * (u * u * 0.85 + u * 0.15) - Math.sin(u * 3.1) * L * 0.06 - (u > 0.82 ? (u - 0.82) * L * 0.32 : 0)
    ];
    const draw = (u0 = 0, k = 1) => {
        const a = q(u0);
        const b = q((1 + u0) / 2);
        const c = q(1);
        let d = `M${round1(a[0])} ${round1(a[1] - (u0 ? 0 : th))}Q${round1(b[0])} ${round1(b[1] - th * (u0 ? 0.6 : 1.6))} ${round1(c[0])} ${round1(c[1])}`;
        for (let j = 1; j <= m; j++) {
            const u1 = 1 - (j - 0.5) / m;
            const u2 = Math.max(u0, 1 - j / m);
            if (u1 < u0) break;
            const p = q(u1);
            const e = q(u2);
            const h = (L * 0.12 + fine * 0.34) * v[j][0] * k * (0.75 + 0.85 * Math.sin(Math.min(1, u1 + 0.12) * 3));
            d += `Q${round1(p[0] + s * fine * 0.3)} ${round1(p[1] + h * 0.45)} ${round1(p[0] + s * v[j][1] * 2)} ${round1(p[1] + h + 1)}Q${round1(e[0] + s * fine * 0.22)} ${round1(e[1] + h * 0.5)} ${round1(e[0])} ${round1(e[1] + th * 0.7 * k)}`;
        }
        return d + "Z";
    };
    draw.q = q;
    draw.th = th;
    return draw;
}

/** spruce: hanging boughs of different length, some are missing. Gives [right, left, sky light on top, fire light, bright fire light] */
function spruce(r: Random, x: number, y: number, h: number, w: number, o: SpruceOptions = {}) {
    const n = Math.round(h / (o.step || 11));
    const from = o.from ?? Infinity;
    const lean = (r() - 0.5) * h * 0.035;
    const tw = h * 0.012 + 0.8;
    const out = [
        `M${round1(x + tw)} ${round1(y + 2)}Q${round1(x + tw * 0.6 + lean * 0.4)} ${round1(y - h * 0.5)} ${round1(x + lean + 0.5)} ${round1(y - h)}L${round1(x + lean - 0.4)} ${round1(y - h)}Q${round1(x - tw * 0.6 + lean * 0.4)} ${round1(y - h * 0.5)} ${round1(x - tw)} ${round1(y + 2)}Z`,
        "",
        "",
        "",
        ""
    ];
    for (let i = 0; i < n; i++) {
        for (const s of r() < 0.5 ? [-1, 1] : [1, -1]) {
            const t = (i + 0.15 + r() * 0.6) / n;
            if (t > 0.16 && r() < (o.gaps ?? 0.1)) continue;
            const L = Math.max(
                2,
                w *
                    (0.07 + 0.93 * Math.pow(t, 0.8)) *
                    (0.5 + r() * r() * 0.75) *
                    (t > 0.9 ? 0.74 : 1) *
                    (1 + 0.16 * Math.sin(t * 9 + lean))
            );
            const b = hangingBough(
                r,
                x + lean * (1 - t) * (1 - t),
                y - h + h * (o.skirt || 0.92) * t,
                L,
                s,
                L * (0.2 + 0.42 * t + r() * 0.2),
                o.fine
            );
            const q = b.q;
            out[s > 0 ? 0 : 1] += b();
            const A = q(0.2 + r() * 0.2);
            const B = q(0.78 + r() * 0.2);
            const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - b.th];
            if (L > 7 && r() < (o.top ?? 0.5)) {
                out[2] += `M${round1(A[0])} ${round1(A[1] - b.th * 0.8)}Q${round1(M[0])} ${round1(M[1] - b.th * 0.7)} ${round1(B[0])} ${round1(B[1] - b.th * 0.3)}Q${round1(M[0])} ${round1(M[1] + b.th * 0.8)} ${round1(A[0])} ${round1(A[1] - b.th * 0.8)}Z`;
            }
            if (o.fire === s && t > from && L > 9 && r() < 0.35 + (t - from) * 2) {
                out[3] += b(0.42 + r() * 0.2, 0.62);
                if (t > from + 0.16 && r() < 0.7) {
                    out[4] += b(0.74 + r() * 0.1, 0.36);
                }
            }
        }
    }
    return out;
}

/** a far tree is only a small silhouette, but never the same */
function farTree(r: Random, x: number, y: number, h: number) {
    const w = h * (0.15 + r() * 0.12);
    const n = 3 + Math.floor(h / 9);
    const le = (r() - 0.5) * h * 0.08;
    const top = `${round1(x + le)} ${round1(y - h)}`;
    const half = (s: number) => {
        const q = [];
        for (let i = 1; i <= n; i++) {
            const t = i / n;
            const yy = y - h + h * 0.94 * t;
            const l = w * t * (0.6 + r() * 0.6) * s;
            const c = x + le * (1 - t);
            q.push([
                `${round1(c + l * 0.4)} ${round1(yy - h * 0.06)}`,
                `${round1(c + l)} ${round1(yy + h * 0.02)}`,
                `${round1(c + l * 0.42)} ${round1(yy - h * 0.01)}`
            ]);
        }
        return q;
    };
    const R = half(1);
    const L = half(-1);
    return `M${top}${R.map(q => `Q${q[0]} ${q[1]}L${q[2]}`).join("")}L${round1(x + 1)} ${round1(y - h * 0.04)}V${round1(y + 1)}H${round1(x - 1)}V${round1(y - h * 0.04)}${L.map(
        (q, i) => `L${q[2]}L${q[1]}Q${q[0]} ${i ? L[i - 1][2] : top}`
    )
        .reverse()
        .join("")}Z`;
}

const woods = (r: Random, from: number, to: number, y: (a: number) => number, lo: number, hi: number, step: number) => {
    let d = "";
    for (let x = from; x < to; x += step * (0.3 + r() * r() * 3)) {
        d +=
            r() < 0.16
                ? bush(r, x, y(x) + 1, lo * (0.7 + r() * 0.7), lo * 0.8)
                : farTree(r, x, y(x), lo + (hi - lo) * r() * r() + r() * lo * 0.4);
    }
    return d;
};

/** leaves in clumps: a bush or the crown of a leaf tree */
function bush(r: Random, x: number, y: number, w: number, h: number) {
    const n = 6 + Math.floor(w / 9);
    const p = [[x - w, y, 1]];
    for (let i = 0; i <= n; i++) {
        const a = Math.PI * (1 - i / n);
        const k = 0.78 + r() * 0.34;
        p.push([x + Math.cos(a) * w * k, y - Math.sin(a) * h * k, r() < 0.4 ? 1 : 0]);
        if (i < n) {
            const b = a - (Math.PI / n) * 0.55;
            p.push([x + Math.cos(b) * w * k * 0.84, y - Math.sin(b) * h * k * 0.82, 1]);
        }
    }
    p.push([x + w, y, 1]);
    return softLine(p, true, 0.22);
}

/** a bare tree, each branch gets thinner */
function bareTree(r: Random, x: number, y: number, a: number, l: number, w: number, n = 5) {
    let d = "";
    const go = (x: number, y: number, a: number, l: number, w: number, k: number) => {
        const b = a + (r() - 0.5) * 0.5;
        const mx = x + Math.cos(a) * l * 0.5;
        const my = y + Math.sin(a) * l * 0.5;
        const ex = mx + Math.cos(b) * l * 0.5;
        const ey = my + Math.sin(b) * l * 0.5;
        const nx = -Math.sin(a);
        const ny = Math.cos(a);
        const w2 = w * 0.62;
        d += `M${round1(x + nx * w)} ${round1(y + ny * w)}Q${round1(mx + nx * w * 0.8)} ${round1(my + ny * w * 0.8)} ${round1(ex + nx * w2)} ${round1(ey + ny * w2)}L${round1(ex - nx * w2)} ${round1(ey - ny * w2)}Q${round1(mx - nx * w * 0.8)} ${round1(my - ny * w * 0.8)} ${round1(x - nx * w)} ${round1(y - ny * w)}Z`;
        if (k <= 0 || w2 < 0.25) return;
        const m = k > n - 2 ? 1 : 2;
        go(ex, ey, b + (r() - 0.5) * 0.45, l * (0.72 + r() * 0.2), w2, k - 1);
        for (let i = 0; i < m; i++) {
            if (r() < 0.85) {
                const s = r() < 0.5 ? -1 : 1;
                go(
                    mx + (ex - mx) * r(),
                    my + (ey - my) * r(),
                    b + s * (0.55 + r() * 0.6),
                    l * (0.45 + r() * 0.35),
                    w2 * 0.6,
                    k - 2
                );
            }
        }
    };
    go(x, y, a, l, w, n);
    return d;
}

/** fern: arched fronds with leaflets that get smaller */
function fern(r: Random, x: number, y: number, s: number, n = 7) {
    let d = "";
    for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + ((i + 0.5) / n - 0.5) * 2.7 + (r() - 0.5) * 0.5;
        const L = s * (0.6 + r() * 0.6);
        const dir = Math.cos(a);
        const q = (u: number) => [
            x + Math.cos(a) * L * u + dir * u * u * L * 0.25,
            y + Math.sin(a) * L * u * (1 - 0.28 * u) + Math.abs(dir) * u * u * L * 0.42
        ];
        const m = Math.round(L / 5.2);
        d += `M${round1(x - 0.8)} ${round1(y)}Q${round1(q(0.5)[0])} ${round1(q(0.5)[1] - 1)} ${round1(q(1)[0])} ${round1(q(1)[1])}Q${round1(q(0.5)[0] + 0.6)} ${round1(q(0.5)[1] + 1)} ${round1(x + 0.8)} ${round1(y)}Z`;
        for (let j = 2; j < m; j++) {
            const u = j / m;
            const p = q(u);
            const g = q(u + 0.05);
            const dx = g[0] - p[0];
            const dy = g[1] - p[1];
            const z = Math.hypot(dx, dy) || 1;
            const l = L * 0.27 * Math.sin(Math.min(1, u * 1.25 + 0.12) * 3) * (1 - u * 0.5) * (0.85 + r() * 0.3) + 0.6;
            for (const s of [-1, 1]) {
                const nx = (-dy / z) * s + (dx / z) * 0.5;
                const ny = (dx / z) * s + (dy / z) * 0.5;
                const w = Math.min(2, l * 0.3);
                d += `M${round1(p[0])} ${round1(p[1])}Q${round1(p[0] + nx * l * 0.5 - (dx / z) * w)} ${round1(p[1] + ny * l * 0.5 - (dy / z) * w)} ${round1(p[0] + nx * l)} ${round1(p[1] + ny * l)}Q${round1(p[0] + nx * l * 0.5 + (dx / z) * w * 1.4)} ${round1(p[1] + ny * l * 0.5 + (dy / z) * w * 1.4)} ${round1(p[0] + (dx / z) * w * 1.6)} ${round1(p[1] + (dy / z) * w * 1.6)}Z`;
            }
        }
    }
    return d;
}

/** a thin limb that tapers along points */
function taperedLimb(p: Point[], w0: number, w1: number) {
    const q: Point[] = [];
    for (let i = 0; i < p.length - 1; i++) {
        const a = p[i - 1] || p[i];
        const b = p[i];
        const c = p[i + 1];
        const e = p[i + 2] || c;
        for (let k = 0; k < 4; k++) {
            const t = k / 4;
            const h = (m: number, n: number, o: number, z: number) =>
                0.5 * (2 * n + (o - m) * t + (2 * m - 5 * n + 4 * o - z) * t * t + (3 * n - m - 3 * o + z) * t * t * t);
            q.push([h(a[0], b[0], c[0], e[0]), h(a[1], b[1], c[1], e[1])]);
        }
    }
    q.push(p[p.length - 1]);
    const L: Point[] = [];
    const R: Point[] = [];
    q.forEach((b, i) => {
        const a = q[i - 1] || b;
        const c = q[i + 1] || b;
        const dx = c[0] - a[0];
        const dy = c[1] - a[1];
        const l = Math.hypot(dx, dy) || 1;
        const w = (w0 + ((w1 - w0) * i) / (q.length - 1)) * (1 + 0.16 * Math.sin(i * 2.3));
        L.push([b[0] - (dy / l) * w, b[1] + (dx / l) * w]);
        R.unshift([b[0] + (dy / l) * w, b[1] - (dx / l) * w]);
    });
    return jaggedLine([...L, ...R]) + "Z";
}

const svgBox = (inner: string, x: number, y: number, w: number, h: number, more = "") =>
    `<svg ${more} width="${round1(w)}" height="${round1(h)}" viewBox="${round1(x)} ${round1(y)} ${round1(w)} ${round1(h)}" aria-hidden="true">${inner}</svg>`;

const layer = (cls: string, f: number, inner: string) => `<div class="layer lk-${cls}" data-f="${f}">${inner}</div>`;

/* ---------- sky ---------- */
const EDGES = [
    [-1180, 0],
    [-560, 16],
    [-400, 14],
    [-288, 12],
    [-206, 10],
    [-158, 8],
    [-128, 6],
    [-108, 5],
    [-88, 5],
    [-66, 4],
    [-44, 4],
    [-24, 3]
];

const LAKE = -46;

const WATER = -34;

const ELK = 1122;

/* ---------- the old elk. [path, tone] so that the page and the water draw the same animal ---------- */
const BEAST: Beast = (() => {
    const r = seededRandom(23);
    const ant = (p: Point[], a: number, b: number) => taperedLimb(p, a, b);
    const left =
        ant(
            [
                [-7, -141],
                [-20, -149],
                [-36, -152],
                [-52, -161],
                [-62, -178]
            ],
            3.6,
            1
        ) +
        ant(
            [
                [-20, -149],
                [-25, -160],
                [-22, -173]
            ],
            2,
            0.5
        ) +
        ant(
            [
                [-34, -152],
                [-39, -166],
                [-34, -181],
                [-38, -192]
            ],
            2.4,
            0.5
        ) +
        ant(
            [
                [-45, -157],
                [-51, -172],
                [-47, -189]
            ],
            2.1,
            0.5
        ) +
        ant(
            [
                [-53, -162],
                [-66, -167],
                [-77, -180]
            ],
            2,
            0.5
        ) +
        ant(
            [
                [-25, -150],
                [-36, -143],
                [-45, -145]
            ],
            1.7,
            0.5
        ) +
        ant(
            [
                [-37, -172],
                [-43, -178],
                [-44, -184]
            ],
            1,
            0.4
        );
    const right =
        ant(
            [
                [7, -141],
                [19, -150],
                [33, -150],
                [50, -157],
                [65, -171],
                [71, -187]
            ],
            3.5,
            0.9
        ) +
        ant(
            [
                [19, -150],
                [20, -163],
                [28, -175]
            ],
            2,
            0.5
        ) +
        ant(
            [
                [33, -150],
                [37, -167],
                [31, -183],
                [36, -196]
            ],
            2.5,
            0.5
        ) +
        ant(
            [
                [45, -155],
                [51, -173],
                [57, -187]
            ],
            2.1,
            0.5
        ) +
        ant(
            [
                [57, -164],
                [72, -165],
                [84, -175]
            ],
            1.9,
            0.5
        ) +
        ant(
            [
                [27, -150],
                [31, -158]
            ],
            1.7,
            0.9
        ) +
        ant(
            [
                [34, -174],
                [41, -180],
                [43, -186]
            ],
            1,
            0.4
        );
    const palm =
        softLine([
            [-28, -151, 1],
            [-38, -165],
            [-50, -171],
            [-60, -176, 1],
            [-56, -163],
            [-43, -155]
        ]) +
        softLine([
            [27, -150, 1],
            [36, -165],
            [50, -171],
            [65, -172, 1],
            [54, -160],
            [42, -153]
        ]);
    const moss = (() => {
        let d = "";
        [
            [-31, -150, 9],
            [-41, -154, 13],
            [-52, -161, 7],
            [24, -149, 10],
            [38, -151, 14],
            [55, -160, 8],
            [-24, -147, 5]
        ].forEach(
            ([x, y, l]) =>
                (d += taperedLimb(
                    [
                        [x, y],
                        [x + 1.5, y + l * 0.5],
                        [x - 0.5, y + l]
                    ],
                    1.5,
                    0.3
                ))
        );
        return d;
    })();
    const back = [
        [-34, -56, 1],
        [-43, -78],
        [-46, -98],
        [-37, -113],
        [-21, -122],
        [0, -126],
        [21, -121],
        [37, -111],
        [46, -95],
        [42, -76],
        [33, -56, 1],
        [20, -53],
        [0, -50],
        [-20, -53]
    ];
    const leg = (x: number, w: number) =>
        softLine([
            [x - w, -66, 1],
            [x + w, -66, 1],
            [x + w * 0.8, -40],
            [x + w * 0.62, -34, 1],
            [x + w * 0.66, -14],
            [x + w * 0.8, 4, 1],
            [x - w * 0.7, 4, 1],
            [x - w * 0.6, -16],
            [x - w * 0.72, -35, 1],
            [x - w * 0.9, -48]
        ]);
    let wood = "";
    for (const [x, h] of [
        [-41, 13],
        [-35, 21],
        [-28, 15],
        [-20, 24],
        [-13, 14],
        [11, 17],
        [18, 25],
        [25, 14],
        [33, 20],
        [41, 11]
    ]) {
        wood += farTree(r, x, -104 - 21 * Math.sqrt(Math.max(0, 1 - (x / 47) ** 2)), h);
    }
    const head = [
        [-10, -143, 1],
        [0, -146],
        [10, -143, 1],
        [13.5, -136],
        [12.5, -125],
        [10, -114, 1],
        [9.5, -104],
        [12.5, -95],
        [12, -87],
        [7, -81],
        [-1, -79.5],
        [-8, -81],
        [-13, -87],
        [-13, -95],
        [-10.5, -104],
        [-11, -114, 1],
        [-14, -126],
        [-14, -136]
    ];
    return {
        body: [
            [leg(-9, 5) + leg(11, 5), "e3"],
            [wood, "moss"],
            [softLine(back), "e0"],
            [
                softLine([
                    [-46, -98, 1],
                    [-37, -113],
                    [-21, -122],
                    [0, -126],
                    [21, -121],
                    [37, -111],
                    [46, -95, 1],
                    [34, -101],
                    [24, -110, 1],
                    [6, -113],
                    [-10, -110, 1],
                    [-26, -106],
                    [-36, -97, 1]
                ]),
                "e1"
            ],
            [
                softLine([
                    [-37, -113, 1],
                    [-21, -122],
                    [0, -126],
                    [21, -121],
                    [36, -111, 1],
                    [22, -116],
                    [10, -120, 1],
                    [-6, -119],
                    [-24, -116, 1]
                ]),
                "moss"
            ],
            [leg(-24, 7) + leg(25, 7), "e0"],
            [
                softLine([
                    [-31, -62, 1],
                    [-26, -64],
                    [-25, -40],
                    [-27, -10, 1],
                    [-29, -34]
                ]) +
                    softLine([
                        [18, -62, 1],
                        [23, -64],
                        [23, -42],
                        [21, -10, 1],
                        [20, -34]
                    ]),
                "e1"
            ],
            [
                softLine([
                    [-18, -118, 1],
                    [18, -118, 1],
                    [22, -92],
                    [13, -66],
                    [5, -55, 1],
                    [2, -61],
                    [-2, -47, 1],
                    [-5, -60],
                    [-12, -57, 1],
                    [-14, -68],
                    [-22, -92]
                ]),
                "e3"
            ]
        ],
        ears: [
            [
                softLine([
                    [-11, -139, 1],
                    [-21, -145],
                    [-32, -141, 1],
                    [-27, -135],
                    [-14, -131, 1]
                ]) +
                    softLine([
                        [11, -139, 1],
                        [22, -144],
                        [33, -139, 1],
                        [27, -134],
                        [13, -131, 1]
                    ]),
                "e0"
            ],
            [
                softLine([
                    [-14, -138, 1],
                    [-22, -142],
                    [-30, -140.5, 1],
                    [-24, -137]
                ]) +
                    softLine([
                        [14, -138, 1],
                        [23, -141],
                        [31, -138.5, 1],
                        [24, -136]
                    ]),
                "e3"
            ]
        ],
        head: [
            [palm, "e0"],
            [left + right, "bone"],
            [moss, "moss"],
            [
                softLine([
                    [-5, -82, 1],
                    [5, -82, 1],
                    [4, -70],
                    [1, -61, 1],
                    [-3, -68]
                ]),
                "e3"
            ],
            [softLine(head), "e0"],
            [
                softLine([
                    [-5, -143, 1],
                    [4, -144, 1],
                    [7, -132],
                    [4.5, -118],
                    [4, -103],
                    [8, -94],
                    [6, -89, 1],
                    [-6, -89, 1],
                    [-8, -95],
                    [-4.5, -104],
                    [-5.5, -118],
                    [-8, -131]
                ]),
                "e1"
            ],
            [
                softLine([
                    [-3, -141, 1],
                    [2, -141, 1],
                    [3, -128],
                    [1.5, -108, 1],
                    [-1, -108, 1],
                    [-3, -126]
                ]),
                "e2"
            ],
            [
                softLine([
                    [-14, -136, 1],
                    [-10, -143, 1],
                    [0, -147],
                    [10, -143, 1],
                    [13.5, -136, 1],
                    [8, -138],
                    [5, -134, 1],
                    [1, -139],
                    [-3, -135, 1],
                    [-8, -139]
                ]),
                "moss"
            ],
            [
                softLine([
                    [-9.5, -93],
                    [-6, -94, 1],
                    [-6.5, -90],
                    [-9, -88.5]
                ]) +
                    softLine([
                        [9, -93],
                        [5.5, -94, 1],
                        [6, -90],
                        [8.5, -88.5]
                    ]) +
                    softLine([
                        [-7, -84.5, 1],
                        [0, -83.5],
                        [6.5, -84.5, 1],
                        [0, -82.5]
                    ]),
                "e3"
            ],
            [
                softLine([
                    [-13.5, -126, 1],
                    [-10.5, -131],
                    [-5, -131, 1],
                    [-5, -125.5],
                    [-10, -123.5]
                ]) +
                    softLine([
                        [13, -126, 1],
                        [10, -131],
                        [4.5, -131, 1],
                        [4.5, -125.5],
                        [9.5, -123.5]
                    ]),
                "e3"
            ]
        ],
        rock: [
            [
                (() => {
                    let d = "";
                    for (const [x, y, h] of [
                        [-52, -8, 13],
                        [-44, -15, 22],
                        [-37, -18, 14],
                        [37, -16, 17],
                        [45, -12, 25],
                        [53, -9, 12]
                    ]) {
                        d += farTree(r, x, y, h);
                    }
                    return d;
                })(),
                "moss"
            ],
            [
                jaggedLine([
                    [-64, 0],
                    [-60, -7],
                    [-51, -10],
                    [-46, -17],
                    [-35, -20],
                    [-27, -27],
                    [-12, -31],
                    [2, -34],
                    [13, -31],
                    [22, -25],
                    [31, -23],
                    [40, -15],
                    [52, -12],
                    [58, -5],
                    [66, 0],
                    [66, 9],
                    [-64, 9]
                ]) + "Z",
                "e0"
            ],
            [
                jaggedLine([
                    [-60, -7],
                    [-51, -10],
                    [-46, -17],
                    [-35, -20],
                    [-27, -27],
                    [-12, -31],
                    [-19, -20],
                    [-31, -13],
                    [-33, -5],
                    [-48, -4]
                ]) +
                    "Z" +
                    jaggedLine([
                        [2, -34],
                        [13, -31],
                        [22, -25],
                        [17, -17],
                        [6, -22],
                        [-3, -19],
                        [-6, -26]
                    ]) +
                    "Z" +
                    jaggedLine([
                        [31, -23],
                        [40, -15],
                        [52, -12],
                        [43, -7],
                        [34, -9]
                    ]) +
                    "Z",
                "e1"
            ],
            [
                jaggedLine([
                    [-12, -31],
                    [2, -34],
                    [-3, -26],
                    [-9, -20],
                    [-7, -9],
                    [-13, 0],
                    [-19, 0],
                    [-14, -11],
                    [-17, -20]
                ]) +
                    "Z" +
                    jaggedLine([
                        [22, -25],
                        [27, -13],
                        [24, 0],
                        [29, 0],
                        [32, -12],
                        [28, -23]
                    ]) +
                    "Z",
                "e3"
            ],
            [
                softLine([
                    [-36, -20, 1],
                    [-27, -27.5],
                    [-12, -32],
                    [2, -35],
                    [14, -31.5],
                    [23, -25, 1],
                    [12, -27],
                    [6, -30, 1],
                    [-2, -29],
                    [-10, -27, 1],
                    [-18, -25],
                    [-24, -20, 1]
                ]) +
                    softLine([
                        [34, -20, 1],
                        [40, -16],
                        [52, -12.5, 1],
                        [44, -11.5],
                        [38, -13]
                    ]),
                "moss"
            ]
        ],
        eyes:
            softLine([
                [-12.4, -126.2, 1],
                [-9.8, -130],
                [-6, -129.6],
                [-5.6, -127, 1],
                [-8.5, -124.8]
            ]) +
            softLine([
                [11.9, -126.2, 1],
                [9.3, -130],
                [5.5, -129.6],
                [5.1, -127, 1],
                [8, -124.8]
            ]),
        back: softLine([
            [-37, -113, 1],
            [-21, -122.5],
            [0, -126.5],
            [21, -121.5],
            [37, -111, 1],
            [21, -119.5],
            [0, -124],
            [-21, -120]
        ]),
        rim:
            ant(
                [
                    [-20, -150.5],
                    [-36, -153.5],
                    [-52, -163],
                    [-62, -180]
                ],
                0.9,
                0.5
            ) +
            ant(
                [
                    [20, -151.5],
                    [33, -151.5],
                    [50, -159],
                    [65, -173],
                    [70, -188]
                ],
                0.9,
                0.5
            )
    };
})();

/* ---------- the clearing, in camp units ---------- */
const bankAt = (x: number) =>
    107 +
    4 * Math.sin(x / 74 + 1) +
    2.5 * Math.sin(x / 31) +
    29 * Math.exp(-(((x - 288) / 58) ** 2)) -
    (x < 100 ? Math.min(9, (100 - x) * 0.06) : 0) -
    (x > 380 ? Math.min(7, (x - 380) * 0.05) : 0);

const TREES = [
    ["c0", "c0", "c0l"],
    ["c1", "c1", "c1l", "c1w", "c1b"],
    ["c2", "c2", "c2l", "c2w", "c2b"]
];

/** a tree that moves is a picture of its own. The gust comes from the left, so --d grows with x */
const swaying = (inner: string, x: number, y: number, h: number, l: number, w: number, a: number, cls = "tree") =>
    svgBox(
        inner,
        x - l,
        y - h,
        w,
        h + 8,
        `class="lk-${cls}" style="left:${round1(x - l)}px;top:${round1(y - h)}px;transform-origin:${l}px ${h}px;--a:${a}deg;--d:${(-13 + (x + 300) / 90).toFixed(2)}s"`
    );

/** a hanging bunch of small leaves */
function leafBunch(r: Random, x: number, y: number, w: number, h: number) {
    let d = "";
    const n = 5 + Math.floor(h / 2.6);
    for (let i = 0; i < n; i++) {
        const u = i / n;
        const a = x + (r() - 0.5) * w * (1.25 - u * 0.8);
        const b = y + u * h;
        const s = 1.5 + r() * 1.7;
        const t = (r() - 0.5) * 2.4;
        d += `M${round1(a)} ${round1(b - s)}Q${round1(a + s * 1.1)} ${round1(b - s * 0.2)} ${round1(a + t)} ${round1(b + s * 1.5)}Q${round1(a - s * 1.1)} ${round1(b + s * 0.1)} ${round1(a)} ${round1(b - s)}Z`;
    }
    return d;
}

const gently = (k: number) => smoothstep(clamp(k));

const ROW = 2;

const DEEP = 112;

const ROWS = DEEP / ROW;

const order = (() => {
    const r = seededRandom(5);
    return Array.from({ length: ROWS }, (_, i) => (i / ROWS) * 0.72 + r() * 0.24);
})();

const fillPolygon = (g: CanvasRenderingContext2D, p: Point[], c: string) => {
    g.fillStyle = c;
    g.beginPath();
    p.forEach((q: Point, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
    g.fill();
};

/* ---------- northern lights: long sheets of paper, folded like a fan. The folds open and close ---------- */
const BANDS: Band[] = [
    {
        x0: 620,
        x1: 1330,
        y: -300,
        h: 170,
        A: 34,
        f: 1.7,
        s: 0.5,
        p: 1,
        c: [
            ["#0e3340", "#0c2b38"],
            ["#173f52", "#123546"],
            ["#3b4a78", "#2f3c66"],
            ["#8d5f94", "#744f82"]
        ]
    },
    {
        x0: 560,
        x1: 1330,
        y: -206,
        h: 210,
        A: 40,
        f: 1.2,
        s: 0.62,
        p: 3.4,
        c: [
            ["#0f3d46", "#0d333e"],
            ["#165a5a", "#134c50"],
            ["#2b9478", "#227a69"],
            ["#8cf0b0", "#62cc97"]
        ]
    },
    {
        x0: 700,
        x1: 1420,
        y: -128,
        h: 120,
        A: 20,
        f: 2.3,
        s: 0.8,
        p: 5.2,
        c: [
            ["#114a4e", "#0f4047"],
            ["#1c7468", "#18625c"],
            ["#4cc495", "#3aa682"],
            ["#dcffd0", "#a6eeb4"]
        ]
    },
    {
        me: true,
        x0: 0,
        x1: 0,
        y: -52,
        h: 150,
        A: 5,
        f: 1,
        s: 0.4,
        p: 2,
        c: [
            ["#124a50", "#104149"],
            ["#175f5c", "#145350"],
            ["#1f7a6a", "#1a695f"],
            ["#38a583", "#2c8c74"]
        ]
    }
];

/* ---------- mist: cut sheets that breathe and walk over the water ---------- */
const MIST = [2, 4, 7, 9, 3];

/* ---------- story moments ---------- */
const LOON = {
    body: softLine([
        [-15, 0, 1],
        [-13, -4],
        [-4, -7],
        [6, -6.5],
        [11, -3],
        [12, 0, 1]
    ]),
    neck: softLine([
        [5, -4, 1],
        [7.5, -9],
        [7.5, -13],
        [11, -16],
        [15, -15],
        [17, -13.3, 1],
        [24, -12.4, 1],
        [16.5, -11.3, 1],
        [13.5, -10],
        [12, -6],
        [11, -1, 1]
    ]),
    white:
        softLine([
            [7.6, -8, 1],
            [12.7, -8, 1],
            [12.3, -6],
            [6.9, -6]
        ]) +
        "M-9 -4.5h2v1.2h-2zM-5.5 -5.5h2v1.2h-2zM-2 -5h2v1.2h-2zM1.5 -5.2h2v1.2h-2zM-7.3 -2.8h2v1.2h-2zM-3.7 -3.2h2v1.2h-2zM-.3 -2.9h2v1.2h-2z",
    eye: "M12.2 -13.9h1.3v1.3h-1.3z"
};

/** an elk of mist, seen from the side. Two tones and a light edge, all opaque; the feet stand in the mist */
const HERD = {
    front: softLine([
        [6, -53, 1],
        [17, -60],
        [24, -68],
        [34, -68],
        [35, -56],
        [32, -44, 1],
        [29, -46],
        [26, -37, 1],
        [18, -34]
    ]),
    body: softLine([
        [-26, -38],
        [-24, -46],
        [-14, -50],
        [0, -49],
        [9, -54],
        [18, -53],
        [25, -45],
        [24, -35],
        [18, -28],
        [8, -26],
        [-6, -29],
        [-17, -32],
        [-24, -32]
    ]),
    neck: softLine([
        [6, -53, 1],
        [18, -58],
        [26, -67],
        [31, -72],
        [37, -71],
        [43, -65],
        [51, -60],
        [53, -57],
        [50, -54],
        [42, -55],
        [37, -56],
        [34, -52],
        [32, -42, 1],
        [28, -44],
        [27, -37, 1],
        [23, -39],
        [18, -34]
    ]),
    ear: softLine([
        [30, -70, 1],
        [23, -76],
        [18, -76, 1],
        [22, -70],
        [28, -67, 1]
    ]),
    rim: softLine([
        [-25, -44, 1],
        [-14, -50.5],
        [0, -49.5],
        [9, -54.5],
        [18, -58.5],
        [26, -67.5],
        [31, -72.5],
        [37, -71.5, 1],
        [31, -69.5],
        [27, -64],
        [19, -56],
        [9, -52],
        [0, -47.5],
        [-14, -48.5]
    ]),
    horn:
        taperedLimb(
            [
                [32, -71],
                [26, -80],
                [24, -92],
                [30, -106]
            ],
            1.8,
            0.5
        ) +
        taperedLimb(
            [
                [29, -75],
                [38, -79],
                [43, -87]
            ],
            1.2,
            0.4
        ) +
        taperedLimb(
            [
                [25, -83],
                [33, -89],
                [36, -98]
            ],
            1.2,
            0.4
        ) +
        taperedLimb(
            [
                [24, -91],
                [16, -97],
                [14, -107]
            ],
            1.2,
            0.4
        )
};

const GHOST: Record<number, string[]> = { 2: ["#5f8d9c", "#3b6779", "#9cc3c8"], 3: ["#437f67", "#2a5a49", "#8fcfaa"] };

const GHOST_TONE: Record<string, number> = { e0: 0, e1: 2, e2: 2, e3: 1, bone: 2, moss: 0 };

const drawCrane = (g: CanvasRenderingContext2D, x: number, y: number, s: number, a: number) => {
    const w = Math.sin(a);
    const e = Math.sin(a - 0.7);
    const c = String(g.fillStyle);
    fillPolygon(
        g,
        [
            [x - 19 * s, y - 0.5 * s],
            [x - 4 * s, y - 1.6 * s],
            [x + 5 * s, y - 1.1 * s],
            [x + 20 * s, y + 0.6 * s],
            [x + 5 * s, y + 0.9 * s],
            [x - 3 * s, y + 1.3 * s]
        ],
        c
    );
    for (const d of [-1, 1]) {
        fillPolygon(
            g,
            [
                [x - 3 * s, y],
                [x + 1 * s + d * 1.5, y - 7 * w * s],
                [x + (4 + d * 2) * s, y - (8 * w + 9 * e) * s * (d > 0 ? 1 : 0.8)],
                [x + 4.6 * s + d * 2, y - 6 * w * s],
                [x + 4 * s, y + 0.4]
            ],
            c
        );
    }
};

const starRunner = (g: CanvasRenderingContext2D, a: Point, b: Point, u: number, len: number, w: number) => {
    const x = mix(a[0], b[0], u);
    const y = mix(a[1], b[1], u);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const dx = (b[0] - a[0]) / l;
    const dy = (b[1] - a[1]) / l;
    const L = len * Math.sin(Math.min(1, u) * 3.1);
    fillPolygon(
        g,
        [
            [x + dx * 9, y + dy * 9],
            [x - dy * w, y + dx * w],
            [x - dx * L, y - dy * L],
            [x + dy * w, y - dx * w]
        ],
        "#fff4d6"
    );
    fillPolygon(
        g,
        [
            [x, y],
            [x - dy * w * 2.2, y + dx * w * 2.2],
            [x - dx * L * 0.45, y - dy * L * 0.45]
        ],
        "#bfe0dc"
    );
};

const once = (f: () => void) => {
    let done = 0;
    return () => done++ || f();
};

/** the canoe with somebody in it, upright: the far arm, the cloak, the dark hood, its light edge, the hull, its shade, its light edges */
const ROWER = [
    softLine([
        [-9, -34, 1],
        [0, -35],
        [9, -40],
        [12, -37, 1],
        [3, -30],
        [-7, -28, 1]
    ]) +
        softLine([
            [-9, -30, 1],
            [2, -28],
            [11, -30],
            [12, -26, 1],
            [2, -23],
            [-9, -24, 1]
        ]),
    softLine([
        [-27, -14, 1],
        [-27, -26],
        [-23, -34],
        [-15, -37, 1],
        [-8, -36],
        [-3, -31],
        [0, -14, 1]
    ]),
    softLine([
        [-19, -42, 1],
        [-18, -36],
        [-13, -33.5],
        [-8, -36],
        [-7, -42, 1]
    ]),
    softLine([
        [-9, -36.5, 1],
        [-3, -31.5],
        [1, -14, 1],
        [-2, -14, 1],
        [-5, -29]
    ]) + "M-28 -42.5L1 -42L1 -40.7L-28 -41Z",
    softLine([
        [-54, -27, 1],
        [-45, -20],
        [-26, -17],
        [0, -16],
        [26, -17],
        [45, -20],
        [54, -28, 1],
        [53, -12],
        [44, 1, 1],
        [-44, 1, 1],
        [-53, -11]
    ]),
    softLine([
        [-53, -14, 1],
        [-34, -9],
        [0, -7.5],
        [34, -9],
        [53, -15, 1],
        [44, 1, 1],
        [-44, 1, 1]
    ]),
    softLine([
        [-54, -27, 1],
        [-45, -20],
        [-26, -17],
        [0, -16],
        [26, -17],
        [45, -20],
        [54, -28, 1],
        [45, -17],
        [26, -14],
        [0, -13],
        [-26, -14],
        [-45, -17]
    ]) + "M-44 -.5H44V1.5H-44Z"
];

export const createForest: CreateForest = kit => {
    const { world, cam } = kit;
    const still = () => kit.still();
    const running = createRunning();

    const tones: string[][] = [];

    const known = new Map<string, number>();

    function toneNumber(c: Tone) {
        const key = String(c);
        const at = known.get(key) ?? tones.length;
        if (at === tones.length) {
            known.set(key, at);
            tones.push(TONES[key] || (Array.isArray(c) ? c : grade(c)));
        }
        return at;
    }

    const toneSheet = () =>
        `<style>[data-scene="lake"] .lk-x{}${tones.map((v, i) => `[data-scene="lake"] .lk-c${i}{color:${v[1]}}` + v.map((c, k) => (k === 1 || c === v[1] ? "" : `[data-scene="lake"][data-time="${TIME_KEYS[k]}"] .lk-c${i}{color:${c}}`)).join("")).join("")}</style>`;

    const filled = (d: string, c: Tone, more = "") =>
        `<path d="${d}" class="lk-c${toneNumber(c)}" fill="currentColor" ${more}/>`;

    const stroked = (d: string, c: Tone, w = 1) =>
        `<path d="${d}" class="lk-c${toneNumber(c)}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

    /** a log from a to b: bark, light on one side (1 is the lower side), a rim, and a cut face at one end */
    function log(r: Random, a: Point, b: Point, ra: number, rb: number, lit: number, o: LogOptions = {}) {
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const l = Math.hypot(dx, dy);
        const ux = dx / l;
        const uy = dy / l;
        const nx = -uy * lit;
        const ny = ux * lit;
        const at = (u: number, v: number) => {
            const w = ra + (rb - ra) * u;
            return [a[0] + dx * u + nx * w * v, a[1] + dy * u + ny * w * v];
        };
        const side = (v: number, j: number, n = 7) =>
            Array.from({ length: n + 1 }, (_, i) => at(i / n, v + (r() - 0.5) * j));
        const T = {
            bark: "#2a2524",
            mid: "#6b4431",
            lit: "#b86c3c",
            rim: "#ffcb60",
            cut: "#d99a5e",
            ring: "#9c5f38",
            ...o
        };
        const strip = (v0: number, v1: number, j0: number, j1: number, c: string) =>
            filled(softLine([...side(v0, j0), ...side(v1, j1).reverse()], true, 0.14), c);
        let d =
            strip(-1, 1, 0.1, 0.1, T.bark) +
            (T.mid ? strip(-0.15, 0.98, 0.5, 0.06, T.mid) : "") +
            (T.lit ? strip(0.38, 0.97, 0.4, 0.06, T.lit) : "") +
            (T.rim ? strip(0.8, 0.97, 0.16, 0.05, T.rim) : "");
        let k = "";
        for (let i = 0; i < l / 13; i++) {
            const u = 0.06 + r() * 0.8;
            const v = r() * 1.5 - 0.8;
            const p = at(u, v);
            const q = at(u + 0.05 + r() * 0.1, v + (r() - 0.5) * 0.16);
            k += jaggedLine([p, q]);
        }
        d += stroked(k, T.bark, 0.9);
        const e = o.end === 0 ? a : b;
        const re = o.end === 0 ? ra : rb;
        const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
        const f = o.face ?? 0.5;
        const ov = (m: number, dx = 0) => {
            const p = [];
            for (let i = 0; i < 9; i++) {
                const t = (i / 9) * 6.283;
                const q = m * (0.93 + r() * 0.12);
                p.push([e[0] + dx + Math.cos(t) * re * f * q, e[1] + Math.sin(t) * re * q]);
            }
            return softLine(p);
        };
        return (
            d +
            (o.end === -1
                ? ""
                : `<g transform="rotate(${round1(ang)} ${round1(e[0])} ${round1(e[1])})">${filled(ov(1.04), T.edge || T.lit || T.bark)}${filled(ov(0.86), T.cut)}${stroked(ov(0.56) + ov(0.24), T.ring, 0.8)}</g>`)
        );
    }

    /** side: the fire is on the left (-1), on the right (1), in front (0). warm 2: the lit face looks at us; 1: lit from the side; 0: far away; -1: we see its back, only the top edge burns */
    const stone = (r: Random, x: number, y: number, w: number, h: number, side: number, warm: number) => {
        const n = 8;
        const p: Point[] = [];
        const a0 = r() * 0.8;
        for (let i = 0; i < n; i++) {
            const a = a0 + (i / n) * 6.283;
            const k = 0.86 + r() * 0.24;
            const sy = Math.sin(a);
            p.push([x + Math.cos(a) * w * k, y + (sy > 0.4 ? 0.72 : 1) * sy * h * k, r() < 0.4 ? 1 : 0]);
        }
        const cut = ([dx, dy, m]: Point) =>
            softLine(p.map(q => [x + dx * w + (q[0] - x) * m, y + dy * h + (q[1] - y) * m]));
        const clip = "lk-s" + Math.round(x * 7 + y * 131 + w * 17 + 9000);
        const T =
            warm === 2
                ? ["#6d4636", "#c4713d", "#ffc163"]
                : warm === 1
                  ? ["#30393a", "#8c5638", "#ffbd62"]
                  : warm < 0
                    ? ["#2b3233", "#4c3e39", "#ffb14f"]
                    : ["#22383d", "#3d4644", ""];
        const mv =
            warm === 2
                ? [
                      [side * 0.16, 0.2, 0.86],
                      [side * 0.3, 0.42, 0.6]
                  ]
                : warm < 0
                  ? [
                        [side * 0.22, -0.3, 0.84],
                        [side * 0.3, -1.18, 1]
                    ]
                  : [
                        [side * 0.42, -0.12, 0.84],
                        [side * 0.98, -0.2, 0.82]
                    ];
        return `<clipPath id="${clip}">${`<path d="${softLine(p)}"/>`}</clipPath><g clip-path="url(#${clip})">${filled(softLine(p), T[0])}${filled(cut(mv[0]), T[1])}${T[2] ? filled(cut(mv[1]), T[2]) : ""}</g>`;
    };

    let halfWidth = 300;

    let smallScreen = true;

    const inView = (x: number, m = 60) => Math.abs(x - 1000) < halfWidth + m;

    const inCampView = (x: number, m = 0) => Math.abs(x - 180) < halfWidth / 0.75 + m;

    /** one sheet of a layer. On a phone only the middle is made */
    const wideSheet = (inner: string, y: number, h: number, cls = "", x = 1000 - halfWidth, w = halfWidth * 2) =>
        svgBox(
            inner,
            x,
            y,
            w,
            h,
            `class="lk-w ${cls}" style="left:${x}px;top:${y}px;transform-origin:${1000 - x}px ${-y}px"`
        );

    function skyArt() {
        const r = seededRandom(41);
        return EDGES.map(([y, amp], i) =>
            filled(
                amp ? colourBand(r, y, 140, amp, 0, 2000, 30, amp * 0.34 + 1) : `M0 ${y}H2000V140H0Z`,
                SKY.map(s => s[i]),
                `style="transition-delay:${(i * 0.24).toFixed(2)}s"`
            )
        ).join("");
    }

    let milkyWay: string[] = [];

    const brightStars: Point[] = []; // for the water, which keeps them
    function starArt() {
        const r = seededRandom(1234);
        const g = () => (r() + r() + r() - 1.5) / 1.5;
        const out = [
            ["", "", ""],
            ["", "", ""],
            ["", "", ""]
        ];
        const dot = (x: number, y: number, s: number) => {
            const k = () => s * (0.75 + r() * 0.5);
            return `M${round1(x - k())} ${round1(y)}L${round1(x)} ${round1(y - k())}L${round1(x + k())} ${round1(y + s * 0.2)}L${round1(x + s * 0.1)} ${round1(y + k())}Z`;
        };
        const big = (x: number, y: number, s: number) =>
            `M${round1(x)} ${round1(y - s * 1.25)}Q${round1(x + s * 0.16)} ${round1(y - s * 0.2)} ${round1(x + s)} ${round1(y)}Q${round1(x + s * 0.2)} ${round1(y + s * 0.2)} ${round1(x + s * 0.06)} ${round1(y + s * 1.1)}Q${round1(x - s * 0.18)} ${round1(y + s * 0.18)} ${round1(x - s)} ${round1(y - s * 0.05)}Q${round1(x - s * 0.2)} ${round1(y - s * 0.2)} ${round1(x)} ${round1(y - s * 1.25)}Z`;
        let n = 0;
        brightStars.length = 0;
        const put = (x: number, y: number, k: number, s?: number) => {
            if ((k && Math.abs(x - 1000) < 170 && y > -430 && y < -290) || y > -84 || !inView(x)) return;
            if (k && y > -470) {
                brightStars.push([x, y, k]);
            }
            out[n++ % 3][k] += s ? big(x, y, s) : dot(x, y, [0.75, 1.15, 1.6][k] * (0.8 + r() * 0.5));
        };
        for (let i = 0; i < 300; i++) {
            put(r() * 2000, -1100 + Math.pow(r(), 0.75) * 1010, r() < 0.68 ? 0 : 1);
        }
        for (let i = 0; i < 28; i++) {
            const x = r() * 2000;
            const y = -1050 + r() * 930;
            const m = 3 + r() * 9;
            const s = 18 + r() * 60;
            for (let j = 0; j < m; j++) {
                put(x + g() * s, y + g() * s * 0.7, r() < 0.6 ? 0 : r() < 0.7 ? 1 : 2);
            }
        }
        for (let i = 0; i < 420; i++) {
            const u = r() * 1.2 - 0.1;
            put(1230 - u * 1000 + g() * 24, -62 - u * 560 + g() * 30, r() < 0.6 ? 0 : r() < 0.8 ? 1 : 2);
        }
        for (let i = 0; i < 90; i++) {
            put(700 + r() * 600, -96 - r() * 210, r() < 0.5 ? 1 : r() < 0.6 ? 0 : 2);
        }
        [
            [884, -262, 4.4],
            [1052, -214, 3.4],
            [1172, -388, 5],
            [842, -402, 3.6],
            [1034, -520, 4],
            [620, -320, 4.6],
            [1380, -240, 4.2],
            [1530, -420, 5],
            [400, -250, 3.8],
            [1244, -570, 4.4],
            [300, -480, 5],
            [906, -168, 3.4],
            [1174, -232, 3.8]
        ].forEach(([x, y, s]) => put(x, y, 2, s));
        const strip = (q: Random, u0: number, u1: number, w: number, off: number, n: number) => {
            const A = [];
            const B = [];
            for (let i = 0; i <= n; i++) {
                const u = u0 + ((u1 - u0) * i) / n;
                const e = w * Math.min(1, Math.sin(Math.min(1, i / n + 0.04) * 3.14) * 2.2);
                const x = 1230 - u * 1000;
                const y = -62 - u * 560 + off + Math.sin(u * 23) * 4;
                const a = e * (0.45 + q() * 0.75);
                const z = e * (0.45 + q() * 0.75);
                const k = q() * 9;
                A.push([x + a * 0.5 + k, y - a * 0.87, q() < 0.5 ? 1 : 0]);
                B.unshift([x - z * 0.5 - k, y + z * 0.87, q() < 0.5 ? 1 : 0]);
            }
            return softLine([...A, ...B], true, 0.13);
        };
        const way = (w: number, n: number, q: Random) => {
            let d = "";
            for (let u = -0.1; u < 1.1; ) {
                const l = 0.16 + q() * 0.2;
                d += strip(q, u, u + l, w * (0.7 + q() * 0.5), (q() - 0.5) * w * 0.5, n);
                u += l * (0.62 + q() * 0.3);
            }
            return d;
        };
        const q3 = seededRandom(31);
        milkyWay = [way(52, 9, seededRandom(5)), way(31, 9, seededRandom(17)), way(13, 8, seededRandom(29)), ""];
        for (let u = 0.0; u < 1; u += 0.1 + q3() * 0.09) {
            milkyWay[3] += strip(q3, u, u + 0.09 + q3() * 0.1, 5 + q3() * 5, (q3() - 0.5) * 26, 6);
        }
        return (
            wideSheet(milkyWay.map((d, i) => filled(d, "way" + i)).join(""), -1180, 1320, "lk-way") +
            out
                .map((o, i) =>
                    wideSheet(
                        filled(o[0], "star0") +
                            filled(o[1], ["#c9d6c6", "#c9d6c6", "#cfe3ea", "#b8d0bd", "#d6f3e4"]) +
                            filled(o[2], "#fdf0da"),
                        -1180,
                        1320,
                        "lk-stars lk-s" + i
                    )
                )
                .join("")
        );
    }

    function cloudArt() {
        const A = [
            [
                [-92, 2, 1],
                [-66, -1.5],
                [-52, -2, 1],
                [-46, -7],
                [-29, -9],
                [-16, -8, 1],
                [-9, -13],
                [12, -15.5],
                [27, -11, 1],
                [47, -9.5],
                [57, -4, 1],
                [78, -3],
                [104, 0.5, 1],
                [66, 2.5],
                [33, 1.5, 1],
                [10, 5],
                [-18, 4, 1],
                [-50, 4.5]
            ],
            [
                [-56, 4, 1],
                [-18, 4],
                [10, 5],
                [33, 1.5, 1],
                [66, 2.5],
                [90, 1, 1],
                [50, -1.5],
                [22, 0.5],
                [4, -1.5, 1],
                [-26, 1]
            ]
        ];
        const B = [
            [
                [-120, 3, 1],
                [-82, -2],
                [-58, -3, 1],
                [-50, -9],
                [-28, -10],
                [-12, -6, 1],
                [20, -7],
                [38, -12],
                [60, -10],
                [70, -5, 1],
                [104, -3],
                [134, 1, 1],
                [92, 4],
                [70, 2, 1],
                [30, 6],
                [-4, 3, 1],
                [-36, 6],
                [-70, 3]
            ],
            [
                [-70, 3, 1],
                [-36, 6],
                [-4, 3, 1],
                [30, 6],
                [70, 2, 1],
                [92, 4],
                [112, 1.5, 1],
                [66, -1],
                [30, 1],
                [2, -2, 1],
                [-34, 1.5]
            ]
        ];
        const C = [
            [
                [-54, 2, 1],
                [-34, -4],
                [-18, -4, 1],
                [-10, -9],
                [6, -9],
                [14, -4, 1],
                [36, -3],
                [62, 1, 1],
                [30, 4],
                [8, 2, 1],
                [-18, 5]
            ],
            [
                [-18, 5, 1],
                [8, 2],
                [30, 4],
                [48, 1.5, 1],
                [16, -1],
                [-6, 0]
            ]
        ];
        const put = ([a, b]: Point[][], x: number, y: number, k: number, f = 1) => {
            if (!inView(x)) return "";
            const m = (p: Point[]) =>
                softLine(
                    p.map((q: Point) => [x + q[0] * k * f, y + q[1] * k, q[2]]),
                    true,
                    0.2
                );
            return filled(m(a), "cl") + filled(m(b), "cll");
        };
        return (
            wideSheet(
                put(A, 902, -127, 0.62) +
                    put(B, 700, -168, 1.2, -1) +
                    put(A, 520, -142, 1.1, -1) +
                    put(B, 260, -180, 1.4),
                -260,
                240,
                "lk-cloud lk-left"
            ) +
            wideSheet(
                put(C, 1172, -134, 0.5, -1) +
                    put(B, 1290, -150, 0.9) +
                    put(A, 1490, -146, 1.4) +
                    put(C, 1720, -178, 1.5),
                -260,
                240,
                "lk-cloud lk-right"
            )
        );
    }

    /* ---------- far land ---------- */
    const ridges: Record<number, Point[]> = {}; // the far shore, the water line of the island, its place
    function hills(k: number) {
        const r = seededRandom(77 + k);
        const keep = (p: Point[]) => p.filter(q => Math.abs(q[0] - 1000) < halfWidth + 90);
        if (k === 1) {
            const top = keep(
                crag(
                    [
                        [-20, -88],
                        [120, -122],
                        [190, -106],
                        [300, -138],
                        [372, -94],
                        [470, -72],
                        [580, -102],
                        [640, -88],
                        [742, -66],
                        [822, -90],
                        [858, -106],
                        [886, -100],
                        [932, -136],
                        [950, -126],
                        [968, -108],
                        [1000, -102],
                        [1040, -80],
                        [1104, -66],
                        [1170, -74],
                        [1240, -62],
                        [1330, -98],
                        [1384, -86],
                        [1450, -132],
                        [1500, -114],
                        [1560, -120],
                        [1660, -76],
                        [1760, -100],
                        [1850, -130],
                        [1920, -106],
                        [2020, -114]
                    ],
                    r,
                    0.17,
                    3
                )
            );
            ridges[1] = top;
            return (
                filled(closedAt(top, 170), "m1") +
                `<g transform="translate(0 -10)">` +
                filled(
                    [
                        [
                            [
                                [932, -125],
                                [928, -108],
                                [938, -96],
                                [924, -80],
                                [944, -62],
                                [932, -44],
                                [950, -26],
                                [940, -8]
                            ],
                            [
                                [966, -22],
                                [982, -16],
                                [998, -34],
                                [1022, -30],
                                [1038, -48],
                                [1064, -44],
                                [1078, -56],
                                [1104, -56],
                                [1040, -70],
                                [1000, -92],
                                [968, -98],
                                [950, -116]
                            ]
                        ],
                        [
                            [
                                [300, -127],
                                [296, -108],
                                [310, -92],
                                [298, -70],
                                [320, -52],
                                [312, -30]
                            ],
                            [
                                [336, -44],
                                [356, -36],
                                [380, -58],
                                [410, -50],
                                [436, -66],
                                [470, -62],
                                [372, -84]
                            ]
                        ],
                        [
                            [
                                [1450, -121],
                                [1446, -102],
                                [1462, -84],
                                [1450, -60],
                                [1472, -44],
                                [1464, -20]
                            ],
                            [
                                [1496, -40],
                                [1520, -32],
                                [1556, -58],
                                [1594, -50],
                                [1626, -68],
                                [1660, -66],
                                [1560, -110],
                                [1500, -104]
                            ]
                        ],
                        [
                            [
                                [858, -95],
                                [852, -82],
                                [864, -70],
                                [856, -52]
                            ],
                            [
                                [874, -60],
                                [884, -74],
                                [898, -84],
                                [886, -90]
                            ]
                        ],
                        [
                            [
                                [1850, -119],
                                [1846, -96],
                                [1862, -74],
                                [1850, -44]
                            ],
                            [
                                [1880, -54],
                                [1902, -74],
                                [1930, -76],
                                [1950, -90],
                                [1920, -96]
                            ]
                        ],
                        [
                            [
                                [580, -91],
                                [576, -78],
                                [590, -66],
                                [582, -50]
                            ],
                            [
                                [604, -58],
                                [622, -70],
                                [650, -66],
                                [690, -64],
                                [640, -78]
                            ]
                        ]
                    ]
                        .map(([a, b]) => jaggedLine([...crag(a, r, 0.3, 2), ...crag(b, r, 0.12, 1)]) + "Z")
                        .join(""),
                    "m1l"
                ) +
                filled(
                    "M932 -125L926 -113L931 -109L929 -103L937 -107L941 -101L945 -108L952 -104L950 -115ZM300 -127L293 -116L299 -110L305 -114L311 -105L316 -112L326 -108ZM1450 -121L1444 -110L1451 -105L1459 -109L1464 -101L1472 -109L1482 -109Z",
                    "m1s"
                ) +
                "</g>"
            );
        }
        if (k === 2) {
            const a = keep(
                crag(
                    [
                        [-20, -66],
                        [180, -96],
                        [360, -76],
                        [520, -58],
                        [700, -90],
                        [800, -82],
                        [880, -66],
                        [980, -72],
                        [1060, -58],
                        [1150, -70],
                        [1260, -94],
                        [1400, -76],
                        [1560, -62],
                        [1720, -94],
                        [1880, -78],
                        [2020, -100]
                    ],
                    r,
                    0.09,
                    4
                )
            );
            const b = keep(
                crag(
                    [
                        [-20, -50],
                        [260, -72],
                        [420, -64],
                        [640, -52],
                        [800, -66],
                        [960, -56],
                        [1100, -50],
                        [1240, -70],
                        [1480, -58],
                        [1700, -72],
                        [2020, -60]
                    ],
                    r,
                    0.09,
                    4
                )
            );
            ridges[2] = a;
            return filled(closedAt(a, 160), "m2a") + filled(closedAt(b, 160), "m2b");
        }
        const y = (x: number) => -48 - 12 * Math.sin(x / 210 + 1.3) - 9 * Math.sin(x / 83);
        const p = [];
        const x0 = 1000 - halfWidth - 80;
        const x1 = 1000 + halfWidth + 80;
        for (let x = x0; x < x1; x += 24) {
            p.push([x, y(x) + (r() - 0.5) * 3]);
        }
        ridges[3] = p;
        return filled(closedAt(p, 170) + woods(r, x0, x1, x => y(x) + 3, 4, 12, 6), "m3");
    }

    let farShore = "";

    function shoreArt() {
        // the far shore, and one house where somebody is still awake
        const r = seededRandom(303);
        const sh = (x: number) => LAKE + 1.6 * Math.sin(x / 70) + Math.sin(x / 23);
        const p = [];
        let d = "";
        for (let x = 1000 - halfWidth - 40; x < 1040 + halfWidth; x += 2 + r() * 5) {
            const g = Math.sin(x / 61 + 1) + Math.sin(x / 23) * 0.7;
            if (g < -0.2 || r() < 0.2) continue;
            d += farTree(r, x, sh(x) + 1, (4 + g * 5 + r() * r() * 13) * (Math.abs(x - 906) < 26 ? 0.5 : 1));
        }
        for (let x = 960 - halfWidth; x < 1060 + halfWidth; x += 18) {
            p.push([x, sh(x) - 1.5 - r() * 1.5]);
        }
        return (
            filled((farShore = closedAt(p, LAKE + 3) + d), "far") +
            `<g transform="translate(-135 0)">${filled("M1035 -44V-50.5L1041 -55L1047.5 -50.5V-44Z", "#163740")}${filled("M1032.5 -49.6L1041 -56.5L1049.5 -50L1048.4 -49L1041 -54.4L1034 -48.6ZM1044.5 -56V-53H1046V-55.8Z", "#0f2a34")}<path class="lk-lamp" d="M1039.2 -50L1042.4 -50.3V-46.8H1039.2Z" fill="#ffcb60"/></g>`
        );
    }

    function headlands() {
        const r = seededRandom(91);
        const land = (p: Point[]) => filled(softLine(p), "c0");
        const row = (from: number, to: number, lo: number, hi: number, step: number) => {
            const l = [];
            for (let x = from; x < to; x += step * (0.35 + r() * 1.3)) {
                const h = lo + (hi - lo) * (0.5 + 0.5 * Math.sin(x / 47)) * r() + r() * 14;
                l.push([x, 7, h, h * (0.14 + r() * 0.07), 0]);
            }
            return l;
        };
        const wideOnly = smallScreen ? [] : [...row(-10, 770, 120, 210, 30), ...row(1290, 2010, 100, 190, 30)];
        return (
            spruces(r, [
                ...wideOnly,
                [790, 7, 74, 14, 0],
                [812, 7, 40, 9, 0],
                [1238, 8, 46, 10, 0],
                [1258, 8, 88, 17, 0],
                [1281, 8, 60, 12, 0]
            ]) +
            filled(
                bareTree(r, 1216, 9, -1.62, 27, 1.7) +
                    bush(r, 772, 8, 26, 13) +
                    bush(r, 838, 9, 12, 6) +
                    bush(r, 1226, 10, 16, 8) +
                    bush(r, 1310, 8, 34, 16),
                "c0"
            ) +
            land([
                [-10, -4, 1],
                [300, -8],
                [560, -5],
                [760, -6],
                [812, 0],
                [846, 7],
                [850, 11, 1],
                [780, 14],
                [400, 30],
                [-10, 60, 1]
            ]) +
            land([
                [2010, -4, 1],
                [1700, -8],
                [1420, -5],
                [1260, 0],
                [1204, 7],
                [1196, 11, 1],
                [1290, 16],
                [1600, 30],
                [2010, 60, 1]
            ])
        );
    }

    const drawShapes = (list: Shape[]) => list.map(([d, c]: Shape) => filled(d, c)).join("");

    function islandArt() {
        const box = (inner: string, cls: string) =>
            svgBox(`<g transform="scale(.86)">${inner}</g>`, -120, -200, 240, 204, `class="${cls}"`);
        return `<div><div class="lk-win" style="left:${ELK - 120}px;top:${WATER - 199}px">${box(drawShapes(BEAST.body) + `<path class="lk-rim" d="${BEAST.back}" fill="#7fe0b4"/>`, "lk-body")}${box(`<g class="lk-ears">${drawShapes(BEAST.ears)}</g>${drawShapes(BEAST.head)}`, "lk-head")}${box(drawShapes(BEAST.rock), "lk-rock")}${box(`<path class="lk-eyes lk-c${toneNumber("eye")}" fill="currentColor" d="${BEAST.eyes}"/><path class="lk-rim" d="${BEAST.rim}" fill="#a8f5cb"/>`, "lk-head")}</div></div>`;
    }

    const clearingLeft = () => 180 - halfWidth / 0.5;

    const clearingRight = () => 180 + halfWidth / 0.5;

    const grassField = (r: Random, y: (a: number) => number, h: number, gap: number) =>
        `M${round1(clearingLeft())} 1140V${round1(y(clearingLeft()))}${grassLine(r, clearingLeft(), clearingRight(), y, h, gap)}V1140Z`;

    const plate = (inner: string, y = -20, h = 1160) =>
        svgBox(
            inner,
            clearingLeft(),
            y,
            clearingRight() - clearingLeft(),
            h,
            `style="left:${round1(clearingLeft())}px;top:${y}px"`
        );

    const spruceArt = (r: Random, [x, y, h, w, c = 1, from = 2]: Point, o: SpruceOptions) =>
        spruce(r, x, y, h, w, { step: Math.max(4.6, h / 38), fine: Math.max(3.6, h / 44), top: 0.2, from, ...o })
            .map((d, i) => (d ? filled(d, TREES[c][i]) : ""))
            .join("");

    /** a stand of spruces: [x, y, height, width, tone 0 far to 2 near, how low the firelight starts] */
    const spruces = (r: Random, list: Point[], o: SpruceOptions = {}) => list.map(t => spruceArt(r, t, o)).join("");

    function groundArt() {
        // all that lies flat, behind the light
        const r = seededRandom(58);
        const b = (x: number, y: number, w: number, h: number) => (inCampView(x, w) ? bush(r, x, y, w, h) : "");
        const t = (a: Point[], o?: SpruceOptions) =>
            spruces(
                r,
                a.filter((q: Point) => inCampView(q[0], q[3])),
                o
            );
        let o = "";
        o +=
            filled(
                grassField(r, x => bankAt(x) - 1.5, 5, 20),
                "g0"
            ) +
            filled(
                grassField(r, x => bankAt(x) + 2, 7, 14),
                "g1"
            );
        o += filled(
            [
                [226, 8, 24],
                [240, 6, 15],
                [334, 8, 22],
                [345, 5, 14],
                [6, 6, 15],
                [404, 9, 26],
                [470, 6, 18],
                [-120, 8, 24],
                [560, 7, 20]
            ]
                .map(([x, n, h]) => (inCampView(x) ? tuft(r, x, bankAt(x) + 4, n + 4, h, 0.95) : ""))
                .join(""),
            "#0f2f39"
        );
        o += filled(b(-330, 122, 90, 40) + b(620, 124, 80, 30) + b(860, 122, 90, 44), "c0");
        o += t([
            [-620, 122, 400, 80, 0],
            [-520, 122, 330, 66, 0],
            [-430, 121, 440, 86, 0],
            [-352, 121, 350, 64, 0],
            [-286, 120, 300, 62, 0],
            [-222, 120, 400, 72, 0],
            [-160, 120, 280, 54, 0],
            [-104, 120, 360, 66, 0],
            [596, 121, 310, 62, 0],
            [664, 121, 250, 52, 0],
            [726, 121, 390, 76, 0],
            [796, 121, 300, 62, 0],
            [880, 121, 420, 82, 0],
            [960, 121, 330, 66, 0],
            [1050, 121, 420, 84, 0]
        ]);
        o +=
            t(
                [
                    [-560, 126, 460, 92, 1],
                    [-395, 125, 390, 78, 1],
                    [-246, 125, 460, 84, 1, 0.9]
                ],
                { fire: 1 }
            ) +
            t(
                [
                    [630, 125, 420, 80, 1, 0.9],
                    [836, 126, 460, 90, 1],
                    [1010, 126, 400, 84, 1]
                ],
                { fire: -1 }
            ) +
            filled(b(-190, 125, 44, 26) + b(560, 126, 40, 20), "c1") +
            (inCampView(520) ? filled(bareTree(r, 520, 128, -1.5, 66, 5.2, 6), "c1") : "");
        [
            [131, 6, 90, 2, 3, 37, 8, 16],
            [172, 8, 120, 0.4, 4, 47, 9, 22],
            [262, 12, 140, 2.2, 4, 41, 11, 30],
            [388, 13, 150, 4, 5, 52, 13, 26],
            [486, 14, 130, 1, 5, 61, 15, 34]
        ].forEach(([y, a, w, p, c, v, h, gap], i) => {
            const f = (x: number) =>
                Math.max(bankAt(x) + (i ? 24 : 9), y + a * Math.sin(x / w + p) + c * Math.sin(x / v));
            o += filled(grassField(r, f, h, gap), `g${i + 2}`);
        });
        // the low sun lies in stripes on the grass
        let s = "";
        for (let i = 0; i < halfWidth / 9; i++) {
            const x = 180 + (r() - 0.5) * halfWidth * 2.6;
            const y = bankAt(x) + 5 + r() * r() * (Math.abs(x - 180) > 215 ? 170 : 40);
            s += brushStroke(r, x, y, 30 + r() * 80, 1.6 + r() * 3.4);
        }
        o += `<g class="lk-day">${filled(s, "day")}</g>`;
        if (innerHeight < 500 && innerWidth > 500) {
            o += t(
                [
                    [506, 126, 300, 60, 1],
                    [536, 126, 390, 74, 1],
                    [566, 126, 330, 74, 1],
                    [606, 126, 420, 84, 1],
                    [652, 127, 360, 80, 1],
                    [694, 126, 440, 90, 1],
                    [742, 127, 380, 84, 1],
                    [790, 126, 450, 92, 1],
                    [884, 127, 430, 90, 1],
                    [932, 127, 380, 84, 1],
                    [980, 127, 440, 92, 1]
                ],
                { fire: -1 }
            );
            const f = (x: number) => bankAt(x) + 3 + 190 * Math.exp(-(((x - 440) / 40) ** 2)) * (x > 440 ? 1 : 9);
            let q = `M452 330`;
            for (let x = 456; x < 1300; x += 22) {
                q += `L${x} ${round1(f(x) + r() * 5)}`;
            }
            o += filled(q + "L1300 330C1000 352 700 322 452 330Z", "g4");
        }
        let a = "";
        let c = "";
        for (let i = 0; i < 80; i++) {
            const x = -500 + r() * 1360;
            const y = 146 + r() * r() * 330;
            const n = 3 + Math.floor(r() * 5);
            if (!inCampView(x) || y < bankAt(x) + 14 || Math.hypot(x - 180, (y - 245) * 1.7) < 170) continue;
            const q = tuft(r, x, y, n, 5 + y * 0.025);
            if (i % 3) {
                a += q;
            } else {
                c += q;
            }
        }
        return o + filled(a, "ga") + filled(c, "gb");
    }

    const lightArt = () => {
        const r = seededRandom(12);
        const t = (n: number, k0: number, k1: number, h: number) => {
            let d = "";
            for (let i = 0; i < n; i++) {
                const a = r() * 6.283;
                const k = k0 + r() * (k1 - k0);
                d += tuft(
                    r,
                    180 + Math.cos(a) * k,
                    246 + Math.sin(a) * k * 0.5,
                    2 + Math.floor(r() * 4),
                    h * (0.6 + r() * 0.7),
                    1.5
                );
            }
            return d;
        };
        const earth = (n: number, k0: number, k1: number, w: number) => {
            let d = "";
            for (let i = 0; i < n; i++) {
                const a = r() * 6.283;
                const k = k0 + r() * (k1 - k0);
                d += brushStroke(r, 180 + Math.cos(a) * k, 247 + Math.sin(a) * k * 0.5, w * (0.4 + r()), 1.4 + r() * 2);
            }
            return d;
        };
        const grit = (n: number, k0: number, k1: number) => {
            let d = "";
            for (let i = 0; i < n; i++) {
                const a = r() * 6.283;
                const k = k0 + r() * (k1 - k0);
                const x = 180 + Math.cos(a) * k;
                const y = 247 + Math.sin(a) * k * 0.5;
                const z = 0.7 + r() * 1.5;
                d += `M${round1(x - z)} ${round1(y)}L${round1(x - z * 0.3)} ${round1(y - z * 0.8)}L${round1(x + z * 0.8)} ${round1(y - z * 0.5)}L${round1(x + z)} ${round1(y + z * 0.3)}L${round1(x - z * 0.2)} ${round1(y + z * 0.6)}Z`;
            }
            return d;
        };
        return [
            filled(lightPool(r, 208, 105, 12, 0.62) + t(40, 212, 246, 11), "p3") +
                filled(earth(12, 160, 200, 40), "p3b"),
            filled(lightPool(r, 148, 75, 10, 0.6) + t(30, 152, 184, 9), "p2") +
                filled(earth(16, 104, 142, 34), "p2b") +
                filled(grit(26, 100, 146), "p1b"),
            `<g class="lk-l2">${filled(lightPool(r, 113, 57, 10, 0.7), "p1b")}</g>${filled(lightPool(r, 95, 47, 8, 0.55), "p1")}${filled(earth(14, 62, 92, 24), "p1c")}${filled(grit(22, 62, 100), "p0b")}<g class="lk-l2">${filled(lightPool(r, 70, 35, 7, 0.6), "p1c")}</g>${filled(lightPool(r, 60, 29, 6, 0.5), "p0")}${filled(earth(6, 34, 56, 16), "p0b")}`
        ]
            .map((d, i) => svgBox(d, -120, 66, 600, 360, `class="lk-pool lk-p${3 - i}"`))
            .join("");
    };

    const canoeArt = () =>
        filled(
            "M205.5 104.5C209 107 213 113 219 115.5C244 121 286 121 308 114.5C316 112 321 106 325.5 100.5C327 106 325 116 318 123C310 131 296 134.5 268 135C240 135.3 222 132 214 124.5C207 118 204 110 205.5 104.5Z",
            "#6e3533"
        ) +
        filled(
            "M207 113C216 122 236 127.5 268 127.5C298 127.3 315 122 323.5 113C322 118 320.5 121 318 123C310 131 296 134.5 268 135C240 135.3 222 132 214 124.5C210.5 121 208.3 117 207 113Z",
            "#a94f3c"
        ) +
        filled(
            "M211.5 120.5C222 128 240 131.5 262 131.7C288 131.9 303 130 312 126.5C303 132.5 290 134.7 268 135C240 135.3 222 132 214 124.5Z",
            "#e08250"
        ) +
        filled(
            "M206.5 105C222 107.5 243 109.5 266 109.5C290 109.4 310 106 324.5 101.5C320.5 106.6 316 112.3 308 114.8C286 121.3 244 121.3 219 115.8C213 113.5 209.5 108.5 206.5 105Z",
            "#33262a"
        ) +
        filled(
            "M206.5 105C222 107.5 243 109.5 266 109.5C290 109.4 310 106 324.5 101.5C322 104.8 320 107 318 108.6C304 112.5 286 114.3 266 114.4C246 114.3 226 112.6 211.5 110C209.3 108.3 207.8 106.6 206.5 105Z",
            "#7a4536"
        ) +
        stroked("M206.5 105C222 107.5 243 109.5 266 109.5C290 109.4 310 106 324.5 101.5", "#c08058") +
        stroked(
            "M205.8 104.8C209 107.5 213 113.5 219 115.8C244 121.3 286 121.3 308 114.8C316 112.3 321 106.3 325.3 101",
            "#ffbe72",
            1.5
        ) +
        filled("M240 109L244.5 109.2L242.5 119.3L236.5 118.7ZM289 109L293 108.6L295.5 117.8L290 118.7Z", "#c97b4c") +
        stroked("M232 113.5L300 98.5", "#8a5238", 2) +
        filled("M299 100.5C304 96 313 92.5 317.5 93.5C318 97 309 101.5 301 101.8Z", "#b06a44");

    function thingsArt() {
        // all that stands in the clearing
        const r = seededRandom(83);
        let o = filled("M226 170L352 164C356 172 340 178 318 180L250 180C236 178 228 174 226 170Z", "shadow");
        const pre = o;
        o = "";
        // the tent
        o +=
            filled("M8 166L132 164L116 173L30 176Z", "shade") +
            filled("M39 101L93 92L70 167L8 160C20 142 31 121 39 101Z", "#35545a") +
            filled("M39 101L93 92L90 101L37 109Z", "#4c6c6c") +
            filled(
                "M58 104C52 124 42 146 36 163L28 162.2C40 142 50 121 55 104.7ZM76 106C70 128 62 148 57 165.5L49 164.6C60 144 68 126 73 106.5Z",
                "#264248"
            ) +
            filled("M8 160L70 167L71 163C50 162 28 158 11 155.5Z", "#6d5a4c") +
            filled("M93 92L70 167L129 160C118 138 104 114 93 92Z", "#c77f4c") +
            filled("M93 92C95 110 98 140 97 163.8L129 160C118 138 104 114 93 92Z", "#e9a35e") +
            filled("M92.5 104C89 124 84 146 80 165.7L109 162.3C104 142 97 122 92.5 104Z", "#3b2a2c") +
            filled(
                "M92.5 104C97 122 104 142 109 162.3L117 161.4C112 150 107.5 141 102 137C99 126 96 114 92.5 104Z",
                "#ffce84"
            ) +
            filled("M84 163C88 155 97 154 103 160L104 162.9L82 165.4Z", "#7b4a3c") +
            stroked("M93 92L70 167", "#ffce84", 1.3) +
            stroked("M93 92L129 160", "#ffdf9e", 1.6) +
            stroked("M93 88.5V93", "#2a2524", 2) +
            stroked("M93 91L137 158M39 101L-6 152", "#57706c", 0.8) +
            stroked("M137 154V161M-6 149V155M129 157V163M70 164V170", "#2a2524", 1.7) +
            `<g class="lk-day">${stroked("M39.5 100.5L93 91.5", "#fff0c0", 1.5)}</g>`;
        // firewood lower left, stump and axe lower right
        o +=
            filled("M-20 380C10 376 40 378 66 372C60 384 40 392 10 396L-40 400Z", "shadow") +
            log(r, [2, 362], [50, 368], 6.5, 7, -1, {
                mid: "#4b362e",
                lit: "#96593a",
                rim: null,
                face: 0.62,
                cut: "#c98a55"
            }) +
            log(r, [10, 351], [60, 354], 6, 6.5, -1, {
                mid: "#5a3e31",
                lit: "#b86c3c",
                rim: "#ffbe66",
                face: 0.62,
                cut: "#dba060"
            });
        o +=
            filled(
                "M308 368C324 377 338 374 352 366C366 371 380 379 388 388C372 391 352 392 338 388C324 387 314 378 308 368Z",
                "shadow"
            ) +
            filled(
                "M301 346C301 355 299 362 293 369C300 370 304 368 308 366C311 371 317 374 321 375C324 371 327 369 330 368C337 371 345 371 351 368C345 362 343 354 343 345Z",
                "#2b2726"
            ) +
            filled(
                "M301 346C301 355 299 362 293 369C300 370 304 368 308 366C309 368 311 370 313 371.5C315 364 316 356 316 348Z",
                "#8a5236"
            ) +
            filled("M301 346C301 353 300 359 297 364C302 363 305 359 306 354C307 351 307 349 307 347Z", "#e08c4b") +
            filled(
                "M301 345.5C303 341 312 338.5 322.5 338.5C334 338.6 342 341.5 343 345.5C342 350.5 333 353 322 353C311 353 302 350.5 301 345.5Z",
                "#c98b58"
            ) +
            filled(
                "M303 345.5C305 342 313 340 322 340C330 340 336 341 339 343C330 342 318 343 313 346C309 348.5 308 350 307 350.2C304.5 349 303 347.5 303 345.5Z",
                "#efb877"
            ) +
            stroked(
                "M313 346C315 343.6 327 343.3 331 345.6C332 348.5 318 349.6 313 346M308 346.5C309 341.8 329 340.8 336 344.5",
                "#94603c",
                0.8
            ) +
            filled(
                "M318.5 345.5L325 331C329 330 334.5 331.5 337.5 334.5L323.5 347C321.5 347.4 319.5 346.8 318.5 345.5Z",
                "#6f8b8c"
            ) +
            filled("M318.5 345.5L325 331L327 330.8L321.5 346.9C320.3 346.7 319.2 346.3 318.5 345.5Z", "#ffe0a4") +
            filled(
                "M326 332.5C334 324 345 315 355 311C357.5 310.3 359.5 312.5 358 315C350 319 340 327 332 336Z",
                "#6d4433"
            ) +
            filled(
                "M326 332.5C334 324 345 315 355 311C356 310.7 357 311 357.6 311.7C348 316 337 324.5 328.6 334Z",
                "#d98f52"
            );
        // kettle on a flat stone, and the ring of stones
        o +=
            filled("M246 270L282 274L276 279L250 277Z", "#4a3a32") +
            stone(r, 252, 268, 15, 6, -1, 1) +
            filled(
                "M242 262C240 254 243 247 248 245L259 245C264 247 267 254 265 262C262 265 246 265 242 262Z",
                "#22363b"
            ) +
            filled(
                "M242 262C240 254 243 247 248 245L252 245C248 250 247 257 248.5 264.3C245.5 264 243 263.2 242 262Z",
                "#c07448"
            ) +
            filled(
                "M242.3 261C240.7 254 243 248.5 246.5 246C244 251 243.6 257 244.8 263.2C243.6 262.8 242.8 262 242.3 261Z",
                "#ffcf84"
            ) +
            filled(
                "M264.5 252C268 251.5 270 249 271.5 246L274 247C273 252 269 257 265.3 258ZM247.5 245C249 242.5 258 242.5 259.5 245Z",
                "#22363b"
            ) +
            stroked("M247 247C243 236 262 232 262 247", "#35505a", 1.6);
        o += [
            [-37, -9, 11, 6.5, 2],
            [-15, -14, 12, 6, 2],
            [10, -14.5, 11, 5.5, 2],
            [34, -9, 12, 7, 2],
            [-48, 3, 10, 7.5, 1],
            [48, 2.5, 11, 8, 1],
            [-36, 14, 12, 8, -1],
            [37, 14.5, 11.5, 7.5, -1],
            [-12, 21, 13.5, 8, -1],
            [13, 21.5, 11.5, 7.5, -1]
        ]
            .map(([x, y, w, h, k]) =>
                stone(r, 180 + x, 240 + y, w, h, k === 2 ? (x < 0 ? 0.6 : -0.6) : x < -20 ? 0.5 : x > 20 ? -0.5 : 0, k)
            )
            .join("");
        if (inCampView(520)) {
            const x = 486;
            const y = 196;
            const q = (p: Point[]) =>
                p.map((a: Point, i) => (i ? "L" : "M") + round1(a[0] + x) + " " + round1(a[1] + y)).join("") + "Z";
            o +=
                filled(
                    softLine([
                        [x, y + 6, 1],
                        [x + 40, y + 2],
                        [x + 110, y + 10, 1],
                        [x + 132, y + 18],
                        [x + 44, y + 21]
                    ]),
                    "shadow"
                ) +
                filled(
                    q([
                        [24, 9],
                        [27, -14],
                        [34, -24],
                        [43, -39],
                        [58, -44],
                        [71, -43],
                        [88, -33],
                        [93, -21],
                        [102, -9],
                        [101, 10]
                    ]),
                    "#1b373f"
                ) +
                filled(
                    q([
                        [43, -39],
                        [58, -44],
                        [71, -43],
                        [88, -33],
                        [80, -31],
                        [66, -35],
                        [55, -31]
                    ]),
                    "#2d5a5e"
                ) +
                filled(
                    q([
                        [24, 9],
                        [27, -14],
                        [34, -24],
                        [43, -39],
                        [55, -31],
                        [51, -16],
                        [57, -4],
                        [54, 9]
                    ]),
                    "#4f4540"
                ) +
                filled(
                    q([
                        [24, 9],
                        [27, -14],
                        [34, -24],
                        [43, -39],
                        [42, -24],
                        [35, -13],
                        [37, 9]
                    ]),
                    "#94593a"
                ) +
                filled(
                    q([
                        [66, -35],
                        [70, -22],
                        [66, -8],
                        [71, 9],
                        [76, 9],
                        [72, -8],
                        [77, -21],
                        [72, -34]
                    ]),
                    "#152f37"
                ) +
                filled(
                    q([
                        [-9, 10],
                        [-8, -4],
                        [-2, -13],
                        [9, -18],
                        [27, -16],
                        [37, -7],
                        [44, 11]
                    ]),
                    "#1f3a41"
                ) +
                filled(
                    q([
                        [-2, -13],
                        [9, -18],
                        [27, -16],
                        [20, -12],
                        [8, -11]
                    ]),
                    "#4f4540"
                ) +
                filled(
                    q([
                        [-9, 10],
                        [-8, -4],
                        [-2, -13],
                        [8, -11],
                        [6, -2],
                        [11, 10]
                    ]),
                    "#a5633a"
                ) +
                filled(
                    tuft(r, x - 10, y + 12, 6, 13, 1.8) +
                        tuft(r, x + 60, y + 12, 9, 17, 2) +
                        tuft(r, x + 98, y + 12, 7, 14, 2),
                    "#0f2c35"
                );
        }
        if (inCampView(-120)) {
            o +=
                filled("M-214 262C-160 262 -90 250 -40 246C-60 262 -120 276 -190 280L-260 282Z", "shadow") +
                log(r, [-232, 246], [-62, 232], 15, 10, -1, {
                    mid: "#3a322f",
                    lit: "#8c5638",
                    rim: null,
                    face: 0.46,
                    cut: "#d99a5e",
                    edge: "#6b4431"
                }) +
                filled(
                    "M-228 230C-233 224 -234 214 -230 203C-238 210 -241 216 -242 222C-248 214 -256 209 -266 208C-259 213 -254 220 -251 228C-258 226 -266 228 -273 233C-265 233 -257 235 -252 239C-260 243 -265 250 -266 259C-260 252 -254 249 -248 249C-250 257 -249 266 -244 274C-243 266 -240 261 -236 258C-233 264 -227 268 -220 269C-225 262 -227 254 -227 246Z",
                    "#1b272b"
                ) +
                filled(
                    tuft(r, -190, 262, 9, 16, 2) + tuft(r, -120, 256, 7, 13, 2) + tuft(r, -226, 268, 8, 20, 2.2),
                    "c2"
                ) +
                filled(bush(r, -160, 233, 26, 8) + bush(r, -198, 236, 18, 6), "ga");
        }
        o +=
            stone(r, 128, 306, 8, 4.5, 1, 1) +
            stone(r, 240, 316, 6, 3.5, -1, 1) +
            stone(r, 20, 306, 11, 6, 1, 0) +
            stone(r, 116, 178, 6, 3, 1, 1);
        const put = (x: number, y: number, n: number, h: number) => {
            const s = x < 180 ? 1 : -1;
            const d = Math.hypot(x - 180, (y - 246) * 1.9);
            const away = d > 205;
            const ux = (x - 180) / d;
            const uy = (y - 238) / d;
            const l = away ? 0 : h * (1 + d / 130);
            return [
                l
                    ? `M${round1(x - uy * n)} ${round1(y + ux * n * 0.4)}L${round1(x + ux * l)} ${round1(y + uy * l * 0.8 + 1)}L${round1(x + uy * n)} ${round1(y - ux * n * 0.4 + 1)}Z`
                    : "",
                tuft(r, x, y, n, h, 1.7),
                away ? "" : tuft(r, x + s * n * 0.5, y + 0.3, Math.max(2, n - 3), h * 0.8, 1.5),
                away ? "" : tuft(r, x + s * n * 0.75, y + 0.5, 2, h * 0.55, 1.2)
            ];
        };
        const g = ["", "", "", ""];
        [
            [96, 214, 6, 12],
            [84, 219, 4, 8],
            [262, 200, 7, 13],
            [272, 206, 4, 8],
            [252, 197, 3, 7],
            [148, 172, 5, 9],
            [212, 168, 6, 10],
            [78, 262, 6, 13],
            [92, 300, 7, 15],
            [101, 305, 4, 9],
            [300, 262, 7, 14],
            [289, 268, 4, 9],
            [268, 312, 6, 13],
            [150, 330, 5, 12],
            [212, 338, 7, 15],
            [222, 342, 4, 9],
            [60, 236, 5, 10],
            [316, 226, 5, 11],
            [322, 300, 6, 13],
            [44, 292, 6, 14],
            [36, 212, 5, 10],
            [344, 204, 6, 12],
            [128, 354, 6, 14],
            [290, 344, 5, 12],
            [74, 338, 7, 15],
            [246, 366, 6, 14],
            [366, 250, 7, 14],
            [380, 300, 6, 15],
            [-8, 250, 7, 13],
            [-24, 300, 6, 14],
            [396, 216, 5, 11],
            [176, 160, 4, 8]
        ].forEach(([x, y, w, h]) => put(x, y, w, h).forEach((d, i) => (g[i] += d)));
        return (
            plate(pre) +
            svgBox(
                `<g transform="translate(8 38)">${canoeArt()}</g>`,
                200,
                120,
                150,
                60,
                `class="lk-canoe" style="left:200px;top:120px"`
            ) +
            plate(
                o +
                    filled(g[0], "#1b3233") +
                    filled(g[1], "#1d3a3b") +
                    filled(g[2], "#a5693c") +
                    filled(g[3], "#ffbf66")
            )
        );
    }

    function treesArt() {
        // the trees that move
        const r = seededRandom(17);
        let o = "";
        [
            [-312, 129, 420, 80, 2, 0.88],
            [-470, 130, 330, 72, 2],
            [-146, 128, 400, 76, 2, 0.76],
            [-70, 123, 330, 62, 1, 0.76],
            [-26, 125, 410, 68, 2, 0.64],
            [29, 121, 258, 60, 2, 0.6],
            [712, 130, 360, 78, 2, 0.84],
            [930, 130, 400, 86, 2]
        ].forEach(t => {
            if (inCampView(t[0], t[3] * 0.6)) {
                o += swaying(
                    spruceArt(r, t, { fire: t[0] < 180 ? 1 : -1 }) +
                        filled(tuft(r, t[0], t[1] + 5, 9, 14, 2), TREES[t[4]][0]),
                    t[0],
                    t[1],
                    t[2] + 6,
                    t[3] * 1.4,
                    t[3] * 2.8,
                    0.55 + r() * 0.4
                );
            }
        });
        [
            [349, 158, 392, 4.6, 26],
            [392, 150, 330, 3.4, -14],
            [436, 170, 420, 5, 30]
        ].forEach(([x, y, h, w, lean]) => {
            if (inCampView(x, 40)) {
                o += swaying(birch(r, x, y, h, w, lean), x, y, h + 14, 120, 250, 0.9 + r() * 0.4);
            }
        });
        return o;
    }

    function birch(r: Random, x: number, y: number, h: number, w: number, bend: number) {
        const X = (u: number) => x + bend * u * u;
        const at = (u: number) => y - h * u;
        const L = [];
        const R = [];
        const M = [];
        const N = [];
        for (let i = 0; i <= 12; i++) {
            const u = i / 12;
            const k = w * (1 - u * 0.94) * (i ? 1 : 1.5);
            L.push([X(u) - k + (r() - 0.5) * 0.8, at(u)]);
            R.unshift([X(u) + k + (r() - 0.5) * 0.8, at(u)]);
            if (u < 0.74) {
                M.push([X(u) - k * 0.1 + (r() - 0.5) * k * 0.7, at(u)]);
                N.push([X(u) - k * 0.52 + (r() - 0.5) * k * 0.4, at(u)]);
            }
        }
        let m = "";
        let br = "";
        const lv = ["", ""];
        for (let i = 0; i < 16; i++) {
            const u = 0.03 + r() * 0.8;
            const k = w * (1 - u * 0.94);
            const s = r() < 0.5 ? -1 : 1;
            const yy = at(u);
            const z = k * (0.5 + r() * 0.9);
            m += `M${round1(X(u) + s * k)} ${round1(yy)}Q${round1(X(u) + s * (k - z * 0.5))} ${round1(yy - 1.8)} ${round1(X(u) + s * (k - z))} ${round1(yy + 0.3)}Q${round1(X(u) + s * (k - z * 0.5))} ${round1(yy + 1.6)} ${round1(X(u) + s * k)} ${round1(yy + 1.4)}Z`;
        }
        for (let i = 0; i < 19; i++) {
            const u = 0.4 + i * 0.032;
            const s = (i * 5) % 3 > 1 ? 1 : -1;
            const l = h * (0.13 + r() * 0.14) * Math.min(1, (1.16 - u) * 1.9);
            const x0 = X(u);
            const y0 = at(u);
            const x1 = x0 + s * l * 0.6;
            const y1 = y0 - l * (0.4 + r() * 0.5);
            const x2 = x0 + s * l;
            const y2 = y0 - l * 0.25 + r() * 16;
            br += `M${round1(x0)} ${round1(y0)}Q${round1(x1)} ${round1(y1)} ${round1(x2)} ${round1(y2)}`;
            for (let j = 0; j < 4; j++) {
                const q = 0.4 + j * 0.2;
                lv[(i + j) % 2] += leafBunch(
                    r,
                    (1 - q) * (1 - q) * x0 + 2 * q * (1 - q) * x1 + q * q * x2 + (r() - 0.5) * 6,
                    (1 - q) * (1 - q) * y0 + 2 * q * (1 - q) * y1 + q * q * y2,
                    5 + r() * 6,
                    8 + r() * 15
                );
            }
        }
        return (
            filled(lv[0], ["#47704e", "#1b4a50", "#103447", "#0d2822", "#1a5350"]) +
            stroked(br, "#23464c", 1.5) +
            filled(softLine([...L, ...R]), "#23464c") +
            filled(softLine([...L.slice(0, 10), [X(0.84), at(0.84), 1], ...R.slice(3)], true, 0.12), [
                "#a8b7a0",
                "#5f7b7a",
                "#3a5f72",
                "#27463e",
                "#3d7270"
            ]) +
            filled(softLine([...L.slice(0, 10), ...M.slice().reverse()], true, 0.12), [
                "#d5d6b6",
                "#a9a48c",
                "#8f8d80",
                "#6f6a55",
                "#8fa38c"
            ]) +
            filled(softLine([...L.slice(0, 8), ...N.slice().reverse()], true, 0.12), [
                "#f1ebc4",
                "#ffdc9c",
                "#ffcf8c",
                "#d99a5c",
                "#ffdc9c"
            ]) +
            filled(m, "#1b333a") +
            filled(lv[1], ["#5a7941", "#2a5d5d", "#174258", "#12342c", "#27736a"]) +
            filled(tuft(r, x + 2, y + 2, 8, 12, 1.6), "#17383f") +
            filled(tuft(r, x - w - 1, y + 2.5, 3, 7, 1.4), "#a5693c")
        );
    }

    /** the old trunk on the left, and its limbs in front of the sky */
    function trunkArt() {
        const r = seededRandom(29);
        let o = "";
        let d = "";
        let e = "";
        let g = "";
        const L = [];
        const R: Point[] = [];
        const A = [];
        const B = [];
        const C = [];
        const n = 28;
        for (let i = 0; i <= n; i++) {
            const y = 70 - (i / n) * 920;
            const k = 27 - (i / n) * 11 + Math.sin(i * 1.7) * 1.4;
            L.push([4 - k + (r() - 0.5) * 2.4, y]);
            R.push([4 + k + (r() - 0.5) * 2.4, y]);
            A.push([4 + k * 0.3 + (r() - 0.5) * 9, y]);
            if (y > -330) {
                B.push([4 + k * 0.68 + (r() - 0.5) * 6, y]);
            }
            if (y > -210) {
                C.push([4 + k * 0.88 + (r() - 0.5) * 2.6, y]);
            }
        }
        const foot = [
            [37, 88],
            [48, 99],
            [66, 106],
            [84, 112, 1]
        ];
        const strip = (a: Point[], end: Point | null, low: Point[], c: string) =>
            filled(softLine([...a, ...(end ? [end] : []), ...R.slice(0, a.length).reverse(), ...low], true, 0.15), c);
        o += filled(
            softLine(
                [
                    [-30, 96],
                    ...L.slice(0, n),
                    [4, -860, 1],
                    ...R.slice(0, n).reverse(),
                    ...foot,
                    [62, 113],
                    [47, 112, 1],
                    [38, 119],
                    [30, 126, 1],
                    [22, 117],
                    [4, 119],
                    [-12, 126, 1],
                    [-24, 117],
                    [-42, 120],
                    [-62, 124, 1],
                    [-44, 110]
                ],
                true,
                0.15
            ),
            "#0b2029"
        );
        o +=
            strip(A.slice(0, n), [6, -856, 1], [...foot, [60, 111], [44, 109], [34, 120, 1], [22, 100]], "#1a3339") +
            strip(B, [17, -372, 1], [...foot, [62, 110], [46, 106], [32, 100, 1]], "#6b4434") +
            strip(
                C,
                [23, -246, 1],
                [
                    [37, 88],
                    [48, 98.5],
                    [66, 105.5],
                    [84, 112, 1],
                    [62, 108],
                    [44, 102],
                    [34, 92, 1]
                ],
                "#d08148"
            );
        const crack = (x: number, y: number, l: number, w: number) => {
            const q = (r() - 0.5) * 5;
            const z = (r() - 0.5) * 7;
            return `M${round1(x)} ${round1(y)}L${round1(x - w + q * 0.4)} ${round1(y - l * 0.32)}L${round1(x - w * 0.4 + z * 0.5)} ${round1(y - l * 0.6)}L${round1(x + q)} ${round1(y - l)}L${round1(x + w * 0.7 + z * 0.5)} ${round1(y - l * 0.56)}L${round1(x + w + q * 0.3)} ${round1(y - l * 0.26)}Z`;
        };
        for (let i = 0; i < 52; i++) {
            d += crack(-12 + r() * 24, 90 - r() * 880, 14 + r() * r() * 60, 1 + r() * 2.2);
        }
        for (let y = 60; y > -330; y -= 9 + r() * 13) {
            const u = (60 - y) / 390;
            const x = 30 - u * 4;
            e += crack(x - 1 - r() * r() * 13, y, 16 + r() * 30, 0.8 + r() * 1.5);
            if (r() < 0.5) {
                e += `M${round1(x)} ${round1(y - 6)}L${round1(x - 6 - r() * 5)} ${round1(y - 4)}L${round1(x)} ${round1(y - 3)}Z`;
            }
            if (r() < 0.45 && y > -190) {
                g += crack(x - 11 - r() * 5, y, 8 + r() * 14, 0.8 + r());
            }
        }
        o +=
            filled(d, "#081a22") +
            filled(e, "#3f2c28") +
            filled(g, "#d08148") +
            filled("M16 -46L22 -57L29 -58L33 -49L31 -40L24 -36L18 -39Z", "#3f2c28") +
            filled("M20 -46L24 -53L29.5 -52L30.5 -45L26 -40.5L21.5 -41Z", "#0b2029") +
            filled("M27 -57.5L32 -52L33.5 -44L31 -39.5L31 -49Z", "#ffbf66");
        o +=
            filled(
                tuft(r, 14, 124, 7, 16, 2) +
                    tuft(r, 52, 116, 6, 12, 1.8) +
                    tuft(r, -12, 128, 6, 18, 2) +
                    tuft(r, -46, 124, 7, 15, 2),
                "c2"
            ) + filled(tuft(r, 58, 116, 3, 9, 1.6), "#a5693c");
        const limb = (y: number, l: number, drop: number, s = 1) => {
            const q = (u: number) => [4 + s * (10 + (l - 14) * u), y + drop * u * u - Math.sin(u * 3.1) * l * 0.1];
            let a = "";
            let b = "";
            let c = "";
            const n = Math.round(l / 11);
            for (let i = 0; i < n; i++) {
                const u = 0.1 + (0.86 * (i + r() * 0.7)) / n;
                const p = q(u);
                const z = l * (0.2 + 0.2 * Math.sin(0.4 + u * 2.5)) * (0.7 + r() * 0.6);
                const t = hangingBough(r, p[0], p[1], z, s, z * (0.75 + r() * 0.6), 4)();
                if (r() < 0.4) {
                    b += t;
                } else {
                    a += t;
                }
                if (r() < 0.7) {
                    c += hangingBough(r, p[0] + 2 * s, p[1], z * 0.7, -s, z * (0.8 + r() * 0.5), 4)();
                }
            }
            const m = q(0.5);
            const z = q(1);
            const arm = `M${4 - s * 4} ${round1(y - 3)}Q${round1(m[0])} ${round1(m[1] - l * 0.06 - 2)} ${round1(z[0])} ${round1(z[1])}Q${round1(m[0])} ${round1(m[1] - l * 0.06 + 2)} ${4 - s * 4} ${round1(y + 5)}Z`;
            a += hangingBough(r, q(0.8)[0], q(0.8)[1], l * 0.34, s, l * 0.2, 4)();
            return svgBox(
                filled(b, "c1") + filled(c, "#102c36") + filled(arm + a, "#0a2029"),
                -l - 10,
                y - l * 0.3,
                l * 2 + 30,
                l * 0.95,
                `class="lk-limb" style="left:${round1(-l - 10)}px;top:${round1(y + 88 - l * 0.3)}px;transform-origin:${round1(l + 14)}px ${round1(l * 0.3)}px;--a:${s * 1.5}deg;--d:${(-r() * 9).toFixed(1)}s"`
            );
        };
        const near = smallScreen
            ? []
            : [
                  [-206, 84, 30, -1],
                  [-420, 110, 34, -1]
              ];
        return (
            svgBox(o, -70, -860, 170, 1000, `style="left:-70px;top:-772px"`) +
            [[-222, 70, 30], [-306, 92, 26], [-430, 72, 24], [-540, 104, 34], [-660, 96, 30], ...near]
                .map(([x, y, h, side]) => limb(x, y, h, side))
                .join("")
        );
    }

    function frontArt() {
        const r = seededRandom(64);
        const one = (inner: string, x: number, cls: string) =>
            `<svg class="lk-fern lk-${cls}" width="180" height="460" viewBox="${x} 260 180 460" aria-hidden="true">${inner}</svg>`;
        return `<div class="layer lk-front" data-f="1.25">${one(filled(fern(r, 46, 424, 50, 5), "g4") + filled(fern(r, 2, 412, 74, 6) + tuft(r, 62, 420, 8, 30, 2.6) + tuft(r, 88, 424, 6, 20, 2.2), "#081b23"), -20, "fl")}${one(filled(tuft(r, 104, 420, 9, 42, 3) + fern(r, 92, 424, 46, 5), "g4") + filled(fern(r, 136, 412, 68, 6) + tuft(r, 70, 424, 7, 24, 2.4) + tuft(r, 44, 426, 5, 16, 2), "#081b23"), -40, "fr")}</div>`;
    }

    /* ---------- what moves: three small canvases, 20 pictures per second like a paper film.
sky  northern lights, cranes, falling stars · water  the mirror · mist  sheets of mist, gnats, the herd ---------- */
    let campScale = 1;

    let timeNow = 0;

    let timeBefore = 1;

    let progress = 1;

    let canvases: Canvases | null = null;

    let story: Act | null = null;

    let clock = 0;

    let acc = 0;

    let rings: Ring[] = [];

    let nextRing = 3;

    let glow = 0;

    let view: string | undefined = "";

    let sheets: Sheet[] = [];

    let observers: (() => void)[] = [];

    const paths = new Map<string, Path2D>();

    const pathOf = (d: string) => {
        let path = paths.get(d);
        if (!path) {
            path = new Path2D(d);
            paths.set(d, path);
        }
        return path;
    };

    const paint = (g: CanvasRenderingContext2D, d: string | Path2D, c: string) => {
        g.fillStyle = c;
        g.fill(typeof d === "string" ? pathOf(d) : d);
    };

    /** the picture that the water gives back at time t: [the colours of the sky, the things at the shore] */
    function drawReflection(k: number, t: number, bare = false): Reflection {
        const W = halfWidth * 2;
        const make = (): [HTMLCanvasElement, CanvasRenderingContext2D] => {
            const c = document.createElement("canvas");
            c.width = (W + 40) * k;
            c.height = DEEP * k;
            const g = context(c);
            g.setTransform(k, 0, 0, k, (20 + halfWidth - 1000) * k, -LAKE * k);
            return [c, g];
        };
        const [b, g] = make();
        const [m, h] = make();
        const r = seededRandom(303);
        const N = (n: string, i = t) => TONES[n][i];
        const cols = [11, 10, 9, 8, 7, 6, 5, 4].map(i => mixColors(SKY[t][i], SKY[t][3], t === 0 ? 0.06 : 0.12));
        g.fillStyle = cols[0];
        g.fillRect(0, LAKE, 2000, DEEP);
        [11, 20, 29, 38, 48, 60, 76].forEach((y, i) =>
            paint(
                g,
                colourBand(r, LAKE + y, 120, 1.6, 980 - halfWidth, 1020 + halfWidth, halfWidth / 14, 1.2 + i * 0.18),
                cols[i + 1]
            )
        );
        if (t === 2) {
            g.save();
            g.transform(1, 0, 0, -0.17, 0, LAKE + 1);
            milkyWay.forEach((d, i) => paint(g, d, N("way" + i)));
            g.restore();
        }
        const flip = (id: number, s: number, c: string) => {
            h.save();
            h.translate(0, LAKE - 46 * s);
            h.scale(1, -s);
            paint(h, closedAt(ridges[id], -46), c);
            h.restore();
        };
        flip(1, 0.5, mixColors(N("m1"), cols[2], 0.25));
        flip(2, 0.5, N("m2a"));
        flip(3, 0.55, N("m3"));
        h.save();
        h.translate(0, LAKE * 1.7);
        h.scale(1, -0.7);
        paint(h, farShore, N("far"));
        h.restore();
        if (t === 3) {
            paint(
                h,
                softLine([
                    [1043, -14],
                    [1046, -21],
                    [1056, -24.5],
                    [1067, -22],
                    [1072, -14.5],
                    [1069, -7],
                    [1059, -3],
                    [1047, -6]
                ]),
                "#dfe9bd"
            );
            paint(
                h,
                softLine([
                    [1051, -19],
                    [1056, -20],
                    [1058, -16],
                    [1052, -15]
                ]) +
                    softLine([
                        [1060, -11],
                        [1066, -12],
                        [1065, -8],
                        [1060, -7]
                    ]),
                "#b9c99b"
            );
        } // the moon is only in the water
        h.save();
        h.beginPath();
        h.rect(ELK - 400, WATER - 1, 800, 200);
        h.clip();
        const s = 0.86 * (t === 4 ? drawnElkSize : 1);
        const x = ELK + (t === 4 ? drawnElkShift : 0);
        h.translate(x, WATER);
        h.scale(s, -s * (t === 4 ? 0.5 : t === 3 ? 0.56 : 0.64));
        const i = t === 3 ? 4 : t;
        const dark = (c: string) => (t === 3 ? mixColors(c, "#3f8f73", 0.2) : c);
        const part = (l: Shape[], y: number) => {
            h.save();
            h.translate(0, y);
            l.forEach(([d, n]: Shape) => paint(h, d, dark(N(n, i))));
            h.restore();
        };
        if (!bare && t === 3) {
            part(BEAST.ears, 79);
            part(BEAST.head, 79);
        } else if (!bare && t === 4) {
            part(BEAST.body, 0);
            part(BEAST.ears, 0);
            part(BEAST.head, 0);
        } else if (!bare) {
            part(BEAST.head.slice(0, 3), 112);
            part(BEAST.rock, 0);
        }
        h.restore();
        return [b, m];
    }

    function drawWater(C: Canvases, dt: number) {
        const { g, k, c } = C.water;
        const W = c.width;
        const over = 20 * k;
        const calm = [0.9, 1, 0.8, 0.1, 0.55];
        const gust = Math.pow(Math.max(0, Math.sin(clock * 0.48)), 6) * 1.4;
        const A = C.now;
        const B = C.old;
        const stage = C.sky.on;
        const amp = mix(calm[timeBefore], calm[timeNow], progress);
        g.setTransform(1, 0, 0, 1, 0, 0);
        for (let i = 0; i < ROWS; i++) {
            const fresh = progress >= order[i];
            const near = progress < 1 ? Math.max(0, 1 - Math.abs(progress - order[i]) * 9) * 5 : 0;
            const a = (amp * (1 + gust) + near) * (0.5 + (i / ROWS) * 2);
            const dx = Math.round(a * k * (Math.sin(i * 0.93 + clock * 1.5) + 0.7 * Math.sin(i * 2.37 - clock * 2.3)));
            const y = i * ROW * k;
            const h = ROW * k;
            const [base, land] =
                C.bare && story?.dive && order[i] / 0.96 < story.dive(story.t) ? C.bare : fresh ? A : B;
            g.drawImage(base, over + dx, y, W, h, 0, y, W, h);
            if (stage) {
                const s = C.sky;
                const q = s.k;
                const v = (-LAKE - 66 - i * ROW * 4.6 - s.top) * q;
                if (v > 0 && v < s.c.height - 9 * q) {
                    g.drawImage(s.c, 0, v, s.c.width, 7 * q, dx, y, W, h);
                }
            }
            g.drawImage(land, over + dx, y, W, h, 0, y, W, h);
        }
        g.setTransform(k, 0, 0, k, (halfWidth - 1000) * k, -LAKE * k);
        const dash = (x: number, y: number, w: number, h: number) => {
            g.moveTo(x - w / 2, y);
            g.quadraticCurveTo(x - w * 0.1, y - h, x + w / 2, y);
            g.quadraticCurveTo(x + w * 0.1, y + h, x - w / 2, y);
        };
        const path = (x0: number, w0: number, w1: number, y0: number, y1: number, n: number, c: string, s = 1) => {
            g.fillStyle = c;
            g.beginPath();
            for (let i = 0; i < n; i++) {
                const u = i / n;
                const p = 0.5 + 0.5 * Math.sin(clock * (1.1 + (i % 3) * 0.5) * s + i * 2.4);
                if (p > 0.12) {
                    dash(
                        x0 + Math.sin(i * 4.1 + clock * 0.7) * (1 + u * 4),
                        LAKE + mix(y0, y1, u),
                        mix(w0, w1, u) * (0.35 + p * 0.65),
                        0.9 + u * 0.9
                    );
                }
            }
            g.fill();
        };
        const T1 = progress > 0.5 ? timeNow : timeBefore;
        if (T1 === 0) {
            path(1078, 16, 74, 2, 84, 26, "#ffdf9a");
            path(1078, 8, 36, 1, 80, 28, "#fff6d6", 1.2);
        } else if (T1 < 3 || T1 === 4) {
            path(906.5, 4, 8, 7, 30, 6, "#ffcb60");
        }
        if (T1 > 1) {
            g.fillStyle = T1 === 3 ? "#d8ecd2" : "#cfe3ea";
            g.beginPath();
            brightStars.forEach(([x, y, q], i) => {
                if (i % (smallScreen ? 1 : 2) || y > -100) return;
                const p = Math.sin(clock * (0.7 + (i % 5) * 0.22) + i * 1.7);
                const Y = LAKE + 17 + ((-y - 96) / 380) * 66;
                if (p > -0.35 && (Math.abs(x - ELK) > 56 || Y > 20)) {
                    dash(x + (p > 0.6 ? 0.5 : 0), Y, (q > 1 ? 5 : 3) * (0.7 + p * 0.3), T1 === 3 ? 1.1 : 0.8);
                }
            });
            g.fill();
        } else {
            g.fillStyle = mixColors(SKY[T1][10], "#fff0cd", 0.4);
            g.beginPath();
            for (let i = 0; i < halfWidth / 9; i++) {
                const p = Math.sin(clock * 0.8 + i * 2.1);
                if (p > 0.1) {
                    dash(
                        1000 - halfWidth + ((i * 137.3) % (halfWidth * 2)),
                        LAKE + 16 + ((i * 7.7) % 58),
                        9 + p * 16,
                        0.8 + (i % 3) * 0.25
                    );
                }
            }
            g.fill();
        }
        // rings: a fish, a diving bird, or something larger
        rings = rings.filter(q => (q.a += dt / q.life) < 1);
        g.lineCap = "butt";
        for (const q of rings) {
            const R = q.r * (0.1 + 0.9 * Math.sqrt(q.a));
            g.strokeStyle = mixColors(SKY[timeNow][timeNow > 1 ? 11 : 10], "#ffffff", timeNow === 3 ? 0.2 : 0.12);
            g.lineWidth = Math.max(0.2, 1.7 * (1 - q.a));
            for (const [a, b, m] of [
                [0.2, 1.3, 1],
                [1.7, 2.9, 1],
                [3.5, 4.4, 1],
                [4.8, 6, 1],
                [0.5, 2, 0.58],
                [3, 5, 0.58]
            ]) {
                g.beginPath();
                g.ellipse(q.x, q.y, R * m, R * m * 0.24, 0, a + q.x, b + q.x);
                g.stroke();
            }
        }
        if (story && story.water) {
            story.water(g, story.t);
        }
        if (timeNow === 3 && progress > 0.75) {
            const p = clock % 7.3;
            const open =
                story && story.dive && story.dive(story.t) > 0.2
                    ? 0
                    : story && story.shut && story.shut(story.t)
                      ? 0.1
                      : p < 0.16
                        ? 1 - p / 0.16
                        : p < 0.32
                          ? (p - 0.16) / 0.16
                          : 1;
            g.save();
            g.translate(ELK, WATER);
            g.scale(0.86, -0.48);
            g.translate(0, 79 - 127.5);
            g.scale(1, open && Math.max(0.12, open));
            g.translate(Math.sin(clock * 0.33) > 0.5 ? -0.8 : 0, 127.5);
            paint(g, BEAST.eyes, "#e6ffc9");
            g.restore();
        }
    }

    let elkSize = 1;

    let drawnElkSize = 1;

    let elkShift = 0;

    let drawnElkShift = 0;

    let headEdge = 9e3;

    /** the upper end of the free sky. When the heading stands beside the camp (a phone on its side) the lights may use the whole sky and end before it */
    const skyTop = (f = 0.4) => {
        const q = screenHead()?.getBoundingClientRect();
        const up = innerHeight * 0.4;
        const mid = cam.x + 180 * cam.s;
        const side = q && q.left > innerWidth * 0.36 && innerHeight < 500;
        headEdge = side ? 1000 + (q.left - mid) / campScale : 9e3;
        return ((side ? 5 : q ? q.bottom + 12 : innerHeight * 0.14) - (up + (cam.h - up) * f)) / campScale;
    };

    /** the elk stands as tall as the room allows; when the stories rise on the left, it stands on the right */
    const fitElk = () => {
        const s = view === "sky";
        const W = innerWidth;
        const mid = cam.x + 180 * cam.s;
        const low = innerHeight < 500;
        const q = campScale / 0.55;
        const x0 = low ? mid - 34 : W > 700 ? mid - 24 * q : 156;
        const x1 = low ? mid + 62 : W > 700 ? mid + 100 * q : W - 22;
        const room = (x1 - x0) / campScale;
        const e = Math.max(0.42, Math.min(s ? 1.9 : 1, (WATER - skyTop(0.86)) / 172, s ? room / 132 : 9));
        const dx = s ? 1000 + ((x0 + x1) / 2 - mid) / campScale - ELK : 0;
        if (Math.abs(e - elkSize) > 0.03 || Math.abs(dx - elkShift) > 3) {
            elkSize = e;
            elkShift = dx;
            const b = inWorld("#back").style;
            b.setProperty("--lk-e", elkSize.toFixed(2));
            b.setProperty("--lk-dx", elkShift.toFixed(0) + "px");
            return true;
        }
        return false;
    };

    function aurora(g: CanvasRenderingContext2D, t: number) {
        const lim = skyTop();
        const wide = halfWidth / 300;
        for (const b of [BANDS[3], ...BANDS.slice(0, 3)]) {
            const m = halfWidth > 300 ? 1 : 0;
            const x0 = b.me ? ELK + drawnElkShift - 92 * drawnElkSize : mix(b.x0 + 90, 1000 - halfWidth - 60, m);
            const x1 = Math.min(
                headEdge + 10,
                b.me ? ELK + drawnElkShift + 92 * drawnElkSize : mix(b.x1 - 60, 1000 + halfWidth + 60, m)
            );
            const n = b.me ? 15 : Math.round(24 * Math.min(3, 0.6 + wide * 0.5));
            const q: Point = [];
            let x = 0;
            for (let i = 0; i <= n; i++) {
                q.push(x);
                x += Math.max(
                    0.16,
                    1 + 0.8 * Math.sin(i * 1.93 + t * b.s + b.p) + 0.3 * Math.sin(i * 0.7 - t * b.s * 0.6)
                );
            }
            const lay = b.c.map((): Point[][][] => [[], []]);
            const shown = gently(glow * 1.25) * (n + 1);
            const pt = (i: number) => {
                const u = q[i] / q[n];
                const xx = x1 - (x1 - x0) * u;
                return [
                    xx,
                    Math.max(b.y, lim + (b.y > -250 ? (b.y > -150 ? 62 : 24) : -90)) +
                        b.A * Math.sin(u * 6.283 * b.f * 0.7 + t * 0.22 + b.p) +
                        b.A * 0.4 * Math.sin(u * 17 - t * 0.4) +
                        (i % 2 ? 5 : -5) -
                        (b.me ? 0 : 60 * u * (m ? 0.4 : 1)),
                    (b.me ? b.h * drawnElkSize * Math.sin(u * 3.14) ** 0.6 : b.h) *
                        (0.5 + 0.5 * Math.sin(i * 0.83 + t * 0.45 + b.p) ** 2) *
                        (0.55 + 0.45 * Math.sin(u * 3.14)) *
                        gently(shown - i)
                ];
            };
            for (let i = 0; i < Math.min(n, shown); i++) {
                const a = pt(i);
                const z = pt(i + 1);
                [1, 0.66, 0.34, 0.12].forEach((s, c) => {
                    const lid = (y: number) => (c > 1 ? Math.max(y, lim) : y);
                    if (c > 1 && Math.min(a[1], z[1]) < lim + 3) return;
                    lay[c][i % 2].push([
                        [a[0], a[1]],
                        [a[0], lid(a[1] - a[2] * s)],
                        [(a[0] + z[0]) / 2, lid((a[1] + z[1]) / 2 - (a[2] + z[2]) * 0.5 * s - 5 * (1 - c * 0.2))],
                        [z[0], lid(z[1] - z[2] * s)],
                        [z[0], z[1]]
                    ]);
                });
            }
            lay.forEach((two, c) =>
                two.forEach((l, e) => {
                    g.fillStyle = b.c[c][e];
                    g.beginPath();
                    for (const p of l) {
                        p.forEach((w: Point, i: number) => (i ? g.lineTo(w[0], w[1]) : g.moveTo(w[0], w[1])));
                        g.closePath();
                    }
                    g.fill();
                })
            );
        }
    }

    function drawSky(C: Canvases, t: number) {
        const s = C.sky;
        const need = glow > 0.01 || !!story?.sky;
        if (!need && !s.on) return;
        const g = s.g;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, s.c.width, s.c.height);
        s.on = need;
        if (!need) return;
        g.setTransform(s.k, 0, 0, s.k, (halfWidth - 1000) * s.k, -s.top * s.k);
        if (glow > 0.01) {
            aurora(g, t);
        }
        if (story && story.sky) {
            story.sky(g, story.t);
        }
    }

    const cloudOf = (x: number, y: number, w: number, h: number, t: number, p: number) => {
        const q = [[x - w / 2, y, 1]];
        const n = 8;
        for (let i = 1; i < n; i++) {
            const u = i / n;
            const e = Math.sin(u * 3.14);
            q.push([
                x + (u - 0.5) * w * 0.96,
                y - h * e * (0.42 + 0.58 * Math.sin(u * 7 + t * 0.34 + p) ** 2) - (i % 3 === 1 ? h * 0.18 : 0),
                i % 3 === 0 ? 1 : 0
            ]);
        }
        q.push([x + w / 2, y, 1]);
        for (let i = n - 1; i > 0; i -= 2) {
            const u = i / n;
            q.push([x + (u - 0.5) * w * 0.8, y + 1.5 + h * 0.16 * Math.sin(u * 5 + p + t * 0.3)]);
        }
        return new Path2D(softLine(q, true, 0.2));
    };

    function drawMist(C: Canvases, dt: number, t: number) {
        const { g, k, top, c } = C.mist;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, c.width, c.height);
        g.setTransform(k, 0, 0, k, (halfWidth - 1000) * k, -top * k);
        const c1 = mixColors(TONES["mist"][timeBefore], TONES["mist"][timeNow], progress);
        const c2 = mixColors(TONES["mist2"][timeBefore], TONES["mist2"][timeNow], progress);
        sheets.forEach((s, i) => {
            const want = i % 9 < MIST[timeNow] ? 1 : 0;
            s.on += Math.sign(want - s.on) * Math.min(Math.abs(want - s.on), dt * 0.3);
            s.x += s.v * dt;
            const e = halfWidth + s.w;
            if (s.x > 1000 + e) {
                s.x = 1000 - e;
            }
            if (s.on < 0.02 || (timeNow === 3 && s.y > -24 && Math.abs(s.x - ELK) < 60 + s.w / 2)) return;
            const o = gently(s.on);
            const n = timeNow === 3 ? 1 + 0.5 * progress : 1;
            paint(g, cloudOf(s.x, s.y, s.w * (0.5 + 0.5 * o), s.h * o * n, t, s.p), c1);
            paint(g, cloudOf(s.x + s.w * 0.06, s.y + 1.5, s.w * 0.62 * o, s.h * 0.46 * o * n, t * 1.2, s.p + 2), c2);
        });
        if (timeNow > 0) {
            paint(
                g,
                new Path2D(
                    taperedLimb(
                        [0, 1, 2, 3, 4].map(i => [
                            910 + i * i * 1.1 + Math.sin(t * 0.9 - i * 1.3) * i * 0.9,
                            -57 - i * 8
                        ]),
                        0.5,
                        1.9
                    )
                ),
                TONES["mist"][timeNow]
            );
        }
        if (timeNow === 0) {
            g.fillStyle = "#fff3c4";
            g.beginPath();
            for (let i = 0; i < 22; i++) {
                const x = 1040 + Math.sin(t * 0.23) * 16 + Math.sin(t * (1.1 + i * 0.07) + i * 2) * 15;
                const y = -44 + Math.sin(t * (1.7 + i * 0.05) + i) * 13 - i * 0.8;
                g.rect(x, y, 1.3, 1.3);
            }
            g.fill();
        }
        if (story && story.mist) {
            story.mist(g, story.t);
        }
    }

    function frame(dt: number) {
        if (!canvases) return;
        const quiet = still();
        if (quiet) {
            progress = 1;
            glow = timeNow === 4 ? 1 : 0;
            story = null;
            rings = [];
            clock = 3;
        }
        acc += dt;
        if (!quiet && acc < 0.048) return;
        const d = quiet ? 0 : Math.min(acc, 0.1);
        acc = 0;
        clock += d;
        if (progress < 1) {
            progress = Math.min(1, progress + d / 5.5);
            if ((timeNow === 4 || timeBefore === 4) && Math.random() < d * 2.2) {
                rings.push({
                    x: ELK + (Math.random() - 0.5) * 40,
                    y: WATER + 2,
                    r: 60 + Math.random() * 40,
                    a: 0,
                    life: 2.6
                });
            }
        }
        glow = quiet ? glow : Math.max(0, Math.min(1, glow + (timeNow === 4 ? d / 6 : -d / 3)));
        view = world.dataset["view"];
        if (
            timeNow === 4 &&
            (fitElk() || Math.abs(elkSize - drawnElkSize) > 0.02 || Math.abs(elkShift - drawnElkShift) > 1)
        ) {
            const q = quiet ? 1 : Math.min(1, d * 2.5);
            drawnElkSize += (elkSize - drawnElkSize) * q;
            drawnElkShift += (elkShift - drawnElkShift) * q;
            canvases.now = drawReflection(canvases.water.k, 4);
        }
        if (story && (story.t += d) > story.ms / 1000) {
            story = null;
        }
        if (!quiet && timeNow !== 3 && clock > nextRing) {
            nextRing = clock + 5 + Math.random() * 6;
            const x = 1000 + (Math.random() - 0.5) * Math.min(340, halfWidth * 1.6);
            if (Math.abs(x - ELK) > 60) {
                rings.push({ x, y: -16 + Math.random() * 26, r: 16 + Math.random() * 14, a: 0, life: 2.4 });
            }
        }
        drawSky(canvases, clock);
        drawWater(canvases, d);
        drawMist(canvases, d, clock);
    }

    function drawLoon(g: CanvasRenderingContext2D, x: number, y: number, tilt: number, up: number, sink: number) {
        for (const f of [-0.55, 1]) {
            g.save();
            g.beginPath();
            g.rect(x - 60, f > 0 ? y - 60 : y, 120, 60);
            g.clip();
            g.translate(x, y);
            g.scale(1.45, f * 1.45);
            g.translate(0, sink);
            g.rotate(tilt);
            const c = timeNow === 0 ? "#17383c" : timeNow === 1 ? "#0f2831" : "#0a1c26";
            const w = timeNow === 0 ? "#f4efd4" : "#c9d6c6";
            paint(g, LOON.body, c);
            g.save();
            g.translate(up * 1.5, -up * 2.5);
            g.rotate(-up * 0.34);
            paint(g, LOON.neck, c);
            paint(g, "M7 -8h5v1.6h-5z", w);
            paint(g, LOON.eye, "#ff7a45");
            g.restore();
            paint(g, LOON.white, w);
            g.restore();
        }
    }

    const addRing = (x: number, y: number, r = 30, life = 2.4) => rings.push({ x, y, r, a: 0, life });

    const drawWake = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => {
        g.strokeStyle = mixColors(SKY[timeNow][10], "#ffffff", 0.2);
        g.lineWidth = 1.1;
        for (const e of [-1, 1]) {
            g.beginPath();
            g.moveTo(x - 4, y + e);
            g.quadraticCurveTo(x - 24 * s, y + e * 3, x - 52 * s, y + e * 8 * s);
            g.stroke();
        }
    };

    /** a leg with a joint: the fore leg folds back at the knee, the hind leg stands on a bent hock */
    const legPaths = new Map<string, Path2D>();

    const drawLeg = (
        g: CanvasRenderingContext2D,
        x: number,
        y: number,
        a: number,
        up: number,
        hind: number,
        c: string
    ) => {
        a = Math.round(a * 30) / 30;
        up = Math.round(up * 14) / 14;
        const key = [x, a, up, hind].join();
        const known = legPaths.get(key);
        if (known) return paint(g, known, c);
        const go = (p: Point, w: number, l: number) => [p[0] + Math.sin(w) * l, p[1] + Math.cos(w) * l];
        const h = [x, y];
        const k = hind ? go(h, a - 0.28, 21) : go(h, a, 18);
        const q = hind ? go(k, a + 0.14 + up * 0.6, 16) : go(k, a - up * 1.1, 17);
        const f = go(q, a + (hind ? 0.5 : 0.35) - up * 0.6, 3.4);
        const m = hind ? [(h[0] + k[0]) / 2 + 4, (h[1] + k[1]) / 2 - 1] : [(h[0] + k[0]) / 2 + 1, (h[1] + k[1]) / 2];
        const d = new Path2D(
            taperedLimb([h, m, k], hind ? 6.4 : 5, 2.3) +
                taperedLimb([k, [(k[0] + q[0]) / 2, (k[1] + q[1]) / 2], q], 2.2, 1.4) +
                taperedLimb([q, f], 1.7, 2.3)
        );
        legPaths.set(key, d);
        paint(g, d, c);
    };

    function drawMistElk(
        g: CanvasRenderingContext2D,
        x: number,
        s: number,
        step: number,
        turn: boolean,
        deep: number,
        [mid, far, lit]: string[],
        t: number
    ) {
        g.save();
        g.beginPath();
        g.rect(x - 90 * s, -400, 180 * s, 400 + WATER + 4);
        g.clip();
        g.translate(x, WATER + 3 + deep * 112 * s);
        g.scale(s, s);
        const leg = (x: number, p: number, hind: number, c: string) =>
            drawLeg(
                g,
                x,
                hind ? -40 : -36,
                Math.sin(step + p) * 0.36,
                Math.max(0, Math.cos(step + p)) * (turn ? 0 : 0.8),
                hind,
                c
            );
        leg(-15, 2.2, 1, far);
        leg(17, 5.3, 0, far);
        if (!turn) {
            g.save();
            g.translate(5, 1);
            paint(g, HERD.horn, far);
            g.restore();
        }
        paint(g, HERD.body, mid);
        leg(-19, 0, 1, mid);
        leg(13, 3.4, 0, mid);
        if (turn) {
            paint(g, HERD.front, mid);
            g.translate(29, -13);
            g.scale(0.44, 0.44);
            g.translate(0, 2);
            [...BEAST.ears, ...BEAST.head].forEach(([d, n]) => paint(g, d, [mid, far, lit][GHOST_TONE[n]]));
            paint(g, BEAST.eyes, "#f4ffe2");
        } else {
            paint(g, HERD.neck, mid);
            paint(g, HERD.ear, far);
            paint(g, HERD.horn, lit);
            paint(g, HERD.rim, lit);
            paint(g, "M39.5 -65.5h2.4v1.5h-2.4z", far);
        }
        g.restore();
        for (const [dx, w, h, p] of [
            [-10, 150, 11, 1],
            [26, 104, 7, 4]
        ]) {
            paint(
                g,
                cloudOf(
                    x + dx * s,
                    WATER + 7,
                    w * s,
                    h * s * (0.8 + 0.9 * Math.sin(deep * 3.14)),
                    t * 2,
                    p + x * 0.003
                ),
                p === 1 ? far : mixColors(mid, far, 0.5)
            );
        }
    }

    const play = (ms: number, o: Omit<Act, "t" | "ms">) => (story = { t: 0, ms, ...o });

    const inWorld = (q: string) => find(world, q);

    const moments = {
        loon: {
            ms: 12000,
            times: ["dusk", "gold", "night"],
            run() {
                const a = once(() => addRing(1060, 2, 40));
                const b = once(() => addRing(1046, 2, 40));
                const c = once(() => addRing(1076, 5, 14, 1.4));
                play(12000, {
                    water(g: CanvasRenderingContext2D, t) {
                        const y = 1;
                        if (t < 3.8) {
                            const x = mix(1006, 1054, t / 3.8);
                            drawWake(g, x - 16, y + 1, 1);
                            drawLoon(g, x, y, 0, 0, 0);
                        } else if (t < 4.6) {
                            const u = (t - 3.8) / 0.8;
                            a();
                            drawLoon(g, 1054 + u * 8, y, u * 1.1, 0, u * 24);
                        } else if (t > 5.6 && t < 6.9) {
                            c();
                        } else if (t >= 6.9) {
                            b();
                            const u = Math.min(1, (t - 6.9) / 0.6);
                            const x = 1046 + Math.max(0, t - 9.8) * 40;
                            const call = t > 7.7 && t < 9.7 ? Math.min(1, (t - 7.7) * 4, (9.7 - t) * 4) : 0;
                            if (t > 9.8) {
                                drawWake(g, x - 10, y + 1, 0.8);
                            }
                            drawLoon(g, x, y, -(1 - u) * 0.5, call, (1 - u) * 18);
                            if (call > 0.5) {
                                g.strokeStyle = timeNow === 0 ? "#fff6d6" : "#dfe9dc";
                                for (let i = 0; i < 3; i++) {
                                    const q = (t * 1.1 + i / 3) % 1;
                                    g.lineWidth = 1.7 * (1 - q);
                                    g.beginPath();
                                    g.arc(1086, -26, 5 + q * 30, -0.95, 0.1);
                                    g.stroke();
                                }
                            }
                        }
                    }
                });
            }
        },
        cranes: {
            ms: 13000,
            times: ["gold", "dusk", "lights"],
            run() {
                play(13000, {
                    sky(g: CanvasRenderingContext2D, t) {
                        g.fillStyle = ["#113037", "#0c212a", "#1b3a4a", "#1b3a34", "#d6f3e4"][timeNow];
                        const w = halfWidth + 90;
                        for (let i = 0; i < 7; i++) {
                            const s = i % 2 ? 1 : -1;
                            const n = Math.ceil(i / 2);
                            drawCrane(
                                g,
                                1000 - w + (w * 2 * t) / 13 - n * 27 - i * 2,
                                -140 - t * 3.4 + s * n * 11 + Math.sin(t * 1.3 + i) * 2 + n * 2,
                                1.12 - n * 0.05,
                                t * 6 + i * 0.9
                            );
                        }
                    }
                });
            }
        },
        twins: {
            ms: 5000,
            times: ["night", "lights"],
            run() {
                const a = once(() => {
                    addRing(1046, -8, 40, 2.8);
                    addRing(1046, -8, 22, 2);
                });
                play(5000, {
                    sky(g, t) {
                        if (t < 1.7) {
                            starRunner(g, [868, -420], [1062, -100], t / 1.7, 190, 2.8);
                        }
                        if (t > 2.6 && t < 3.8) {
                            starRunner(g, [1160, -360], [1040, -190], (t - 2.6) / 1.2, 90, 1.5);
                        }
                    },
                    water(g, t) {
                        if (t < 1.7) {
                            const u = t / 1.7;
                            const x = mix(868, 1062, u);
                            const y = mix(24, -26, u);
                            fillPolygon(
                                g,
                                [
                                    [x + 7, y - 2],
                                    [x - 2, y - 1.4],
                                    [x - 26, y + 8],
                                    [x - 3, y + 1.4]
                                ],
                                "#e8f2dc"
                            );
                        }
                        if (t > 1.6) {
                            a();
                        }
                        if (t > 1.7 && t < 2.6) {
                            for (let i = 0; i < 6; i++) {
                                const u = (t - 1.7) / 0.9;
                                const x = 1046 + (i - 2.5) * 9 * u;
                                const y = -10 - Math.sin(u * 3.1) * (16 - Math.abs(i - 2.5) * 3);
                                fillPolygon(
                                    g,
                                    [
                                        [x - 1.2, y],
                                        [x, y - 2.4],
                                        [x + 1.2, y],
                                        [x, y + 1.6]
                                    ],
                                    "#fff4d6"
                                );
                            }
                        }
                    }
                });
            }
        },
        eyes: {
            ms: 7000,
            times: ["dusk", "night"],
            run() {
                play(7000, {});
                running.later(() => addRing(ELK, WATER + 2, 74, 3.4), 300);
                const e = inWorld(".lk-eyes");
                const a = inWorld(".lk-ears");
                const h = [
                    [0, 0],
                    [0, 0.1],
                    [0.5, 0.16],
                    [0.45, 0.25],
                    [1.5, 0.31],
                    [1.5, 0.55],
                    [0.08, 0.565],
                    [1.5, 0.59],
                    [1.5, 0.78],
                    [0, 0.84],
                    [0, 1]
                ];
                running.animate(
                    e,
                    h.map(([s, offset]) => ({ transform: `scale(1.5,${s})`, offset })),
                    { duration: 7000 }
                );
                [0, 96].forEach(y =>
                    running.animate(
                        inWorld(y ? ".lk-head" : ".lk-rock"),
                        [0, 0, -5, -5, -4, 0].map((d, i) => ({
                            transform: `translateY(${y + d}px)`,
                            offset: [0, 0.12, 0.32, 0.7, 0.8, 1][i],
                            easing: "ease-in-out"
                        })),
                        7000
                    )
                );
                running.animate(
                    a,
                    [
                        { transform: "none" },
                        { transform: "none", offset: 0.44 },
                        { transform: "rotate(5deg)", offset: 0.47 },
                        { transform: "none", offset: 0.5 },
                        { transform: "rotate(-3deg)", offset: 0.53 },
                        { transform: "none", offset: 0.57 },
                        { transform: "none" }
                    ],
                    7000
                );
            }
        },
        herd: {
            ms: 13000,
            times: ["night", "mirror"],
            run() {
                // antlers come out of the mist, they cross, look at us and wade down into the lake
                const from = [
                    [770, 938, 0.6, 1.7],
                    [700, 872, 0.98, 0],
                    [880, 1062, 1.14, 3.1]
                ];
                from.forEach(([, b], i) => running.later(() => story && addRing(b, WATER + 6, 46), 10200 + i * 500));
                play(13000, {
                    mist(g, t) {
                        from.forEach(([a, b, s, p], i) => {
                            const u = Math.min(1, t / 7.2);
                            const deep = Math.max(1 - gently((t - i * 0.35) / 2.4), gently((t - 9.7 - i * 0.4) / 2.2));
                            if (deep < 1) {
                                drawMistElk(
                                    g,
                                    mix(a, b, u),
                                    s,
                                    u < 1 ? ((b - a) * u) / s / 10 + p : p,
                                    t > 7.7 + i * 0.3,
                                    deep,
                                    GHOST[timeNow] || GHOST[2],
                                    t
                                );
                            }
                        });
                    }
                });
            }
        },
        boat: {
            ms: 15000,
            times: ["mirror"],
            run() {
                // our canoe lies on the bank. In the water the elk dives, and then somebody rows our canoe away
                const lamp = inWorld(".lk-lamp");
                const boat = inWorld(".lk-canoe");
                const D = 15000;
                running.animate(
                    lamp,
                    [{ opacity: 1 }, { opacity: 0, offset: 0.05 }, { opacity: 0, offset: 0.9 }, { opacity: 1 }],
                    D
                );
                running.animate(
                    boat,
                    [
                        { transform: "none" },
                        { transform: "none", offset: 0.8 },
                        { transform: "rotate(-1.6deg)", offset: 0.84 },
                        { transform: "rotate(1.2deg)", offset: 0.88 },
                        { transform: "rotate(-.6deg)", offset: 0.92 },
                        { transform: "none" }
                    ],
                    D
                );
                if (canvases) {
                    canvases.bare = drawReflection(canvases.water.k, 3, true);
                }
                const a = once(() => addRing(ELK, WATER + 14, 60, 3));
                const b = once(() => addRing(ELK, WATER + 14, 60, 3));
                play(D, {
                    shut: t => t > 0.5,
                    dive: t => gently((t - 1) / 1.6) * (1 - gently((t - 12.6) / 1.8)),
                    water(g: CanvasRenderingContext2D, t) {
                        if (t > 1.4) {
                            a();
                        }
                        if (t > 12.8) {
                            b();
                        }
                        const x = 1268 - 146 * gently((t - 1.6) / 9);
                        const gone = gently((t - 11.4) / 1.2);
                        const light = t < 11;
                        const S = 0.94;
                        if (gone === 1) return;
                        const sway = Math.sin(t * 1.3);
                        const p = Math.sin(t * 1.9);
                        g.save();
                        g.beginPath();
                        for (let i = 0; i < 34; i++) {
                            if (order[i] / 0.96 >= gone) {
                                g.rect(x - 90, WATER + i * 2, 180, 2);
                            }
                        }
                        g.clip();
                        g.translate(x, -35);
                        g.scale(-S, -S * 0.9);
                        g.rotate(sway * 0.02);
                        const lit = "#b4ecc0";
                        const mid = "#478f70";
                        const dark = "#0c2a23";
                        paint(g, ROWER[1], mid);
                        paint(g, ROWER[2], lit);
                        paint(
                            g,
                            softLine([
                                [-28, -42, 1],
                                [-19, -44],
                                [-17, -51],
                                [-11, -52.5],
                                [-8, -44],
                                [1, -42, 1]
                            ]),
                            "#2f6b55"
                        );
                        paint(g, ROWER[3], lit);
                        paint(g, ROWER[4], "#a24f3a");
                        paint(g, ROWER[5], "#6d3530");
                        paint(g, ROWER[6], "#f0b27a");
                        g.save();
                        g.translate(11, -33);
                        g.rotate(-0.16 + p * 0.12);
                        paint(g, "M-1.2 -15H1.2V24H-1.2Z", lit);
                        paint(g, "M-1.2 22H1.2L4 28L3.4 44H-3.4L-4 28Z", lit);
                        g.restore();
                        paint(g, ROWER[0], mid);
                        fillPolygon(
                            g,
                            [
                                [38, -20],
                                [40, -20],
                                [40, -52],
                                [38, -52]
                            ],
                            lit
                        );
                        fillPolygon(
                            g,
                            [
                                [38, -52],
                                [51, -52],
                                [51, -50.4],
                                [38, -50.4]
                            ],
                            lit
                        );
                        g.translate(50, -50.4);
                        g.rotate(sway * 0.16);
                        if (light) {
                            paint(g, "M-9 13L-5 3L5 3L9 13L5 23L-5 23Z", "#6f6a34");
                        }
                        paint(g, "M-3.5 3L3.5 3L5 6L-5 6ZM-5 18L5 18L4 20.5L-4 20.5Z", dark);
                        paint(g, "M-4.3 6H4.3L4.6 18H-4.6Z", light ? "#ffcb60" : "#1a332a");
                        if (light) {
                            paint(g, "M-2 9H2L2.4 17H-2.4Z", "#fff2c4");
                        }
                        g.restore();
                        if (light) {
                            g.fillStyle = "#ffcb60";
                            for (let i = 0; i < 4; i++) {
                                g.fillRect(x - 50 - i + Math.sin(t * 3 + i * 2) * 3, 6 + i * 4, 8 - i, 1.2);
                            }
                        }
                    }
                });
            }
        }
    };

    function setup() {
        const add = (q: string, y: number, h: number, k: number): Surface => {
            const c = find<HTMLCanvasElement>(world, q);
            const g = context(c);
            c.width = halfWidth * 2 * k;
            c.height = h * k;
            c.style.cssText = `left:${1000 - halfWidth}px;top:${y}px;width:${halfWidth * 2}px;height:${h}px;transform-origin:${halfWidth}px ${-y}px`;
            return { c, g, k, top: y };
        };
        const d = Math.min(2, window.devicePixelRatio || 1);
        const small = smallScreen;
        const water = add(".lk-water canvas", LAKE, DEEP, small ? d : 1);
        const first = drawReflection(water.k, timeNow);
        canvases = {
            water,
            sky: add(".lk-stage canvas", -640, 600, small ? Math.min(1.5, d) : 1),
            mist: add(".lk-mist canvas", -186, 232, small ? Math.min(1.5, d) : 1),
            now: first,
            old: first
        };
        const r = seededRandom(37);
        sheets = Array.from({ length: Math.round(9 * Math.max(1, halfWidth / 300)) }, (_, i) => ({
            x: 1000 - halfWidth + r() * halfWidth * 2,
            y: i % 9 > 6 ? 8 + r() * 14 : -42 + r() * 30,
            w: 90 + r() * 130,
            h: 6 + r() * 11,
            v: (2 + r() * 5) * (r() < 0.25 ? -1 : 1),
            p: r() * 6,
            on: 0
        }));
    }

    /** half of the drawn width. A phone gets only what it can show; on its side the camp stands left, so more is needed on the right */
    const measureWidth = () => {
        smallScreen = innerWidth <= 500;
        // The keyboard changes the height, so the width must not depend on it
        return smallScreen
            ? 390
            : Math.min(
                  1000,
                  innerHeight < 500 ? 1000 : Math.round(innerWidth / 2 / (innerWidth < 760 ? 0.62 : 1)) + 80
              );
    };

    let sized = 0;

    const resize = () => {
        clearTimeout(sized);
        sized = running.later(() => {
            if (measureWidth() !== halfWidth) {
                kit.rebuild?.();
            }
        }, 300);
    };

    return {
        name: "The mirror lake",
        times: [
            { key: "gold", name: "The long evening" },
            { key: "dusk", name: "The sun lets go" },
            { key: "night", name: "Ice stars" },
            { key: "mirror", name: "The mirror hour" },
            { key: "lights", name: "The old one stands up" }
        ],
        back() {
            halfWidth = measureWidth();
            return (
                layer("sky", 0.35, wideSheet(skyArt(), -1180, 1320)) +
                layer(
                    "starfield",
                    0.3,
                    starArt() +
                        `<svg class="lk-moon" width="60" height="60" viewBox="1090 -140 60 60" aria-hidden="true"><path d="M1136 -112C1141 -97 1131 -83.5 1117.5 -84C1107.5 -84.5 1100.5 -92 1100 -101.5C1104.5 -94 1110.5 -90.5 1118 -91C1127.5 -91.6 1134.5 -99 1136 -112Z" fill="#fff0cc"/></svg>`
                ) +
                layer("stage", 0.4, "<canvas></canvas>") +
                layer(
                    "suns",
                    0.4,
                    `<svg class="lk-sun" width="90" height="90" viewBox="-45 -45 90 90" aria-hidden="true"><path d="${softLine(
                        [
                            [-34, 2],
                            [-27, -23],
                            [-3, -35],
                            [24, -26],
                            [35, -2],
                            [27, 22],
                            [3, 34],
                            [-23, 26]
                        ]
                    )}" fill="#ffe9ae"/><path d="${softLine([
                        [-26, 3],
                        [-21, -17],
                        [-2, -27],
                        [18, -20],
                        [27, -1],
                        [21, 17],
                        [2, 27],
                        [-18, 20]
                    ])}" fill="#fff9e2"/></svg>`
                ) +
                layer("clouds", 0.42, cloudArt()) +
                layer("m1", 0.45, wideSheet(hills(1), -200, 380)) +
                layer("m2", 0.58, wideSheet(hills(2), -200, 380)) +
                layer("m3", 0.72, wideSheet(hills(3), -120, 300)) +
                layer("water", 0.86, "<canvas></canvas>") +
                layer("shore", 0.86, wideSheet(shoreArt(), -120, 90)) +
                layer("island", 0.86, islandArt()) +
                layer("trees", 0.95, wideSheet(headlands(), -300, 380)) +
                layer("mist", 0.9, "<canvas></canvas>")
            );
        },
        floor: () =>
            plate(groundArt(), -340, 1480) +
            treesArt() +
            lightArt() +
            `<svg class="lk-people" width="600" height="420" viewBox="-120 66 600 420" style="left:-120px;top:66px"></svg>` +
            thingsArt() +
            trunkArt(),
        fore: frontArt,
        enter() {
            running.stop();
            inWorld("#back").insertAdjacentHTML("beforeend", toneSheet());
            timeBefore = timeNow;
            progress = 1;
            story = null;
            rings = [];
            view = world.dataset["view"];
            setup();
            running.listen(window, "resize", resize);
            // the long flat shadows of the people, away from the fire
            const out = inWorld(".lk-people");
            const c = toneNumber("shade");
            const shadow = ({ x, y, s }: { x: number; y: number; s: number }) => {
                const by = y + 44 * s;
                const d = Math.hypot(x - 180, (by - 238) * 1.8) || 1;
                const ux = (x - 180) / d;
                const uy = ((by - 238) * 1.8) / d;
                return softLine(
                    [
                        [-6, 0],
                        [-3, 25],
                        [16, 31, 1],
                        [38, 24],
                        [62, 19],
                        [75, 8, 1],
                        [84, 12],
                        [98, 9],
                        [101, -2],
                        [95, -11],
                        [82, -11],
                        [75, -8, 1],
                        [60, -20],
                        [36, -23],
                        [14, -30, 1],
                        [-3, -24]
                    ].map(([a, w, c]) => [x + (ux * a - uy * w) * s, by + (uy * a + ux * w) * s * 0.52, c]),
                    true,
                    0.17
                );
            };
            let had = "";
            const back = inWorld("#back");
            const tell = () => {
                if (inWorld("#camp").style.transform) {
                    campScale = Math.max(0.55, Math.min(1, cam.s / 1.04));
                    back.style.setProperty("--lk-k", campScale.toFixed(3));
                    back.style.setProperty(
                        "--lk-m",
                        (((cam.h - innerHeight * 0.4) / campScale + 83) * 0.56).toFixed(1) + "px"
                    ); /* the moon keeps its place in the antlers */
                }
                const d = (kit.people?.() ?? []).map(shadow).join("");
                if (d !== had) {
                    had = d;
                    out.innerHTML = `<path class="lk-c${c}" fill="currentColor" d="${d}"/>`;
                }
            };
            const o = new MutationObserver(tell);
            o.observe(inWorld("#camp"), { attributes: true, attributeFilter: ["style"], childList: true });
            observers = [() => o.disconnect()];
            tell();
        },
        leave() {
            running.stop();
            observers.forEach(f => f());
            observers = [];
            world.querySelectorAll("#back > style").forEach(e => e.remove());
            ["--lk-e", "--lk-dx", "--lk-k", "--lk-m"].forEach(n => inWorld("#back").style.removeProperty(n));
            releaseCanvases(world);
            canvases = null;
            elkSize = drawnElkSize = 1;
            elkShift = drawnElkShift = 0;
            story = null;
            rings = [];
        },
        time(i, jump) {
            if (!canvases) return;
            if (i === 4) {
                fitElk();
                drawnElkSize = elkSize;
                drawnElkShift = elkShift;
            }
            if (jump) {
                timeNow = timeBefore = i;
                progress = 1;
                glow = i === 4 ? 1 : 0;
                story = null;
                rings = [];
                canvases.now = canvases.old = drawReflection(canvases.water.k, i);
                sheets.forEach((s, n) => (s.on = n % 9 < MIST[i] ? 1 : 0));
                acc = 1;
                void world.offsetWidth;
            } else if (i !== timeNow) {
                timeBefore = timeNow;
                timeNow = i;
                progress = 0;
                story = null;
                canvases.old = canvases.now;
                canvases.now = drawReflection(canvases.water.k, i);
            }
            frame(0);
        },
        frame,
        moments
    };
};
