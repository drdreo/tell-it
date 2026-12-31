/* A mountain in Japan, late autumn. The mist in the valley is a dragon asleep around a moon much too large. Prefix mo- */

import { Point, clamp, mix } from "./drawing";
import { CreateForest } from "./forest.types";
import { campSlot, context, find, releaseCanvases, title } from "./page";
import { createRunning } from "./running";
export { styles } from "./mountain.styles";

type TimeKey = "day" | "dusk" | "night" | "witching" | "dawn";
/** rf, r0 and r1: ridges from far to near, d0 to d3: the dragon from dark to light, b0 to b2: bamboo, l0 to l2: leaves */
type Colour =
    | "ink"
    | "sun"
    | "moon"
    | "halo"
    | "rf"
    | "r0"
    | "r1"
    | "bar"
    | "d0"
    | "d1"
    | "d2"
    | "d3"
    | "eye"
    | "b0"
    | "b1"
    | "b2"
    | "mist"
    | "mist2"
    | "l0"
    | "l1"
    | "l2";
type Changing = (typeof NUMBERS)[number];

/** How it looks at a time of day */
interface Goal extends Record<Changing, number> {
    /** The dragon from neck to tail */
    spine: Point[];
    /** How far the big head has sunk behind the ridge. Without it: it stays where it is */
    sink?: number;
    c: Record<Colour, string>;
}

/** The same at any moment between two times */
interface State extends Omit<Goal, "c"> {
    c: Record<Colour, number[]>;
}

/** A place on the body. nx and ny: to its back, a: direction, w: half its width, s: -1 to 1, turns the back to the front */
interface Joint {
    x: number;
    y: number;
    nx: number;
    ny: number;
    a: number;
    w: number;
    s: number;
}

/** Paths of a group of cedars, sorted by tone. side: from where the light comes */
interface Trees {
    trunk: string;
    dark: string;
    light: string;
    snow: string;
    side: number;
}

type Monkey = ReturnType<typeof monkey>;

/** Dark, light, snow and warm side of a rock */
interface Rock {
    d: string;
    l: string;
    s: string;
    w: string;
}

/** Something that happens now. a: its age, l: how long it takes, both in seconds */
interface Act {
    a: number;
    l: number;
    f: (a: number, dt: number) => void;
}

/** x: where it is, s: speed, f: strength */
interface Gust {
    x: number;
    s: number;
    f: number;
}

/** b: how much it bends, v: how fast that changes */
interface Culm {
    x: number;
    y: number;
    h: number;
    w: number;
    lean: number;
    b: number;
    v: number;
    p: number;
    /** Height on the culm, side, size, light or dark */
    tufts: number[][];
}

/** A leaf or a flake in the air. s: size, v: speed down, vx: speed to the left */
interface Bit {
    x: number;
    y: number;
    s: number;
    p: number;
    v: number;
    vx?: number;
    c: Colour;
    snow?: boolean;
}

const short = (v: number) => +v.toFixed(1);

const pair = (p: Point) => short(p[0]) + " " + short(p[1]);

const polygon = (p: Point[]) => "M" + p.map(pair).join("L") + "Z";

/** closed soft contour through points. A point with a third value is a corner */
const softShape = (p: Point[]) => {
    const n = p.length;
    const m = (a: Point, b: Point) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let s = "M" + pair(m(p[n - 1], p[0]));
    p.forEach((q: Point, i) => {
        const e = m(q, p[(i + 1) % n]);
        s += q[2] ? "L" + pair(q) + "L" + pair(e) : "Q" + pair(q) + " " + pair(e);
    });
    return s + "Z";
};

/** Catmull-Rom: n steps between the points */
const curveThrough = (p: Point[], n = 6) => {
    const o = [];
    for (let i = 0; i < p.length - 1; i++) {
        const a = p[Math.max(0, i - 1)];
        const b = p[i];
        const c = p[i + 1];
        const d = p[Math.min(p.length - 1, i + 2)];
        for (let k = 0; k < n; k++) {
            const t = k / n;
            o.push(
                [0, 1].map(
                    j =>
                        0.5 *
                        (2 * b[j] +
                            (c[j] - a[j]) * t +
                            (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
                            (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)
                )
            );
        }
    }
    o.push(p[p.length - 1]);
    return o;
};

/** one maple leaf with seven fingers */
const LOBES = [
    [0, 1],
    [0.36, 0.34],
    [0.72, 0.9],
    [1.06, 0.3],
    [1.42, 0.66],
    [1.8, 0.24],
    [2.2, 0.4],
    [2.8, 0.12]
];

const mapleLeaf = (x: number, y: number, s: number, a: number) => {
    const o = [];
    for (const [t, l] of LOBES) {
        o.push([x + Math.sin(a + t) * s * l, y - Math.cos(a + t) * s * l]);
    }
    for (const [t, l] of LOBES.slice(1).reverse()) {
        o.push([x + Math.sin(a - t) * s * l, y - Math.cos(a - t) * s * l]);
    }
    return polygon(o);
};

const heightAt = (p: Point[], x: number) => {
    for (let i = 1; i < p.length; i++) {
        if (x <= p[i][0]) {
            const a = p[i - 1];
            const b = p[i];
            return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
        }
    }
    return p[p.length - 1][1];
};

const path = (c: string, d: string) => `<path class="mo-${c}" d="${d}"/>`;

const drawing = (inner: string, c = "", h = 600) => `<svg width="2000" height="${h}" class="${c}">${inner}</svg>`;

const layer = (c: string, f: number, inner: string) => `<div class="layer mo-${c}" data-f="${f}">${inner}</div>`;

const noTrees = (side: number): Trees => ({ trunk: "", dark: "", light: "", snow: "", side });

/* ---------- the mountain on the left with its steps ---------- */
const MOUNTAIN_EDGE = [
    [-20, -210],
    [240, -250],
    [400, -318],
    [500, -352],
    [570, -338],
    [640, -276],
    [710, -226],
    [770, -192],
    [812, -150],
    [850, -122],
    [884, -92],
    [918, -58],
    [952, -40],
    [1000, -22],
    [1060, -6],
    [1110, 24],
    [1180, 70],
    [1280, 150],
    [1400, 300]
];

const EAST_EDGE = [
    [900, 290],
    [1000, 130],
    [1080, 36],
    [1160, -12],
    [1230, -52],
    [1300, -112],
    [1370, -148],
    [1450, -232],
    [1540, -276],
    [1640, -330],
    [1780, -300],
    [2020, -350]
];

const STEPS = [
    [934, -28],
    [897, -44],
    [869, -61],
    [889, -80],
    [851, -97],
    [829, -118],
    [845, -134],
    [806, -155],
    [778, -178],
    [790, -198],
    [735, -226],
    [697, -254],
    [660, -283],
    [610, -318],
    [560, -345]
];

const lantern = (x: number, y: number, s: number) => {
    const q = (a: number, b: number) => [x + a * s, y + b * s];
    return {
        stone:
            polygon([
                q(-5, 0),
                q(-4.4, -2.4),
                q(-1.9, -3),
                q(-1.6, -9),
                q(-4.6, -10.6),
                q(-4.2, -12),
                q(4.1, -12),
                q(4.7, -10.8),
                q(1.7, -9),
                q(1.9, -3),
                q(4.6, -2.2),
                q(5.2, 0)
            ]) +
            polygon([
                q(-7.4, -18.6),
                q(-3, -21.6),
                q(-0.9, -24.6),
                q(0.9, -24.4),
                q(3.2, -21.4),
                q(7.6, -18.2),
                q(4.4, -17.6),
                q(-4.2, -17.8)
            ]) +
            polygon([q(-3.4, -12), q(-3.2, -17.8), q(-2.2, -17.8), q(-2.2, -12)]) +
            polygon([q(3.4, -12), q(3.2, -17.8), q(2.1, -17.8), q(2.2, -12)]),
        box: polygon([q(-3, -11.6), q(-3, -18), q(3, -18), q(3, -11.6)]),
        snow: softShape([q(-7.6, -18.8), q(-3, -23), q(0, -26.5), q(3.4, -23), q(7.8, -18.4), q(2, -20.6)])
    };
};

const HILL_EDGE = [
    [-20, -40],
    [300, -70],
    [520, -60],
    [700, -84],
    [800, -72],
    [880, -50],
    [960, -62],
    [1040, -46],
    [1110, -30],
    [1180, -52],
    [1270, -66],
    [1400, -50],
    [1560, -92],
    [1700, -70],
    [2020, -100]
];

/* ---------- near: the bank, the hot spring, the bridge ---------- */
const BANK_EDGE = [
    [-20, -20],
    [300, -8],
    [560, -14],
    [740, -4],
    [800, 2],
    [870, 0],
    [930, 9],
    [1000, 12],
    [1050, 14],
    [1078, 24],
    [1104, 52],
    [1130, 96],
    [1152, 150],
    [1200, 196],
    [1300, 226],
    [1500, 236],
    [1760, 230],
    [2020, 240]
];

/* ---------- the roof of maple leaves. It comes down in the night ---------- */
const BOUGHS = [
    [
        [1330, -760],
        [1210, -440],
        [1120, -296],
        [1040, -256],
        [960, -248],
        [900, -232]
    ],
    [
        [1120, -296],
        [1086, -240],
        [1070, -206]
    ],
    [
        [1040, -256],
        [1004, -226],
        [978, -212]
    ],
    [
        [640, -640],
        [730, -380],
        [796, -268],
        [846, -244],
        [890, -240]
    ],
    [
        [796, -268],
        [806, -214],
        [826, -178]
    ],
    [
        [1210, -440],
        [1190, -260],
        [1172, -186],
        [1180, -140]
    ],
    [
        [1210, -440],
        [1290, -270],
        [1390, -206],
        [1500, -190]
    ],
    [
        [730, -380],
        [640, -262],
        [560, -214],
        [470, -196]
    ],
    [
        [1390, -206],
        [1420, -160],
        [1470, -136]
    ],
    [
        [640, -262],
        [610, -196],
        [570, -160]
    ]
];

const CROWNS = [
    [470, 300, 1],
    [740, 250, 2],
    [905, 190, 3],
    [1062, 190, 4],
    [1222, 200, 5],
    [1480, 330, 6]
];

/* ---------- who else is here ---------- */
const monkey = (x: number, y: number, k: number, m: number) => {
    const q = (p: Point[]) => p.map((a: Point) => [x + a[0] * k * m, y + a[1] * k, a[2]]);
    const arc = (a: number, b: number) =>
        softShape(
            q([
                [a - 2, b],
                [a, b + 1.5],
                [a + 2, b],
                [a, b + 0.6]
            ])
        );
    return {
        fur: softShape(
            q([
                [-17, 3, 1],
                [-15, -5],
                [-10, -10],
                [-12, -17],
                [-10, -24],
                [-4, -29],
                [3, -29],
                [9, -25],
                [12, -17],
                [10, -10],
                [15, -5],
                [18, 3, 1]
            ])
        ),
        fur2:
            softShape(
                q([
                    [4, 3, 1],
                    [7, -8],
                    [9, -16],
                    [6, -25],
                    [9, -25],
                    [12, -17],
                    [10, -10],
                    [15, -5],
                    [18, 3, 1]
                ])
            ) +
            softShape(
                q([
                    [-10, -13],
                    [-13, -15, 1],
                    [-10, -9],
                    [-6, -7]
                ])
            ),
        face: softShape(
            q([
                [-7, -18],
                [-5, -22],
                [-1, -20.5],
                [3, -22],
                [5, -18],
                [4, -12],
                [1, -8],
                [-3, -8],
                [-6, -12]
            ])
        ),
        nose: softShape(
            q([
                [-4, -13],
                [-1, -15],
                [2, -13],
                [1.4, -9.4],
                [-1, -8.4],
                [-3.4, -9.6]
            ])
        ),
        eyes: arc(-4, -17) + arc(1.6, -17),
        snow: softShape(
            q([
                [-11, -24, 1],
                [-6, -31],
                [2, -34],
                [8, -30],
                [11, -23, 1],
                [5, -26.5],
                [-3, -27]
            ])
        ),
        ring: softShape(
            q([
                [-24, 3, 1],
                [-10, 0.6],
                [12, 0.8],
                [27, 3.4, 1],
                [10, 5.4],
                [-10, 5]
            ])
        )
    };
};

const MONKEYS = [
    [838, 37, 0.92, 1],
    [884, 38, 1.02, -1],
    [862, 44, 0.62, 1]
];

function bathingMonkeys() {
    const all = MONKEYS.map(([x, y, k, m]) => monkey(x, y, k, m));
    const j = (k: keyof Monkey) => all.map(q => q[k]).join("");
    return (
        drawing(
            path("ring", j("ring")) +
                path("fur", j("fur")) +
                path("fur2", j("fur2")) +
                path("face", j("face")) +
                path("nose", j("nose")) +
                path("shut", j("eyes")) +
                path("cap2", j("snow")),
            "mo-apes"
        ) +
        drawing(
            [monkey(850, 38, 1.1, 1), monkey(884, 40, 0.9, -1)]
                .map((q, i) => {
                    const [x, k] = i ? [884, 0.9] : [850, 1.1];
                    const y = i ? 40 : 38;
                    return `<g class="mo-shade">${path("ring", q.ring)}${path("lurk", q.fur)}<g class="mo-eyes">${path(
                        "glint",
                        [-4.6, 2.2]
                            .map(e =>
                                softShape([
                                    [x + (e - 2.2) * k, y - 17 * k, 1],
                                    [x + e * k, y - 19 * k],
                                    [x + (e + 2.2) * k, y - 17.4 * k, 1],
                                    [x + e * k, y - 15.4 * k]
                                ])
                            )
                            .join("")
                    )}</g></g>`;
                })
                .join(""),
            "mo-lurkers"
        )
    );
}

/** a strip of mist, torn by hand: thick and thin places, long uneven ends, loose shreds. s: which strip, t: it changes slowly */
const raggedness = (u: number, s: number) =>
    Math.sin(u * 6.1 + s) * 0.5 + Math.sin(u * 13.7 + s * 2.3) * 0.32 + Math.sin(u * 27 + s * 1.7) * 0.18;

function tornMist(a: number, b: number, y: number, h: number, s: number, t = 0) {
    const w = b - a;
    const n = Math.max(7, Math.min(16, Math.round(w / 15)));
    const up = [];
    const dn = [];
    const ride = (u: number) => y + h / 2 + Math.sin(u * 3.4 + s * 1.3) * h * 0.55;
    if (w < 12) return [];
    for (let i = 1; i < n; i++) {
        const u = i / n;
        const e = Math.pow(Math.min(1, Math.min(u * (3.2 + Math.sin(s)), (1 - u) * (2.6 + Math.cos(s * 2)))), 0.75);
        const k = h * 0.5 * e;
        up.push([a + w * u, ride(u) - k * (1 + 0.62 * raggedness(u * 1.3, s + t * 0.22))]);
        dn.unshift([a + w * u, ride(u) + k * (0.85 + 0.7 * raggedness(u * 1.7 + 3, s * 1.9 - t * 0.17))]);
    }
    const rag = (x: number, yy: number, l: number, q: number) => [
        [x, yy, 1],
        [x + l * 0.3, yy - q],
        [x + l * 0.7, yy - q * 0.5],
        [x + l, yy + q * 0.3, 1],
        [x + l * 0.5, yy + q * 0.8]
    ];
    return [
        [[a, ride(0) + h * 0.1, 1], ...up, [b, ride(1) - h * 0.12, 1], ...dn],
        rag(a - w * 0.1, ride(0) - h * 0.62, w * 0.34, h * 0.13),
        rag(b - w * 0.27, ride(1) + h * 0.66, w * 0.36, h * 0.15),
        rag(a + w * (0.4 + 0.1 * Math.sin(s)), y - h * 0.5, w * 0.2, h * 0.09)
    ];
}

const tornMists = (rows: Point[]) =>
    rows
        .map(([a, b, y, h]: Point, i) =>
            tornMist(a, b, y, h, i * 2.3 + a)
                .map(softShape)
                .join("")
        )
        .join("");

const mistOnTheBridge = () =>
    drawing(
        path(
            "fog",
            tornMists([
                [1060, 1252, -70, 15],
                [1016, 1206, -44, 21],
                [1078, 1262, -18, 13]
            ])
        ),
        "mo-veil mo-v1"
    ) +
    drawing(
        path(
            "fog2",
            tornMists([
                [1036, 1178, -83, 8],
                [1090, 1290, -56, 18],
                [1040, 1226, -31, 17],
                [1110, 1216, -3, 7]
            ])
        ),
        "mo-veil mo-v2"
    ) +
    drawing(
        path(
            "foam",
            tornMists([
                [1102, 1146, 40, 4],
                [1116, 1156, 49, 3]
            ])
        ),
        "mo-low"
    );

/* ---------- the moving part of the print: moon, mist, dragon (canvas A) and bamboo, steam, leaves, snow (canvas B) ---------- */

const easeInOut = (v: number) => {
    v = clamp(v);
    return v * v * (3 - 2 * v);
};

const fromHex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

const toCss = (c: number[]) => `rgb(${c.map(Math.round)})`;

const sin = Math.sin;

const cos = Math.cos;

const ASLEEP = [
    [1112, -76],
    [1156, -60],
    [1202, -80],
    [1218, -138],
    [1184, -190],
    [1118, -206],
    [1044, -186],
    [966, -172],
    [900, -190],
    [830, -180],
    [740, -120],
    [620, -130]
];

const RIBBON = [
    [1050, -84],
    [1110, -90],
    [1170, -78],
    [1230, -86],
    [1270, -104],
    [1210, -118],
    [1120, -112],
    [1030, -104],
    [940, -116],
    [850, -128],
    [740, -120],
    [620, -130]
];

const RISING = [
    [988, -162],
    [1022, -156],
    [1056, -146],
    [1090, -122],
    [1124, -116],
    [1156, -132],
    [1180, -162],
    [1200, -186],
    [1230, -176],
    [1270, -130],
    [1290, -70],
    [1300, -20]
];

const SKYWARD = [
    [968, -240],
    [1000, -230],
    [1044, -244],
    [1100, -290],
    [1168, -262],
    [1170, -214],
    [1100, -186],
    [1000, -190],
    [900, -176],
    [846, -132],
    [880, -84],
    [960, -40]
];

const NECK = [
    [1210, -96],
    [1270, -128],
    [1340, -170],
    [1420, -178],
    [1490, -140],
    [1540, -70],
    [1610, -30],
    [1690, -60],
    [1760, -110],
    [1820, -110],
    [1900, -60],
    [1980, -20]
];

/** Everything that is a number and changes slowly */
const NUMBERS = [
    "sun",
    "moon",
    "bars",
    "body",
    "fat",
    "small",
    "big",
    "lid",
    "slit",
    "turn",
    "snow",
    "leaves",
    "steam",
    "warm"
] as const;

const eachColour = <V>(value: (name: Colour) => V) =>
    Object.fromEntries(COLOURS.map(name => [name, value(name)])) as Record<Colour, V>;

const clone = (q: Goal | State): State => ({
    ...q,
    spine: q.spine.map(p => [...p]),
    c: eachColour(name => {
        const colour = q.c[name];
        return typeof colour === "string" ? fromHex(colour) : [...colour];
    })
});

/* on short phones the dragon lies closer to the moon, so that it keeps away from the heading */
// (HUG night, LOW morning)
const CLOSE_TO_MOON = [
    [1134, -84],
    [1174, -66],
    [1212, -44],
    [1190, 16],
    [1090, 26],
    [1030, -30],
    [1000, -108],
    [952, -156],
    [904, -146],
    [868, -100],
    [832, -124],
    [760, -140]
];

/** [start, length] in seconds of single changes on the way to a time. Everything else: [0, 6] */
const TIMING: Partial<Record<TimeKey, Record<string, number[]>>> = {
    dusk: { sun: [0, 4], body: [2, 5] },
    night: { moon: [0.5, 5.5], small: [4, 3.5], fat: [2, 5], spine: [1, 6] },
    witching: { small: [0, 1.6], body: [0, 3], big: [1.8, 3.2], lid: [5.2, 2.2], slit: [5.6, 1.6], moon: [0, 1] },
    dawn: {
        lid: [2.95, 0.05],
        slit: [2.9, 0.05],
        sink: [0.75, 2],
        big: [2.8, 0.05],
        moon: [2.7, 0.1],
        sun: [3.2, 3.6],
        body: [2.9, 2.9],
        small: [4.5, 1.9],
        spine: [2.85, 0.05],
        fat: [2.85, 0.05],
        turn: [2.85, 0.05],
        skin: [2.82, 0.05],
        leaves: [3, 5]
    }
};

/* paths on a canvas */
const fillSoft = (x: CanvasRenderingContext2D, c: string, p: Point[]) => {
    const n = p.length;
    x.fillStyle = c;
    x.beginPath();
    x.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
    for (let i = 0; i < n; i++) {
        const q = p[i];
        const e = p[(i + 1) % n];
        const ex = (q[0] + e[0]) / 2;
        const ey = (q[1] + e[1]) / 2;
        if (q[2]) {
            x.lineTo(q[0], q[1]);
            x.lineTo(ex, ey);
        } else {
            x.quadraticCurveTo(q[0], q[1], ex, ey);
        }
    }
    x.fill();
};

/** a lick of mist, like the tongues of the fire */
const mistTongue = (
    x: CanvasRenderingContext2D,
    bx: number,
    by: number,
    a: number,
    len: number,
    w: number,
    bend: number,
    sharp = false
) => {
    const ux = cos(a);
    const uy = sin(a);
    const nx = -uy;
    const ny = ux;
    const q = (u: number, v: number) => [bx + ux * u * len + nx * v, by + uy * u * len + ny * v];
    const A = q(0, sharp ? 0 : -w);
    const B = q(0.4, -w * 1.05 + bend * 0.5);
    const D = q(0.75, bend * 0.2);
    const E = q(1, bend);
    const F = q(0.7, w * 0.5 + bend * 0.55);
    const G = q(0.35, w * 0.9 + bend * 0.6);
    const H = q(0, sharp ? 0 : w);
    x.moveTo(A[0], A[1]);
    x.bezierCurveTo(B[0], B[1], D[0], D[1], E[0], E[1]);
    x.bezierCurveTo(F[0], F[1], G[0], G[1], H[0], H[1]);
};

/** the same torn mist on the canvas, its ends grow and shrink */
function mistBars(x: CanvasRenderingContext2D, c: string, rows: Point[], ext: number, t: number, k = 0) {
    if (ext < 0.03) return;
    rows.forEach(([a, b, y, h]: Point, i) => {
        const m = (a + b) / 2;
        const l = ((b - a) / 2) * ext;
        for (const q of tornMist(
            m - l + sin(t * 0.21 + i * 2.1 + k) * 13,
            m + l + sin(t * 0.17 + i * 1.7 + k * 2) * 15,
            y,
            h,
            i * 2.3 + k * 1.1,
            t
        )) {
            fillSoft(x, c, q);
        }
    });
}

function spineAt(p: Point[], u: number) {
    const s = u * (p.length - 1);
    const i = Math.min(p.length - 2, Math.floor(s));
    const t = s - i;
    const a = p[Math.max(0, i - 1)];
    const b = p[i];
    const c = p[i + 1];
    const d = p[Math.min(p.length - 1, i + 2)];
    const o = [];
    for (let j = 0; j < 2; j++) {
        o[j] =
            0.5 *
            (2 * b[j] +
                (c[j] - a[j]) * t +
                (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
                (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
    }
    return o;
}

const FACE = [
    [170, -92],
    [100, -92],
    [52, -84],
    [16, -74, 1],
    [-22, -62],
    [-58, -46],
    [-80, -27, 1],
    [-112, -31],
    [-150, -34],
    [-186, -30],
    [-210, -43],
    [-240, -45],
    [-259, -30],
    [-261, -10],
    [-249, 3],
    [-252, 15, 1],
    [-238, 20],
    [-233, 37],
    [-206, 47],
    [-160, 49],
    [-112, 58],
    [-62, 76],
    [-20, 100],
    [34, 116],
    [92, 114],
    [170, 124]
];

const SMALL_FACE = [
    [104, -54],
    [60, -76],
    [20, -72, 1],
    [-22, -56],
    [-60, -42],
    [-82, -26, 1],
    [-112, -31],
    [-150, -34],
    [-186, -30],
    [-210, -43],
    [-240, -45],
    [-259, -30],
    [-261, -10],
    [-249, 3],
    [-252, 15, 1],
    [-238, 20],
    [-233, 37],
    [-206, 47],
    [-160, 47],
    [-112, 50],
    [-62, 58],
    [-20, 72],
    [30, 70],
    [72, 48],
    [112, 30],
    [134, 4],
    [122, -30]
];

const FAR_RIDGE = [
    [-300, -200],
    [100, -240],
    [300, -190],
    [420, -216],
    [560, -250],
    [640, -214],
    [760, -222],
    [850, -186],
    [960, -168],
    [1010, -176],
    [1064, -148],
    [1120, -118],
    [1168, -126],
    [1220, -112],
    [1300, -176],
    [1400, -238],
    [1500, -214],
    [1700, -230],
    [1950, -190],
    [2300, -220]
];

const MIDDLE_RIDGE = [
    [-300, -170],
    [60, -140],
    [180, -190],
    [300, -150],
    [380, -206],
    [410, -190],
    [470, -232],
    [520, -196],
    [600, -212],
    [660, -168],
    [740, -196],
    [800, -150],
    [842, -168],
    [876, -146],
    [905, -158],
    [950, -118],
    [985, -128],
    [1030, -96],
    [1070, -104],
    [1110, -80],
    [1160, -74],
    [1200, -96],
    [1230, -92],
    [1290, -160],
    [1330, -152],
    [1384, -216],
    [1420, -184],
    [1470, -196],
    [1540, -150],
    [1600, -190],
    [1700, -150],
    [1850, -186],
    [2300, -150]
];

const NEAR_RIDGE = [
    [-300, -120],
    [100, -90],
    [300, -110],
    [430, -128],
    [540, -100],
    [650, -140],
    [740, -108],
    [820, -98],
    [900, -74],
    [970, -88],
    [1040, -64],
    [1110, -52],
    [1170, -70],
    [1250, -96],
    [1340, -84],
    [1440, -130],
    [1560, -100],
    [1700, -120],
    [1900, -96],
    [2300, -120]
];

const disc = (x: CanvasRenderingContext2D, c: string, cx: number, cy: number, q: number, s = 0) =>
    fillSoft(
        x,
        c,
        Array.from({ length: 16 }, (_, i) => {
            const a = (i / 16) * 6.283;
            const k = q * 1.008 * (1 + 0.012 * sin(i * 2.7 + s));
            return [cx + cos(a) * k, cy + sin(a) * k];
        })
    );

const LEAF_COLOURS: Colour[] = ["l0", "l1", "l2"];

const GUST_COLOURS: Colour[] = ["l0", "l1", "l1", "l0"];

const MOON = [1125, 45];

const EYE_HEIGHT = -135;

/** all that changes with the time: numbers, colours and lists of points */
const GOALS: Record<TimeKey, Goal> = {
    day: {
        sink: 0,
        sun: -92,
        moon: 60,
        bars: 1,
        body: 0,
        spine: RIBBON,
        fat: 10,
        small: 0,
        big: 0,
        lid: 1,
        slit: 0,
        turn: 0,
        snow: 0,
        leaves: 6,
        steam: 0.5,
        warm: 0.15,
        c: {
            ink: "#4a2430",
            sun: "#ffe2a6",
            moon: "#ffe9bd",
            halo: "#f6b878",
            rf: "#dd9a70",
            r0: "#d38a68",
            r1: "#a8616a",
            bar: "#f7c896",
            d0: "#c98a78",
            d1: "#f0b48c",
            d2: "#f7c896",
            d3: "#ffe2b4",
            eye: "#ffcb60",
            b0: "#2f5a45",
            b1: "#4f7a4c",
            b2: "#8fa552",
            mist: "#e9c9a8",
            mist2: "#f3dcc0",
            l0: "#f0a04a",
            l1: "#dd4327",
            l2: "#a93a2c"
        }
    },
    dusk: {
        sink: 0,
        sun: 40,
        moon: -20,
        bars: 0.8,
        body: 1,
        spine: RIBBON,
        fat: 17,
        small: 0,
        big: 0,
        lid: 1,
        slit: 0,
        turn: 0,
        snow: 0,
        leaves: 12,
        steam: 0.7,
        warm: 0.6,
        c: {
            ink: "#231c38",
            sun: "#f0a869",
            moon: "#f7d9a4",
            halo: "#7c5a72",
            rf: "#705872",
            r0: "#5b4d6c",
            r1: "#3a4562",
            bar: "#7d6a86",
            d0: "#5b5478",
            d1: "#7d6a86",
            d2: "#a58496",
            d3: "#d9a79a",
            eye: "#ffcb60",
            b0: "#173a40",
            b1: "#28524e",
            b2: "#4f7560",
            mist: "#8d8a9c",
            mist2: "#a9a3b0",
            l0: "#e08a45",
            l1: "#c4452c",
            l2: "#7c3034"
        }
    },
    night: {
        sink: 0,
        sun: 60,
        moon: -135,
        bars: 0.55,
        body: 1,
        spine: ASLEEP,
        fat: 27,
        small: 1,
        big: 0,
        lid: 1,
        slit: 0,
        turn: 0.06,
        snow: 0,
        leaves: 30,
        steam: 0.8,
        warm: 1,
        c: {
            ink: "#0a2029",
            sun: "#f0a869",
            moon: "#fbecc6",
            halo: "#1c4a56",
            rf: "#164452",
            r0: "#153f4c",
            r1: "#10323f",
            bar: "#235662",
            d0: "#1f5560",
            d1: "#34737a",
            d2: "#5d9c99",
            d3: "#c4d9bf",
            eye: "#ffcb60",
            b0: "#0b2a30",
            b1: "#174349",
            b2: "#2b6460",
            mist: "#4a8387",
            mist2: "#6da3a0",
            l0: "#e08a45",
            l1: "#b8412b",
            l2: "#74302f"
        }
    },
    witching: {
        sink: 0,
        sun: 60,
        moon: -135,
        bars: 0.4,
        body: 0,
        spine: ASLEEP,
        fat: 27,
        small: 0,
        big: 1,
        lid: 0.34,
        slit: 1,
        turn: 0,
        snow: 0,
        leaves: 3,
        steam: 1,
        warm: 1,
        c: {
            ink: "#0b2731",
            sun: "#f0a869",
            moon: "#f2c65c",
            halo: "#0f2c36",
            rf: "#0c2933",
            r0: "#0c2a34",
            r1: "#0a222b",
            bar: "#17434d",
            d0: "#0b2731",
            d1: "#153e49",
            d2: "#235c64",
            d3: "#4b8d8b",
            eye: "#f2c65c",
            b0: "#071d23",
            b1: "#0f3138",
            b2: "#1d4b4e",
            mist: "#2c626a",
            mist2: "#3b7a7d",
            l0: "#a8593a",
            l1: "#7c3530",
            l2: "#4c2a30"
        }
    },
    dawn: {
        sink: 1,
        sun: -78,
        moon: 60,
        bars: 1,
        body: 1,
        spine: RISING,
        fat: 25,
        small: 1,
        big: 0,
        lid: 0.45,
        slit: 0,
        turn: 0.1,
        snow: 1,
        leaves: 60,
        steam: 0.62,
        warm: 0.7,
        c: {
            ink: "#4d2f45",
            sun: "#fff0c8",
            moon: "#fff0c8",
            halo: "#f7bd92",
            rf: "#cbb0b2",
            r0: "#b9a3ac",
            r1: "#8296a4",
            bar: "#f3cdb4",
            d0: "#a9808f",
            d1: "#e3a893",
            d2: "#f7cfae",
            d3: "#fff0d4",
            eye: "#ffcb60",
            b0: "#23505a",
            b1: "#4a7d78",
            b2: "#8fb0a0",
            mist: "#dfe3df",
            mist2: "#f4f4ea",
            l0: "#f4f7f2",
            l1: "#dbe7e8",
            l2: "#b7ccd2"
        }
    }
};

const TIME_KEYS = Object.keys(GOALS) as TimeKey[];

const COLOURS = Object.keys(GOALS.day.c) as Colour[];

const READING_GOAL: Goal = { ...GOALS.dawn, sink: undefined, spine: SKYWARD, fat: 34 };

const TIGHT_DAWN: Goal = {
    ...GOALS.dawn,
    sink: undefined,
    spine: [
        [1186, -140],
        [1218, -138],
        [1236, -116],
        [1214, -92],
        [1158, -92],
        [1092, -110],
        [1030, -134],
        [966, -146],
        [904, -132],
        [850, -138],
        [796, -160],
        [700, -150]
    ],
    fat: 21
};

const TIGHT_NIGHT: Goal = { ...GOALS.night, sink: undefined, spine: CLOSE_TO_MOON, fat: 24 };

export const createForest: CreateForest = kit => {
    const { world, cam, fire } = kit;
    const still = () => kit.still();
    const running = createRunning();

    /* ---------- a small print shop: every edge is cut by hand, always the same hand ---------- */
    let seed = 11;

    const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    const between = (a: number, b: number) => a + (b - a) * chance();

    const startRandom = (n: number) => {
        seed = n;
    };

    /** a branch or trunk: it gets thinner and its bark is uneven */
    const limb = (p: Point[], w0: number, w1: number, rough = 0.12) => {
        const s = curveThrough(p, 5);
        const L: Point[] = [];
        const Q: Point[] = [];
        s.forEach((q, i) => {
            const a = s[Math.max(0, i - 1)];
            const b = s[Math.min(s.length - 1, i + 1)];
            const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
            const w = (w0 + ((w1 - w0) * i) / (s.length - 1)) / 2;
            const nx = (b[1] - a[1]) / l;
            const ny = (a[0] - b[0]) / l;
            L.push([q[0] + nx * w * between(1 - rough, 1 + rough), q[1] + ny * w * between(1 - rough, 1 + rough)]);
            Q.unshift([q[0] - nx * w * between(1 - rough, 1 + rough), q[1] - ny * w * between(1 - rough, 1 + rough)]);
        });
        return polygon([...L, ...Q]);
    };

    /** a flat cushion of leaves, the way maples carry them: one above the other */
    const leafCushion = (x: number, y: number, w: number, h: number, s = 0, n = 0) => {
        const o = [];
        const k = Math.max(9, Math.round(w / 9));
        for (let i = 0; i < k; i++) {
            const t = (i / k) * 6.283 + between(-0.12, 0.12);
            const up = Math.sin(t) < 0;
            const q = between(0.84, 1.12);
            o.push([x + ((Math.cos(t) * w) / 2) * q, y + Math.sin(t) * h * (up ? 0.62 : 0.38) * q]);
        }
        let d = softShape(o);
        for (let i = 0; i < n; i++) {
            const t = between(0, 6.283);
            d += mapleLeaf(
                x + Math.cos(t) * w * between(0.44, 0.56),
                y + Math.sin(t) * h * (Math.sin(t) < 0 ? 0.6 : 0.42),
                s * between(0.7, 1.2),
                between(0, 6.283)
            );
        }
        return d;
    };

    /** land: a rough upper edge through the points, closed at the bottom */
    const land = (p: Point[], rough: number, bottom: number, step = 5) =>
        polygon([
            ...curveThrough(p, step).map(q => [q[0], q[1] + between(-rough, rough)]),
            [p[p.length - 1][0], bottom],
            [p[0][0], bottom]
        ]);

    /** a tall straight cedar: drooping tufts on both sides of the trunk. Fills the tones of o */
    const cedar = (o: Trees, x: number, y: number, h: number, w: number, lean = 0) => {
        const n = Math.round(6 + h / 13);
        const at = (t: number) => x + lean * (1 - t);
        o.trunk += limb(
            [
                [x, y],
                [at(0.5), y - h * 0.5],
                [at(0), y - h * 0.97]
            ],
            w * 0.17,
            1.2
        );
        for (let i = 0; i < n; i++) {
            const t = (i + between(-0.2, 0.3)) / n;
            const yy = y - h + t * h * 0.74;
            const half = w * 0.5 * Math.pow(t + 0.05, 0.72) * between(0.7, 1.15);
            const cx = at(t * 0.74);
            for (const s of [-1, 1]) {
                const a = half * between(0.72, 1.12);
                const d = (h / n) * between(0.9, 1.5);
                const q = [
                    [cx - s * w * 0.05, yy - d * 0.7],
                    [cx + s * a * 0.55, yy - d * 0.28],
                    [cx + s * a, yy + d * 0.34, 1],
                    [cx + s * a * 0.74, yy + d * 0.42],
                    [cx + s * a * 0.6, yy + d * 0.74, 1],
                    [cx + s * a * 0.34, yy + d * 0.5],
                    [cx, yy + d * 0.82]
                ];
                o.dark += softShape(q);
                if (chance() < (s === o.side ? 0.75 : 0.2)) {
                    o.light += softShape([
                        [cx + s * a * 0.16, yy - d * 0.3],
                        [cx + s * a * 0.6, yy - d * 0.08],
                        [cx + s * a * 0.93, yy + d * 0.33, 1],
                        [cx + s * a * 0.5, yy + d * 0.16]
                    ]);
                }
                if (chance() < 0.7) {
                    o.snow += softShape([
                        [cx, yy - d * 0.62],
                        [cx + s * a * 0.5, yy - d * 0.34],
                        [cx + s * a * 0.98, yy + d * 0.32, 1],
                        [cx + s * a * 0.5, yy - d * 0.02],
                        [cx + s * a * 0.1, yy - d * 0.2]
                    ]);
                }
            }
        }
    };

    /* ---------- the sky: printed in flat bands ---------- */
    const band = (c: string, y: number, seedNo: number) => {
        startRandom(seedNo);
        const p = [];
        for (let x = -20; x <= 2020; x += between(60, 130)) {
            p.push([x, y + between(-9, 9)]);
        }
        let d = land(p, 1, 420, 4);
        for (let i = 0; i < 16; i++) {
            const x = between(300, 1700);
            const w = between(50, 170);
            const yy = y - between(8, 26);
            const h = between(1.6, 3.6);
            d += softShape([
                [x - w, yy + between(-1, 1), 1],
                [x - w * 0.3, yy - h],
                [x + w * 0.5, yy - h * 0.7],
                [x + w, yy, 1],
                [x + w * 0.2, yy + h]
            ]);
        }
        return path(c, d);
    };

    const stars = (n: number, s: number) => {
        startRandom(s);
        let d = "";
        for (let i = 0; i < n; i++) {
            const x = between(380, 1620);
            const y = -between(95, 900);
            const q = between(0.7, 1.9);
            d += polygon([
                [x, y - q * 1.3],
                [x + q, y],
                [x, y + q * 1.2],
                [x - q * 0.9, y]
            ]);
        }
        return path("star", d);
    };

    function templeMountain() {
        startRandom(23);
        const w = noTrees(1);
        const front = noTrees(1);
        const e = noTrees(1);
        let red = "";
        let gold = "";
        let red2 = "";
        let gold2 = "";
        let er = "";
        let eg = "";
        const crown4 = (x: number, y: number, d: number, k: boolean) => {
            w.trunk += limb(
                [
                    [x + 1, y + d * 0.5],
                    [x - 1, y - d * 0.1]
                ],
                2.6,
                1.4
            );
            for (let j = 0; j < 5; j++) {
                const e = d * between(0.5, 0.95);
                const q = leafCushion(
                    x + between(-0.42, 0.42) * d,
                    y - d * (0.1 + j * 0.19),
                    e * 1.3,
                    e * 0.42,
                    2.6,
                    13
                );
                if (j > 1) {
                    if (k) {
                        red += q;
                    } else {
                        gold += q;
                    }
                } else if (k) {
                    red2 += q;
                } else {
                    gold2 += q;
                }
            }
        };
        for (let x = 330; x < 960; ) {
            const y = heightAt(MOUNTAIN_EDGE, x);
            const big = x < 700 ? 1.15 : 1;
            if (chance() < 0.34) {
                const d = between(16, 30) * big;
                crown4(x, y + d * 0.1, d, chance() < 0.55);
                x += d * 0.7;
            } else {
                cedar(w, x, y + between(6, 16), between(34, 66) * big, between(12, 19) * big, between(-2, 2));
                x += between(7, 19);
            }
        }
        for (let i = 0; i < 46; i++) {
            const x = between(330, 930);
            const y = heightAt(MOUNTAIN_EDGE, x) + between(26, 150);
            if (y > 6 || STEPS.some(s => Math.abs(s[0] - x) < 17 && y > s[1] - 8 && y < s[1] + 40)) continue;
            if (chance() < 0.5) {
                cedar(front, x, y, between(36, 62), between(13, 19), between(-2, 2));
            } else {
                const d = between(18, 34);
                const k = chance() < 0.5;
                crown4(x, y, d, k);
            }
        }
        for (let x = 1130; x < 1660; x += between(9, 24)) {
            cedar(
                e,
                x,
                heightAt(EAST_EDGE, x) + between(6, 20),
                between(20, 40) + clamp((x - 1190) / 120) * 40,
                between(13, 21),
                between(-2, 2)
            );
        }
        for (let i = 0; i < 26; i++) {
            const x = between(1200, 1660);
            const y = heightAt(EAST_EDGE, x) + between(30, 170);
            const d = between(20, 40);
            if (y < 10) {
                if (chance() < 0.5) {
                    er += leafCushion(x, y, d * 1.35, d * 0.8, 2.6, 12);
                } else {
                    eg += leafCushion(x, y, d * 1.3, d * 0.7, 2.6, 12);
                }
            }
        }
        const way = curveThrough(STEPS, 6).map(q => [q[0], q[1] + 3]);
        let stairs = "";
        for (let i = 1; i < way.length; i++) {
            const k = 0.35 + (0.65 * i) / way.length;
            const a = way[i];
            const s = 5.6 * (1.25 - k);
            stairs += polygon([
                [a[0] - s, a[1] - 1],
                [a[0] + s * 0.9, a[1] - 1.4],
                [a[0] + s, a[1] + 0.8],
                [a[0] - s * 0.9, a[1] + 1]
            ]);
        }
        return (
            drawing(
                path("mount", land(EAST_EDGE, 2, 300)) +
                    path("trunk", e.trunk) +
                    path("ced", e.dark) +
                    path("cedl", e.light) +
                    path("snow", e.snow) +
                    path("red2", er) +
                    path("gold2", eg),
                "mo-east"
            ) +
            drawing(
                path("mount", land(MOUNTAIN_EDGE, 2, 300)) +
                    path("trunk", w.trunk) +
                    path("ced", w.dark) +
                    path("cedl", w.light) +
                    path("snow", w.snow) +
                    path(
                        "slope",
                        softShape([
                            [620, -200],
                            [700, -190],
                            [780, -120],
                            [850, -70],
                            [930, -20],
                            [900, 30],
                            [600, 40],
                            [500, -60]
                        ])
                    ) +
                    path("trunk", w.trunk) +
                    path("red2", red2) +
                    path("gold2", gold2) +
                    path("red", red) +
                    path("gold", gold) +
                    path("ced", front.trunk + front.dark) +
                    path("cedl", front.light) +
                    path("snow", front.snow) +
                    path("stair", stairs)
            )
        );
    }

    function lanterns() {
        startRandom(5);
        let stone = "";
        let snow = "";
        const boxes = STEPS.map((s, i) => {
            const l = lantern(s[0] + (i % 2 ? -9 : 9) * (1 - i * 0.04), s[1] + 2, 1.02 - i * 0.044);
            stone += l.stone;
            snow += l.snow;
            return `<g class="mo-lamp" style="--i:${i}">${path(
                "halo",
                softShape(
                    Array.from({ length: 11 }, (_, k) => {
                        const t = (k / 11) * 6.283;
                        const q = between(8.5, 13.5) * (1 - i * 0.04);
                        return [
                            s[0] + (i % 2 ? -9 : 9) * (1 - i * 0.04) + Math.cos(t) * q,
                            s[1] + 2 - 14 * (1.02 - i * 0.044) + Math.sin(t) * q * 0.9
                        ];
                    })
                )
            )}${path("flame", l.box)}</g>`;
        });
        return boxes.join("") + path("stone", stone) + path("snow", snow);
    }

    function cedarHill() {
        startRandom(41);
        let a = land(HILL_EDGE, 2, 300);
        let red = "";
        let gold = "";
        let snow = "";
        for (let x = 350; x < 1650; x += between(5, 13)) {
            const y = heightAt(HILL_EDGE, x) + 4;
            const h = between(9, 26);
            const w = between(5, 9);
            a += softShape([
                [x - w * 0.5, y + 3],
                [x - w * 0.42, y - h * 0.4],
                [x - w * 0.1, y - h],
                [x + w * 0.2, y - h * 0.92],
                [x + w * 0.5, y - h * 0.3],
                [x + w * 0.5, y + 3]
            ]);
        }
        for (let i = 0; i < 60; i++) {
            const x = between(350, 1650);
            const d = between(10, 24);
            const y = heightAt(HILL_EDGE, x) + between(2, 46);
            if (i % 2) {
                red += leafCushion(x, y, d * 1.5, d * 0.7, 2.2, 7);
            } else {
                gold += leafCushion(x, y, d * 1.4, d * 0.6, 2.2, 7);
            }
            if (i % 3) {
                snow += softShape([
                    [x - d, y + 2, 1],
                    [x - d * 0.2, y - 3],
                    [x + d, y + 1, 1],
                    [x, y + 3]
                ]);
            }
        }
        return path("hill", a) + path("hred", red) + path("hgold", gold) + path("snow", snow);
    }

    const rockShape = (x: number, y: number, w: number, h: number) => {
        const o = [
            [x - w * 0.5, y, 1],
            [x - w * 0.46, y - h * between(0.4, 0.6)],
            [x - w * between(0.2, 0.3), y - h * between(0.85, 1), 1],
            [x + w * between(0.05, 0.2), y - h, 1],
            [x + w * between(0.32, 0.42), y - h * between(0.6, 0.75)],
            [x + w * 0.52, y - h * 0.16, 1],
            [x + w * 0.45, y + h * 0.08]
        ];
        return {
            d: softShape(o),
            l: softShape([
                o[2],
                [x + w * 0.1, y - h * 1.0, 1],
                [x + w * 0.3, y - h * 0.66],
                [x + w * 0.02, y - h * 0.6],
                [x - w * 0.2, y - h * 0.5]
            ]),
            s: softShape([
                [x - w * 0.4, y - h * 0.6, 1],
                [x - w * 0.25, y - h * 1.05],
                [x + w * 0.1, y - h * 1.18],
                [x + w * 0.42, y - h * 0.66, 1],
                [x + w * 0.1, y - h * 0.72]
            ]),
            w: softShape([
                [x + w * 0.5, y - h * 0.02, 1],
                [x + w * 0.5, y - h * 0.2],
                [x + w * 0.37, y - h * 0.72, 1],
                [x + w * 0.41, y - h * 0.3]
            ])
        };
    };

    function bank() {
        startRandom(77);
        const ground = land(BANK_EDGE, 1.6, 2400);
        let grass = "";
        let tufts = "";
        for (let x = 330; x < 1070; x += between(3, 12)) {
            const y = heightAt(BANK_EDGE, x) + 3;
            const h = between(4, 13);
            const l = between(-5, 5);
            grass += polygon([
                [x - 1.4, y],
                [x + l, y - h],
                [x + 1.4, y]
            ]);
        }
        const far = land(
            [
                [1086, 200],
                [1112, 92],
                [1140, 40],
                [1172, 10],
                [1230, -8],
                [1300, -20],
                [1460, -30],
                [1700, -24],
                [2020, -40]
            ],
            2,
            2400
        );
        // the brook in the gorge
        const brook = softShape([
            [1096, 30],
            [1118, 34],
            [1128, 60],
            [1150, 96],
            [1196, 150],
            [1300, 230],
            [1200, 240],
            [1140, 170],
            [1116, 110],
            [1104, 66]
        ]);
        const foam = [
            [1104, 44, 12],
            [1114, 66, 15],
            [1126, 92, 20],
            [1146, 122, 26],
            [1168, 150, 30],
            [1150, 164, 22]
        ]
            .map(([x, y, w]) =>
                softShape([
                    [x - w * 0.5, y, 1],
                    [x - w * 0.1, y - 2.2],
                    [x + w * 0.5, y + 3, 1],
                    [x, y + 1.6]
                ])
            )
            .join("");
        // the hot spring
        const pool = softShape([
            [806, 30],
            [826, 21],
            [862, 18],
            [898, 22],
            [920, 30],
            [912, 42],
            [880, 49],
            [842, 49],
            [812, 42]
        ]);
        const shine = [
            [846, 28, 26],
            [884, 33, 34],
            [858, 40, 40],
            [900, 41, 12],
            [826, 36, 14]
        ]
            .map(([x, y, w]) =>
                softShape([
                    [x - w * 0.5, y, 1],
                    [x, y - 1.5],
                    [x + w * 0.5, y + 0.4, 1],
                    [x, y + 1.4]
                ])
            )
            .join("");
        const rocks = [
            [800, 28, 34, 26],
            [828, 21, 24, 14],
            [852, 18, 20, 10],
            [905, 24, 26, 15],
            [928, 36, 30, 20],
            [916, 50, 22, 11],
            [886, 56, 26, 10],
            [812, 50, 34, 17],
            [846, 57, 24, 9]
        ].map(([x, y, w, h]) => rockShape(x, y, w, h));
        const back = rocks.slice(0, 4);
        const front = rocks.slice(4);
        const set = (l: Rock[]) =>
            path("rock", l.map(q => q.d).join("")) +
            path("rockl", l.map(q => q.l).join("")) +
            path("snow", l.map(q => q.s).join(""));
        // the bridge: weathered planks, one post leans
        const E = (t: number) => [1058 + 206 * t, 36 - 34 * t - 19 * Math.sin(t * 2.7)];
        const D = (t: number, dy: number, dx = 0) => {
            const q = E(t);
            return [q[0] + dx, q[1] + dy];
        };
        const T = Array.from({ length: 21 }, (_, i) => i / 20);
        const strip = (a: number, b: number, dx = 0) =>
            polygon([
                ...T.map(t => D(t, a + between(-0.5, 0.5), dx)),
                ...T.slice()
                    .reverse()
                    .map(t => D(t, b + between(-0.5, 0.5), dx))
            ]);
        let legs = "";
        let posts = "";
        let postb = "";
        let caps = "";
        let planks = "";
        let rim = "";
        let bsnow = "";
        [0.2, 0.42, 0.66].forEach((t, i) => {
            const q = E(t);
            legs +=
                limb(
                    [
                        [q[0], q[1] + 2],
                        [q[0] - 2, q[1] + 60 + i * 14]
                    ],
                    5,
                    4.4
                ) +
                limb(
                    [
                        [q[0] + 13, q[1]],
                        [q[0] + 14, q[1] + 50 + i * 14]
                    ],
                    4,
                    3.6
                ) +
                limb(
                    [
                        [q[0] - 3, q[1] + 22],
                        [q[0] + 17, q[1] + 34]
                    ],
                    2.6,
                    2.4
                );
        });
        [0, 0.155, 0.31, 0.47, 0.63, 0.79, 0.95].forEach((t, i) => {
            const q = E(t);
            const l = [0, 0.6, -0.4, 2.4, 0, -0.7, 0.4][i];
            const h = i ? 25 - i : 29;
            postb += limb(
                [
                    [q[0] + 11, q[1] - 6],
                    [q[0] + 11 + l * 0.4, q[1] - 6 - h * 0.84]
                ],
                2.8,
                2.6
            );
            posts += limb(
                [
                    [q[0], q[1] + 4],
                    [q[0] + l, q[1] - h]
                ],
                i ? 3.9 : 5.6,
                i ? 3.6 : 5
            );
            caps += polygon([
                [q[0] + l - (i ? 3 : 4.4), q[1] - h + 0.6],
                [q[0] + l - 2, q[1] - h - (i ? 3 : 5)],
                [q[0] + l + 2, q[1] - h - (i ? 3 : 5)],
                [q[0] + l + (i ? 3 : 4.4), q[1] - h + 0.8]
            ]);
            rim += polygon([
                [q[0] - 2, q[1] + 3],
                [q[0] + l - 1.9, q[1] - h],
                [q[0] + l - 0.6, q[1] - h],
                [q[0] - 0.7, q[1] + 3]
            ]);
            bsnow += softShape([
                [q[0] + l - 3.6, q[1] - h - 1.6],
                [q[0] + l, q[1] - h - 7.5],
                [q[0] + l + 3.6, q[1] - h - 1.4],
                [q[0] + l, q[1] - h - 2.6]
            ]);
        });
        for (let i = 0; i < 30; i++) {
            const q = E(i / 30 + between(0, 0.012));
            planks += polygon([
                [q[0], q[1] + 0.4],
                [q[0] + 11.4, q[1] - 7.4],
                [q[0] + 12, q[1] - 7],
                [q[0] + 0.8, q[1] + 0.8]
            ]);
        }
        const deck = polygon([
            ...T.map(t => D(t, 1)),
            ...T.slice()
                .reverse()
                .map(t => D(t, -8, 12))
        ]);
        for (let i = 0; i < 90; i++) {
            const x = between(700, 1090);
            const y = between(20, 330);
            if (Math.hypot((x - 1000) / 165, (y - 140) / 120) < 1 || y < heightAt(BANK_EDGE, x) + 8) continue;
            tufts += polygon([
                [x - 5, y],
                [x - 7, y - between(5, 9)],
                [x - 2.4, y - 3],
                [x - 0.4, y - between(8, 13)],
                [x + 2, y - 3],
                [x + 6, y - between(4, 9)],
                [x + 5, y]
            ]);
        }
        // the strokes after this one were drawn with the numbers that follow these
        for (let i = 0; i < 120; i++) {
            chance();
        }
        let moss = "";
        let sunny = "";
        const litter = ["", ""];
        for (let i = 0; i < 34; i++) {
            const x = between(560, 1440);
            const y = 26 + Math.pow(chance(), 1.4) * 420;
            const w = between(30, 90) * (0.6 + y / 300);
            if (Math.hypot((x - 1000) / 160, (y - 145) / 105) < 1 || (x > 1060 && y < 170)) continue;
            const o = [];
            for (let k = 0; k < 14; k++) {
                const t = (k / 14) * 6.283;
                const q = between(0.75, 1.1);
                o.push([x + Math.cos(t) * w * q, y + Math.sin(t) * w * 0.15 * q, k % 3 === 0 ? 1 : 0]);
            }
            moss += softShape(o);
        }
        [
            [700, 1080, 22],
            [760, 930, 58],
            [640, 830, 88],
            [1150, 1400, 128],
            [1136, 1300, 176],
            [700, 850, 210],
            [1120, 1260, 268],
            [760, 880, 330]
        ].forEach(([a, b, y]) => {
            const n = 9;
            const up = [];
            const dn = [];
            for (let i = 0; i <= n; i++) {
                const xx = a + ((b - a) * i) / n;
                const h = Math.sin((i / n) * 3.14) * between(2, 6);
                up.push([xx, y - h - i * 0.8]);
                dn.unshift([xx, y + h * 0.7 - i * 0.8]);
            }
            sunny += polygon([...up, ...dn]);
        });
        for (let i = 0; i < 230; i++) {
            const x = between(620, 1400);
            const y = 18 + Math.pow(chance(), 1.3) * 430;
            const q = between(2.6, 4.4) * (0.7 + y / 420);
            if (x > 1070 && y < 150 && x < 1180) continue;
            const o = mapleLeaf(0, 0, q, between(0, 6))
                .slice(1, -1)
                .split("L")
                .map(p => {
                    const [u, v] = p.split(" ");
                    return [x + Number(u), y + Number(v) * 0.45];
                });
            litter[i % 2] += polygon(o);
        }
        const drift =
            land(
                BANK_EDGE.map(q => [q[0], q[1] + 5]),
                1.4,
                2400
            ) +
            land(
                [
                    [1096, 200],
                    [1120, 92],
                    [1146, 46],
                    [1176, 15],
                    [1230, -3],
                    [1300, -14],
                    [1460, -25],
                    [1700, -18],
                    [2020, -34]
                ],
                1.4,
                2400
            );
        const dent = Array.from({ length: 26 }, () => {
            const x = between(780, 1220);
            const y = between(60, 420);
            const w = between(26, 80);
            return Math.hypot((x - 1000) / 150, (y - 145) / 110) < 1
                ? ""
                : softShape([
                      [x - w, y, 1],
                      [x - w * 0.3, y - between(3, 6)],
                      [x + w * 0.6, y - between(2, 5)],
                      [x + w, y, 1],
                      [x, y + between(2, 5)]
                  ]);
        }).join("");
        return (
            path(
                "gorge",
                polygon([
                    [1060, 20],
                    [1190, 0],
                    [1400, 60],
                    [1400, 400],
                    [1060, 400]
                ])
            ) +
            path("brook", brook) +
            path("foam", foam) +
            path("legs", legs) +
            path("bank2", far) +
            path("bank", grass + ground) +
            path("moss", moss) +
            `<g class="mo-sunny">${path("sunny", sunny)}</g><g class="mo-litter">${path("g1", litter[0])}${path("g2", litter[1])}</g>` +
            `<g class="mo-winter">${path("drift", drift)}${path("dent", dent)}</g>` +
            path("tuft", tufts) +
            path("postb", postb + strip(-26, -23.4, 11)) +
            path("deck", deck) +
            path("plank", planks) +
            path("beam", strip(1, 5.4)) +
            path("post", posts + strip(-24, -21) + strip(-13, -11)) +
            path("cap", caps) +
            path("rim", rim) +
            path("snow", bsnow + strip(-25.6, -23.4) + strip(-9.4, -6.4, 9)) +
            set(back) +
            path("pool", pool) +
            path("shine", shine) +
            set(front) +
            path("warmrock", front.map(q => q.w).join(""))
        );
    }

    /* ---------- the near cedars on the right ---------- */
    function nearCedars() {
        startRandom(9);
        let a = "";
        let b = "";
        let c = "";
        let w = "";
        let w2 = "";
        [
            [1206, 74, 34],
            [1330, 40, 46],
            [1440, 96, 64],
            [1590, 70, 76]
        ].forEach(([x, y, d]) => {
            a +=
                limb(
                    [
                        [x, y - 20],
                        [x + 2, y - 300],
                        [x + 5, y - 1300]
                    ],
                    d,
                    d * 0.7,
                    0.05
                ) +
                softShape([
                    [x - d * 0.9, y + 6, 1],
                    [x - d * 0.55, y - 14],
                    [x - d * 0.4, y - 46],
                    [x + d * 0.4, y - 50],
                    [x + d * 0.6, y - 12],
                    [x + d * 1.05, y + 8, 1],
                    [x + d * 0.3, y + 3],
                    [x - d * 0.2, y + 7]
                ]);
            for (let k = 0; k < 15; k++) {
                const q = x + d * between(-0.42, 0.4);
                const yy = y - between(0, 700);
                const l = between(50, 190);
                if (k % 2) {
                    b += limb(
                        [
                            [q, yy],
                            [q + between(-2, 2), yy - l * 0.5],
                            [q + between(-2, 2), yy - l]
                        ],
                        d * between(0.05, 0.13),
                        0.8,
                        0.3
                    );
                } else {
                    c += limb(
                        [
                            [q, yy],
                            [q + between(-2, 2), yy - l]
                        ],
                        d * between(0.04, 0.09),
                        0.6,
                        0.3
                    );
                }
            }
            w += polygon([
                [x - d * 0.72, y - 2],
                [x - d * 0.47, y - 30],
                [x - d * 0.46, y - 120],
                [x - d * 0.42, y - 190],
                [x - d * 0.36, y - 120],
                [x - d * 0.3, y - 50],
                [x - d * 0.4, y - 14]
            ]);
            w2 += polygon([
                [x - d * 0.5, y - 34],
                [x - d * 0.5, y - 118],
                [x - d * 0.47, y - 150],
                [x - d * 0.43, y - 100],
                [x - d * 0.4, y - 40]
            ]);
        });
        return path("bark", a) + path("bark2", b) + path("bark3", c) + path("warm", w) + path("warm2", w2);
    }

    /** a thicket of young cedars behind the big trunks. Only for a phone on its side, where the heading stands there */
    function thicket() {
        startRandom(88);
        const o = noTrees(-1);
        const back = noTrees(-1);
        for (let x = 1204; x < 1700; x += between(13, 24)) {
            cedar(back, x, 10 + between(-4, 8), between(70, 120), between(26, 38), between(-3, 3));
        }
        for (let x = 1196; x < 1700; x += between(17, 30)) {
            cedar(o, x, 66 + between(-6, 10), between(74, 118), between(34, 50), between(-3, 3));
        }
        const low = [
            [1176, 70, 1],
            [1190, 30],
            [1240, 4],
            [1400, -8],
            [1700, -10, 1],
            [1720, 96, 1]
        ];
        for (let x = 1690; x > 1180; x -= between(10, 24)) {
            low.push([x, 84 + between(-7, 12), chance() < 0.5 ? 1 : 0]);
        }
        return drawing(
            path("deep", softShape(low) + back.trunk + back.dark) +
                path("deep2", o.trunk + o.dark) +
                path("deep3", o.light),
            "mo-thicket"
        );
    }

    function bareBoughs() {
        startRandom(61);
        let d = "";
        let tw = "";
        let sn = "";
        BOUGHS.forEach((b, i) => {
            const w = i === 0 || i === 3 ? 26 : i > 5 && i < 8 ? 15 : 8;
            d += limb(b, w, 1.6);
            const s = curveThrough(b, 6);
            s.forEach((q, k) => {
                if (k < s.length * 0.25 || (k % 2 && chance() < 0.5)) return;
                const z = s[k - 1];
                const g = Math.atan2(q[1] - z[1], q[0] - z[0]);
                const a = g + (k % 4 < 2 ? 1 : -1) * between(0.45, 0.95);
                const l = between(26, 62) * (1.15 - (0.4 * k) / s.length);
                const m = [q[0] + Math.cos(a) * l * 0.5 + between(-3, 3), q[1] + Math.sin(a) * l * 0.5 + between(0, 5)];
                const e = [m[0] + Math.cos(a - 0.3) * l * 0.5, m[1] + Math.sin(a - 0.3) * l * 0.5 - between(0, 6)];
                tw += limb([q, m, e], 2.2, 0.5, 0.2);
                for (const f of [0.35, 0.7]) {
                    const c = [mix(q[0], m[0], f * 1.4), mix(q[1], m[1], f * 1.4)];
                    const h = a + (chance() < 0.5 ? 1 : -1) * between(0.5, 0.9);
                    const n = l * between(0.25, 0.45);
                    tw += limb(
                        [
                            c,
                            [c[0] + Math.cos(h) * n * 0.5, c[1] + Math.sin(h) * n * 0.5 + 1],
                            [c[0] + Math.cos(h - 0.25) * n, c[1] + Math.sin(h - 0.25) * n]
                        ],
                        1.3,
                        0.4,
                        0.2
                    );
                }
            });
            const ww = (k: number) => (w + ((1.6 - w) * k) / (s.length - 1)) / 2;
            const lo = s.map((q, k) => [...q, k]).filter(q => q[1] > -206);
            if (lo.length > 2) {
                sn += polygon([
                    ...lo.map(q => [q[0], q[1] - ww(q[2]) - between(1, 3)]),
                    ...lo.map(q => [q[0], q[1] - ww(q[2]) * 0.35]).reverse()
                ]);
            }
        });
        return path("bough", d + tw) + path("snow", sn);
    }

    function mapleCrown([x, w, n]: Point) {
        startRandom(100 + n * 7);
        let a = polygon([
            [x - w * 0.5, -1200],
            [x + w * 0.55, -1200],
            [x + w * 0.6, -240],
            [x - w * 0.56, -240]
        ]);
        let b = "";
        let c = "";
        let d = "";
        let e = "";
        for (let i = 0; i < w / 17; i++) {
            a += leafCushion(x + between(-0.55, 0.55) * w, -between(196, 262), between(60, 110), between(36, 56), 9, 7);
        }
        for (let i = 0; i < w / 15; i++) {
            b += leafCushion(x + between(-0.52, 0.52) * w, -between(196, 330), between(40, 92), between(14, 26), 8, 8);
        }
        for (let i = 0; i < w / 22; i++) {
            c += leafCushion(x + between(-0.5, 0.5) * w, -between(168, 202), between(34, 70), between(10, 18), 7.5, 9);
        }
        for (let i = 0; i < w / 5; i++) {
            if (i % 3) {
                d += mapleLeaf(x + between(-0.52, 0.52) * w, -between(148, 186), between(5, 9), between(1.6, 4.6));
            } else {
                e += mapleLeaf(x + between(-0.52, 0.52) * w, -between(146, 182), between(4.5, 8), between(1.6, 4.6));
            }
        }
        return drawing(
            path("l0", a) + path("l1", b) + path("l2", c) + path("l3", d) + path("l4", e),
            "mo-crown mo-n" + n
        );
    }

    /** the night heron: folded up it could be somebody in a cape with a wide hat */
    function heron() {
        const [X, Y] = [1124, -9];
        const q = (p: Point[]) => p.map((a: Point) => [X + a[0] * 1.2, Y + a[1] * 1.2, a[2]]);
        const leg =
            limb(
                q([
                    [-1, -4],
                    [0, 2]
                ]),
                1.6,
                1.4
            ) +
            limb(
                q([
                    [3, -4],
                    [3.4, 2]
                ]),
                1.5,
                1.3
            );
        const fold = softShape(
            q([
                [-11, -1, 1],
                [-10, -14],
                [-7, -24],
                [-4, -29],
                [-15, -28, 1],
                [-7, -34],
                [0, -39],
                [5, -35],
                [13, -28.5, 1],
                [6, -28.5],
                [10, -18],
                [12, -8],
                [11, -1, 1]
            ])
        );
        const up = softShape(
            q([
                [-8, -6],
                [-9, -15],
                [-4, -22],
                [-1, -30],
                [-5, -38],
                [-5, -46],
                [-9, -47.5],
                [-23, -46, 1],
                [-9, -51],
                [-3, -52],
                [3, -50.5],
                [12, -47, 1],
                [2, -46],
                [1, -40],
                [4, -31],
                [7, -22],
                [10, -12],
                [15, -1, 1],
                [5, -4]
            ])
        );
        const rim = softShape(
            q([
                [-9, -15],
                [-4, -22],
                [-1, -30],
                [-5, -38],
                [-5, -46],
                [-3, -46],
                [-3, -38],
                [1, -30],
                [-2, -21],
                [-6, -14]
            ])
        );
        const fly = softShape([
            [-34, -3, 1],
            [-16, -6],
            [-8, -3],
            [-2, 0],
            [10, -2],
            [22, 1],
            [40, 4, 1],
            [40, 6, 1],
            [18, 6],
            [4, 7],
            [-7, 4],
            [-14, -1]
        ]);
        const wing = (d: number) =>
            softShape([
                [-7, 0],
                [-2, -14 * d],
                [4, -27 * d],
                [16, -36 * d, 1],
                [17, -28 * d, 1],
                [22, -27 * d, 1],
                [20, -20 * d, 1],
                [24, -17 * d, 1],
                [18, -9 * d],
                [11, 1]
            ]);
        return (
            drawing(
                `<g class="mo-h1">${path("bird", fold)}</g><g class="mo-h2">${path("bird", up + leg)}${path("birdrim", rim)}</g>`,
                "mo-heron"
            ) +
            `<div class="mo-flight"><svg width="90" height="90" viewBox="-45 -45 90 90">${path("bird", fly)}${path(
                "birdrim",
                softShape([
                    [-34, -3, 1],
                    [-16, -6],
                    [-8, -3],
                    [2, -1],
                    [-8, -1],
                    [-16, -3.6]
                ])
            )}</svg><svg class="mo-wing" width="90" height="90" viewBox="-45 -45 90 90">${path("bird", wing(1))}${path(
                "birdrim",
                softShape([
                    [-7, 0],
                    [-2, -14],
                    [4, -27],
                    [16, -36, 1],
                    [7, -26],
                    [2, -13],
                    [-2, 0]
                ])
            )}</svg></div>`
        );
    }

    /* ---------- fire on the ground ---------- */
    const raggedCircle = (cx: number, cy: number, rx: number, ry: number, n: number, spike: number) => {
        const o = [];
        for (let i = 0; i < n; i++) {
            const t = (i / n) * 6.283 + between(-0.02, 0.02);
            const q = between(0.95, 1.05) + 0.05 * Math.sin(t * 3 + 1);
            o.push([cx + Math.cos(t) * rx * q, cy + Math.sin(t) * ry * q]);
            if (chance() < 0.62) {
                const t2 = t + 1.5 / n;
                o.push([
                    cx + Math.cos(t2) * rx * (q + spike * 0.5) + between(-2, 2),
                    cy + Math.sin(t2) * ry * q - between(1, 5.5)
                ]);
            }
        }
        return polygon(o);
    };

    function floor() {
        startRandom(33);
        const leaves = ["", "", ""];
        let pebbles = "";
        for (let i = 0; i < 74; i++) {
            const t = between(0, 6.283);
            const q = between(0.5, 1.6);
            const x = 180 + Math.cos(t) * 118 * q;
            const y = 248 + Math.sin(t) * 72 * q;
            const s = between(2.4, 4.6);
            const a = between(0, 6);
            const o = [];
            for (const p of mapleLeaf(0, 0, s, a).slice(1, -1).split("L")) {
                const [u, v] = p.split(" ");
                o.push([x + Number(u), y + Number(v) * 0.5]);
            }
            leaves[i % 3] += polygon(o);
        }
        for (let i = 0; i < 9; i++) {
            const t = (i / 9) * 6.283 + between(-0.1, 0.1);
            const x = 180 + Math.cos(t) * 54;
            const y = 250 + Math.sin(t) * 19;
            pebbles += softShape([
                [x - 6, y + 2],
                [x - 5, y - 4],
                [x + 1, y - 6],
                [x + 6, y - 3],
                [x + 6, y + 3]
            ]);
        }
        return drawing(
            `<g class="mo-thaw">${path("earth", raggedCircle(180, 250, 166, 104, 130, 0.03))}</g><g class="mo-pools">${path("p1", raggedCircle(180, 248, 156, 84, 150, 0.03))}<g class="mo-f1">${path("p2", raggedCircle(180, 248, 118, 58, 118, 0.03))}</g><g class="mo-f2">${path("p2", raggedCircle(181, 249, 128, 64, 122, 0.03))}</g>${path("p3", raggedCircle(180, 249, 76, 34, 84, 0.04))}<g class="mo-f2">${path("p3", raggedCircle(179, 250, 86, 39, 88, 0.04))}</g></g>${path("g1", leaves[0])}${path("g2", leaves[1])}${path("g3", leaves[2])}${path("pebble", pebbles)}`,
            "",
            400
        ).replace('width="2000"', 'width="360"');
    }

    const goalFor = (key: TimeKey, up: boolean) =>
        key === "dawn"
            ? up
                ? READING_GOAL
                : framing.tight
                  ? TIGHT_DAWN
                  : GOALS.dawn
            : key === "night" && framing.tight
              ? TIGHT_NIGHT
              : GOALS[key];

    const framing = { k: 1, off: 0, mx: 0, tight: false };

    let state = clone(GOALS.day);

    let changingFrom: State | null = null;

    let goal: Goal = GOALS.day;

    let goalKey: TimeKey = "day";

    let sinceChange = 99;

    let farCanvas: HTMLCanvasElement | null = null;

    let nearCanvas: HTMLCanvasElement | null = null;

    let farPen: CanvasRenderingContext2D | null = null;

    let nearPen: CanvasRenderingContext2D | null = null;

    /** Of both canvases: the size, the corner and the scale. They fit to a screen w wide and H high with the scale k of the far mountains */
    let sizes = { w: 0, k: 1, H: 0, aw: 0, ah: 0, ax: 0, ay: 0, kA: 1, bw: 0, bh: 0, bx: 0, by: 0, kB: 1 };

    let colours = eachColour(name => toCss(state.c[name]));

    const startAct = (l: number, f: Act["f"]) => acts.push({ a: 0, l, f });

    function changeState(dt: number) {
        const start = changingFrom;
        if (sinceChange > 9 || !start) return;
        sinceChange += dt;
        const when = TIMING[goalKey] ?? {};
        const q = (k: string) => {
            const [a, l] = when[k] ?? [0, 6];
            return easeInOut((sinceChange - a) / l);
        };
        for (const k of NUMBERS) {
            state[k] = mix(start[k], goal[k], q(k));
        }
        if (goal.sink !== undefined) {
            state.sink = mix(start.sink ?? 0, goal.sink, q("sink"));
        }
        state.spine = start.spine.map((p, i) => p.map((v, j) => mix(v, goal.spine[i][j], q("spine"))));
        state.c = eachColour(name => {
            const skin = goalKey === "dawn" && /^(d.|l0|ink|eye)$/.test(name);
            const to = fromHex(goal.c[name]);
            return start.c[name].map((v, i) => mix(v, to[i], q(skin ? "skin" : "c")));
        });
        updateColours();
    }

    const updateColours = () => {
        colours = eachColour(name => toCss(state.c[name]));
    };

    /** the long body. u goes from the neck (0) to the tail (1); it grows out of its tail */
    function drawBody(
        x: CanvasRenderingContext2D,
        sp: Point[],
        W: number,
        grow: number,
        t: number,
        u0: number,
        u1: number,
        twist: boolean,
        neck = 0.62
    ) {
        const a = Math.max(u0, 1 - grow);
        const n = Math.round((u1 - a) * 64);
        if (n < 3 || W < 2) return;
        const q: Joint[] = [];
        for (let i = 0; i <= n; i++) {
            const u = a + ((u1 - a) * i) / n;
            const p = spineAt(sp, u);
            const z = spineAt(sp, Math.min(1, u + 0.008));
            const y = spineAt(sp, Math.max(0, u - 0.008));
            const dx = z[0] - y[0];
            const dy = z[1] - y[1];
            const l = Math.hypot(dx, dy) || 1;
            const nx = dy / l;
            const ny = -dx / l;
            const wave = sin(u * 15 - t * 0.55) * W * 0.13 + sin(u * 7 + t * 0.3) * W * 0.1;
            const tip = grow < 1 ? clamp((u - (1 - grow)) / 0.09) : 1;
            q.push({
                x: p[0] + nx * wave,
                y: p[1] + ny * wave,
                nx,
                ny,
                a: Math.atan2(dy, dx),
                w:
                    (W / 2) *
                    (neck + (1 - neck) * easeInOut(u / 0.2)) *
                    Math.pow(clamp((1 - u) / 0.5), 0.7) *
                    tip *
                    (1 + 0.04 * sin(t * 1.1 - u * 9)),
                s: twist ? 1 - 2 * easeInOut((u - 0.1) / 0.16) : 1
            });
        }
        x.fillStyle = colours.d3;
        x.beginPath();
        for (let i = 1; i < q.length - 1; i += 2) {
            const p = q[i];
            const h = p.w * (1.25 + 0.3 * sin(i * 1.7 + t * 0.9)) * Math.abs(p.s);
            if (h > 2) {
                mistTongue(
                    x,
                    p.x + p.nx * p.w * 0.8 * p.s,
                    p.y + p.ny * p.w * 0.8 * p.s,
                    p.a - 0.75 * p.s,
                    h * 1.5,
                    h * 0.36 * Math.sign(p.s),
                    h * 0.3 * sin(t * 1.3 + i) * p.s
                );
            }
        }
        x.fill();
        fillSoft(
            x,
            colours.d1,
            q.length
                ? [
                      ...q.map(p => [p.x + p.nx * p.w, p.y + p.ny * p.w]),
                      ...q.map(p => [p.x - p.nx * p.w, p.y - p.ny * p.w]).reverse()
                  ]
                : []
        );
        fillSoft(x, colours.d0, [
            ...q.map(p => [p.x - p.nx * p.w * 0.99 * p.s, p.y - p.ny * p.w * 0.99 * p.s]),
            ...q.map(p => [p.x - p.nx * p.w * 0.3 * p.s, p.y - p.ny * p.w * 0.3 * p.s]).reverse()
        ]);
        fillSoft(x, colours.d2, [
            ...q.map(p => [p.x + p.nx * p.w * 0.96 * p.s, p.y + p.ny * p.w * 0.96 * p.s]),
            ...q
                .map((p, i) => [
                    p.x + p.nx * p.w * (0.5 + 0.1 * sin(i * 1.3)) * p.s,
                    p.y + p.ny * p.w * (0.5 + 0.1 * sin(i * 1.3)) * p.s
                ])
                .reverse()
        ]);
        x.strokeStyle = colours.d1;
        x.lineWidth = Math.max(0.8, W * 0.045);
        x.beginPath();
        for (let i = 1; i < q.length; i += 1) {
            const p = q[i];
            if (p.w * Math.abs(p.s) < 4) continue;
            x.moveTo(p.x - p.nx * p.w * 0.92 * p.s, p.y - p.ny * p.w * 0.92 * p.s);
            x.lineTo(
                p.x - p.nx * p.w * 0.36 * p.s + cos(p.a) * p.w * 0.16,
                p.y - p.ny * p.w * 0.36 * p.s + sin(p.a) * p.w * 0.16
            );
        }
        x.stroke();
    }

    /** the head looks to the left, its eye is at (ex, ey). rise 0..1: it wells up out of the mist. lid 1 is a closed eye */
    function drawHead(
        x: CanvasRenderingContext2D,
        ex: number,
        ey: number,
        k: number,
        rot: number,
        rise: number,
        lid: number,
        slit: number,
        look: number,
        t: number,
        moon: (() => void) | null,
        tiny = false
    ) {
        if (rise < 0.02) return;
        const co = cos(rot) * k;
        const si = sin(rot) * k;
        const base = 126;
        const M = (u: number, v: number, z = 0) => {
            const e = easeInOut(rise * 1.7 - 0.7 * clamp((u + 260) / 430));
            const w = (1 - e) * 16 * sin(u * 0.05 + t);
            v = mix(base + w, v, e) + 1.6 * sin(t * 0.8 + u * 0.02);
            return [ex + u * co - v * si, ey + u * si + v * co, z];
        };
        const onFace = ([u, v, z]: Point) => M(u, v, z);
        const F = (c: string, p: Point[]) => fillSoft(x, c, p.map(onFace));
        const L = (u: number, v: number, a: number, len: number, w: number, b: number, sharp?: boolean) => {
            const p = M(u, v);
            mistTongue(x, p[0], p[1], a + rot, len * k * (0.3 + 0.7 * easeInOut(rise * 2 - 1)), w * k, b * k, sharp);
        };
        const mk = tiny ? 0.62 : 1;
        const wav = (i: number, s = 1) => sin(t * (0.8 + 0.13 * (i % 4)) * s + i * 1.9);
        // horns and mane behind
        const horn = (dx: number, dy: number, c: string) => {
            F(c, [
                [56 + dx, -78 + dy],
                [66 + dx, -112 + dy],
                [96 + dx, -142 + dy],
                [104 + dx, -176 + dy, 1],
                [116 + dx, -150 + dy],
                [150 + dx, -168 + dy],
                [206 + dx, -170 + dy, 1],
                [160 + dx, -152 + dy],
                [120 + dx, -130 + dy],
                [92 + dx, -104 + dy],
                [86 + dx, -76 + dy]
            ]);
        };
        horn(-34, 4, colours.d0);
        horn(0, 0, colours.d2);
        x.fillStyle = colours.d3;
        x.beginPath();
        for (let i = 0; i < 9; i++) {
            L(104 + 9 * (i % 3), (-96 + i * 25) * mk, -0.42 + i * 0.1, 128 + 26 * sin(i * 2.3), 15, 20 * wav(i));
        }
        x.fill();
        x.fillStyle = colours.d2;
        x.beginPath();
        for (let i = 0; i < 10; i++) {
            L(74 + 8 * (i % 3), (-88 + i * 23) * mk, -0.34 + i * 0.1, 112 + 22 * sin(i * 1.3 + 1), 17, 18 * wav(i + 4));
        }
        x.fill();
        F(colours.d1, tiny ? SMALL_FACE : FACE);
        x.fillStyle = colours.d1;
        x.beginPath();
        if (tiny) {
            for (let i = 0; i < 9; i++) {
                L(
                    70 + 13 * (i % 3) - i * 3,
                    -50 + i * 14,
                    -0.3 + i * 0.11,
                    96 + 34 * sin(i * 2.6 + 1),
                    17,
                    15 * wav(i + 9)
                );
            }
        } else {
            for (let i = 0; i < 8; i++) {
                L(60, -80 + i * 27, -0.3 + i * 0.1, 96 + 20 * sin(i * 3.1), 19, 15 * wav(i + 9));
            }
        }
        for (let i = 0; i < 3; i++) {
            L(-226 + i * 17, 38 + i * 3, 1.5 - i * 0.22, 44 - i * 6, 7, 9 * wav(i + 2));
        }
        for (let i = 0; i < 3; i++) {
            L(-40 + i * 34, 88 + i * 7, 1.1 - i * 0.16, 52, 11, 10 * wav(i + 5));
        }
        x.fill();
        // planes of the face
        F(colours.d0, [
            [-249, 6],
            [-236, 21],
            [-233, 37],
            [-206, 47],
            [-160, 49],
            [-112, tiny ? 50 : 58],
            [-62, tiny ? 58 : 76],
            [-20, tiny ? 72 : 100],
            [34, tiny ? 74 : 116],
            [40, tiny ? 60 : 88],
            [0, tiny ? 54 : 66],
            [-40, 52, 1],
            [-74, 46],
            [-112, 31],
            [-152, 32],
            [-190, 22],
            [-225, 24]
        ]);
        F(colours.d2, [
            [-84, -24, 1],
            [-114, -28],
            [-150, -31],
            [-188, -27],
            [-212, -40],
            [-240, -42],
            [-256, -29],
            [-252, -22],
            [-226, -30],
            [-204, -22],
            [-176, -13],
            [-140, -14],
            [-100, -8]
        ]);
        if (!tiny) {
            F(colours.d0, [
                [-70, 4],
                [-62, -26],
                [-20, -44],
                [26, -48],
                [58, -28],
                [72, 6],
                [40, 40],
                [-6, 46],
                [-48, 32]
            ]);
        }
        F(colours.d2, [
            [-76, -30, 1],
            [-56, -44],
            [-20, -60],
            [18, -71],
            [54, -81],
            [104, -88],
            [128, -84, 1],
            [84, -70],
            [40, -58],
            [-4, -45],
            [-44, -28]
        ]);
        F(colours.d0, [
            [-243, -19],
            [-232, -29],
            [-220, -25],
            [-222, -15],
            [-232, -12],
            [-229, -20]
        ]);
        // the mouth and one tooth
        F(colours.d0, [
            [-252, 11, 1],
            [-224, 17],
            [-190, 11],
            [-150, 21],
            [-110, 19],
            [-70, 34],
            [-34, 40],
            [-14, 28, 1],
            [-26, 46],
            [-70, 41],
            [-112, 26],
            [-152, 28],
            [-190, 18],
            [-226, 23]
        ]);
        F(colours.d3, [
            [-216, 17, 1],
            [-206, 15, 1],
            [-209, 31, 1]
        ]);
        x.strokeStyle = colours.d2;
        x.lineWidth = 2.2 * k;
        x.lineCap = "round";
        x.beginPath();
        for (const [u, v] of tiny
            ? []
            : [
                  [86, -36],
                  [104, -8],
                  [88, 22],
                  [62, 48],
                  [36, 70],
                  [116, 26],
                  [92, 58],
                  [64, 84],
                  [-120, 8],
                  [-140, -2],
                  [-104, 0],
                  [-160, 6]
              ]) {
            const a = M(u - 11, v - 8);
            const b = M(u + 7, v);
            const c = M(u - 9, v + 10);
            x.moveTo(a[0], a[1]);
            x.quadraticCurveTo(b[0], b[1], c[0], c[1]);
        }
        x.stroke();
        // the eye. The small one is half closed and looks around calmly
        if (tiny) {
            const o = 1 - lid;
            const up = 8 - 34 * o;
            const lo = 8 + 13 * Math.min(1, o * 2);
            const G = (p: Point[]) => p.map((q: Point) => M(q[0] - 26, q[1] - 8, q[2]));
            const lens = G([
                [-35, 9, 1],
                [-17, up + 1],
                [6, up - 3],
                [27, up + 1],
                [38, 3, 1],
                [17, lo],
                [-13, lo + 2]
            ]);
            fillSoft(
                x,
                colours.d0,
                G([
                    [-44, 11],
                    [-32, -15],
                    [0, -28],
                    [32, -21],
                    [48, 1],
                    [27, 23],
                    [-10, 28],
                    [-36, 21]
                ])
            );
            if (o > 0.08) {
                x.save();
                fillSoft(x, colours.eye, lens);
                x.clip();
                fillSoft(
                    x,
                    colours.ink,
                    G(
                        [-8, -5, 0, 6, 8, 6, 0, -6].map((q, i) => [
                            q + look * 9 - 1,
                            [4, 17, 23, 16, 4, -10, -17, -10][i]
                        ])
                    )
                );
                fillSoft(
                    x,
                    colours.d3,
                    G(
                        [
                            [-7, up + 5],
                            [-3, up + 3],
                            [0, up + 7],
                            [-4, up + 9]
                        ].map(q => [q[0] + look * 9, q[1]])
                    )
                );
                x.restore();
                fillSoft(
                    x,
                    colours.d1,
                    G([
                        [-40, 8, 1],
                        [-31, -13],
                        [0, -25],
                        [31, -19],
                        [43, 1, 1],
                        [27, up + 1],
                        [6, up - 3],
                        [-17, up + 1]
                    ])
                );
            }
        } else {
            const o = 1 - lid;
            const up = 50 * o - 3;
            const lo = 34 * Math.min(1, o * 1.3);
            const hole = [
                [-54, 9, 1],
                [-34, 5 - up * 0.72],
                [2, -4 - up * 1.02],
                [36, -6 - up * 0.74],
                [55, -8, 1],
                [34, 2 + lo * 0.8],
                [-4, 7 + lo],
                [-36, 8 + lo * 0.66]
            ];
            const H = hole.map(onFace);
            if (o > 0.04) {
                x.save();
                fillSoft(x, colours.d0, H);
                x.clip();
                if (moon) {
                    moon();
                } else {
                    fillSoft(
                        x,
                        colours.eye,
                        [
                            [-46, 0],
                            [-34, -36],
                            [0, -48],
                            [36, -34],
                            [46, 2],
                            [30, 36],
                            [-4, 46],
                            [-36, 32]
                        ].map(onFace)
                    );
                }
                if (slit > 0.02) {
                    const p = M(look * 22 - 2, -2);
                    const w = (4.5 + 2 * sin(t * 0.4)) * slit * k;
                    x.fillStyle = colours.d0;
                    x.beginPath();
                    x.moveTo(p[0], p[1] - 40 * k);
                    x.bezierCurveTo(
                        p[0] + w * 1.6,
                        p[1] - 14 * k,
                        p[0] + w * 1.7,
                        p[1] + 16 * k,
                        p[0] + 1,
                        p[1] + 40 * k
                    );
                    x.bezierCurveTo(p[0] - w * 1.8, p[1] + 13 * k, p[0] - w * 1.5, p[1] - 16 * k, p[0], p[1] - 40 * k);
                    x.fill();
                }
                x.restore();
            }
            x.strokeStyle = colours.d3;
            x.lineWidth = 3.2 * k;
            x.beginPath();
            const [e1, e2, e3] = [
                [-58, 6],
                [0, 34],
                [60, -10]
            ].map(onFace);
            if (o < 0.15) {
                x.moveTo(e1[0], e1[1]);
                x.quadraticCurveTo(e2[0], e2[1], e3[0], e3[1]);
                x.stroke();
            }
            F(colours.d1, [
                [-66, 3],
                [-54, -8 - up * 0.4],
                [-20, -14 - up * 0.8],
                [16, -20 - up * 0.84],
                [56, -14 - up * 0.4],
                [76, -8],
                [62, -46],
                [20, -58],
                [-30, -44],
                [-66, -22]
            ]);
        }
        x.fillStyle = colours.d2;
        x.beginPath();
        for (const i of [0, 1]) {
            const b = Math.max(0, sin(t * 0.9 - i * 0.5));
            if (b > 0.05) {
                L(-256, -16 + i * 7, 3.0 - i * 0.35, (tiny ? 90 : 120) * b, 8 * b, 14 * wav(i), true);
            }
        }
        x.fill();
        // eyebrow of mist and the long whiskers
        x.fillStyle = colours.d3;
        x.beginPath();
        for (let i = 0; i < 4; i++) {
            L(
                (-24 + i * 24) * (tiny ? 0.8 : 1),
                (-52 - i * 9) * (tiny ? 0.8 : 1),
                -0.7 + i * 0.14,
                74 + 12 * i,
                8,
                9 * wav(i + 7),
                true
            );
        }
        x.fill();
        for (const [s, l, z] of [
            [-1, 190, 2],
            [1, 230, 0]
        ]) {
            const A = [];
            const B = [];
            let xx = -228;
            let yy = -4 + s * 6;
            for (let i = 0; i <= 14; i++) {
                const u = i / 14;
                const w = 4.6 * Math.pow(1 - u, 0.7) * Math.min(1, 0.15 + u * 5);
                const a = s * (2.5 - 2.9 * u) + 0.55 * u * sin(u * 5 - t * 0.9 + z) * 1.4;
                A.push([xx + sin(a) * w, yy - cos(a) * w]);
                B.unshift([xx - sin(a) * w, yy + cos(a) * w]);
                xx += (cos(a) * l) / 14;
                yy += (sin(a) * l) / 14;
            }
            F(s > 0 ? colours.d3 : colours.d2, [...A, ...B]);
        }
    }

    /** The middle, the near and the far ridge */
    let ridges: Path2D[] | null = null;

    function drawMoon(x: CanvasRenderingContext2D, cx: number, cy: number, q: number, eye: number) {
        disc(x, colours.moon, cx, cy, q);
        x.globalAlpha = 0.5;
        const c = eye > 0.5 ? colours.l0 : colours.d2;
        if (eye < 0.5) {
            fillSoft(x, c, [
                [cx - 20, cy - 22],
                [cx - 4, cy - 30],
                [cx + 10, cy - 22],
                [cx + 2, cy - 12],
                [cx - 12, cy - 8],
                [cx - 25, cy - 12]
            ]);
            fillSoft(x, c, [
                [cx + 12, cy - 4],
                [cx + 26, cy - 10],
                [cx + 30, cy + 4],
                [cx + 18, cy + 12],
                [cx + 8, cy + 6]
            ]);
            fillSoft(x, c, [
                [cx - 22, cy + 10],
                [cx - 8, cy + 6],
                [cx - 2, cy + 18],
                [cx - 12, cy + 26],
                [cx - 24, cy + 20]
            ]);
        }
        x.globalAlpha = 1;
    }

    let look = 0;

    let blink = 0;

    let peek = 0;

    let acts: Act[] = [];

    function paintFar(t: number) {
        const x = farPen;
        if (!x) return;
        x.setTransform(sizes.kA, 0, 0, sizes.kA, -sizes.ax * sizes.kA, -sizes.ay * sizes.kA);
        x.clearRect(sizes.ax, sizes.ay, sizes.aw, sizes.ah);
        const m = state.moon;
        if (state.sun < 20) {
            disc(x, colours.halo, 1104, state.sun, 52, 2);
            disc(x, colours.sun, 1104, state.sun, 33);
        }
        if (m < 30 && state.big < 0.9 && !(goalKey === "dawn" && sinceChange < 9)) {
            disc(x, colours.halo, MOON[0], m, MOON[1] * 1.36, 1);
            drawMoon(x, MOON[0], m, MOON[1], 0);
        }
        ridges = ridges || [
            new Path2D(land(MIDDLE_RIDGE, 2, 60)),
            new Path2D(land(NEAR_RIDGE, 2.2, 60)),
            new Path2D(land(FAR_RIDGE, 1.6, 60))
        ];
        x.fillStyle = colours.rf;
        x.fill(ridges[2]);
        mistBars(x, colours.bar, [[852, 1064, -124, 9]], state.bars * 0.9, t, 11);
        x.fillStyle = colours.r0;
        x.fill(ridges[0]);
        const tw = goalKey !== "dawn" || sinceChange < 2.85 || (framing.tight && !reading);
        const grow = state.body;
        const fly = goalKey === "dawn";
        mistBars(
            x,
            colours.bar,
            [
                [1006, 1300, -90, 13],
                [1064, 1226, -70, 7]
            ],
            state.bars,
            t,
            1
        );
        mistBars(
            x,
            colours.bar,
            [
                [330, 700, -170, 11],
                [420, 640, -150, 9]
            ],
            state.bars,
            t,
            5
        );
        mistBars(
            x,
            colours.bar,
            [
                [1300, 1620, -150, 11],
                [1380, 1540, -130, 9]
            ],
            state.bars,
            t,
            8
        );
        const rot = state.turn + 0.015 * sin(t * 0.5);
        const W = state.fat * (1 + 0.05 * sin(t * 0.9));
        if (grow > 0.02) {
            drawBody(x, state.spine, W, grow, t, 0.56, 1, false);
        }
        if (state.big > 0.02) {
            const shut = goalKey === "dawn" ? easeInOut(sinceChange / 0.8) : 0;
            x.save();
            x.translate(0, 250 * (state.sink ?? 0));
            drawBody(x, NECK, 96 * easeInOut(state.big * 1.4 - 0.4), 1, t, 0, 1, false);
            drawHead(
                x,
                MOON[0],
                EYE_HEIGHT,
                1,
                0.17 + 0.012 * sin(t * 0.45),
                state.big,
                Math.max(state.lid, blink, shut),
                state.slit,
                look,
                t,
                () => {
                    disc(x, colours.l0, MOON[0], EYE_HEIGHT, MOON[1] * 1.12);
                    drawMoon(x, MOON[0], EYE_HEIGHT, MOON[1] * 0.97, 1);
                }
            );
            x.restore();
        }
        x.fillStyle = colours.r1;
        x.fill(ridges[1]);
        if (grow > 0.02) {
            drawBody(x, state.spine, W, grow, t, 0, fly ? 1 : 0.57, tw, 0.92);
        }
        if (state.small > 0.02 && grow > 0.8) {
            const p = spineAt(state.spine, 0);
            const k = fly ? 0.44 * (state.fat / 26) : 0.42;
            drawHead(
                x,
                p[0] - 40,
                p[1] - 2,
                k,
                rot + (fly ? 0.1 : -0.05),
                state.small,
                fly ? Math.max(state.lid, blink) : 1 - peek,
                peek,
                look,
                t,
                null,
                true
            );
        }
        mistBars(
            x,
            colours.bar,
            [
                [884, 1110, -62, 10],
                [828, 1060, -40, 13],
                [930, 1190, -30, 8]
            ],
            state.bars,
            t,
            3
        );
        mistBars(
            x,
            colours.bar,
            [
                [1170, 1420, -58, 14],
                [1230, 1500, -36, 9]
            ],
            state.bars,
            t,
            6
        );
    }

    /* bamboo that bends as one body */
    let bamboo: Culm[] = [];

    let gusts: Gust[] = [];

    /** The gust that bends the whole grove is on its way */
    let bigGust = false;

    let falling: Bit[] = [];

    /** The first ones are everywhere in the air, the later ones come from above */
    let bitsEverywhere = false;

    let denseTuft!: Path2D;

    let lightTuft!: Path2D;

    let leafPath!: Path2D;

    function plantBamboo() {
        startRandom(55);
        bamboo = [];
        for (let i = 0; i < 20; i++) {
            const n = i / 19;
            const x = i < 15 ? 330 + (460 * n) / 0.737 + between(-12, 12) : [794, 805, 818, 829, 840][i - 15];
            bamboo.push({
                x,
                y: between(14, 60) + (i > 14 ? 22 : 0),
                h: between(330, 520),
                w: i % 3 ? between(5, 8) : between(8, 12),
                lean: between(-16, 40),
                b: 0,
                v: 0,
                p: between(0, 6),
                tufts: Array.from({ length: 6 }, (_, k) => [
                    between(0.42, 0.98),
                    between(-1, 1) < 0 ? -1 : 1,
                    between(0.7, 1.25),
                    k % 2
                ])
            });
        }
        bamboo.sort((a, b) => a.y - b.y);
        const mk = (n: number) => {
            let d = "";
            for (let i = 0; i < n; i++) {
                const a = between(0.15, 1.5);
                const l = between(20, 38);
                const bx = between(0, 16);
                const by = between(-6, 6);
                const ux = cos(a);
                const uy = sin(a);
                const w = between(2, 3.2);
                d += `M${short(bx)} ${short(by)}Q${short(bx + ux * l * 0.3 + uy * w)} ${short(by + uy * l * 0.3 - ux * w)} ${short(bx + ux * l)} ${short(by + uy * l)}Q${short(bx + ux * l * 0.35 - uy * w)} ${short(by + uy * l * 0.35 + ux * w)} ${short(bx)} ${short(by)}Z`;
            }
            return new Path2D(d);
        };
        denseTuft = mk(9);
        lightTuft = mk(7);
        leafPath = new Path2D(mapleLeaf(0, 0, 1, 0));
    }

    const wind = (x: number, t: number) => {
        let g = 0.05 * sin(t * 0.7 + x * 0.01) + 0.03 * sin(t * 1.3 + x * 0.02);
        for (const q of gusts) {
            const d = (x - q.x) / 150;
            g += q.f * Math.exp(-d * d) * (d > 0 ? 1 : 0.8);
        }
        return g;
    };

    function paintNear(dt: number, t: number) {
        const x = nearPen;
        if (!x) return;
        x.setTransform(sizes.kB, 0, 0, sizes.kB, -sizes.bx * sizes.kB, -sizes.by * sizes.kB);
        x.clearRect(sizes.bx, sizes.by, sizes.bw, sizes.bh);
        const right = sizes.bx + sizes.bw;
        bigGust = bigGust && gusts.some(q => q.f > 0.35 && q.x > 100);
        gusts = gusts.filter(q => (q.x -= q.s * dt) > 100);
        for (const c of bamboo) {
            const h = Math.min(dt, 0.05);
            c.v += ((-wind(c.x, t) - c.b) * 14 - c.v * 2.6) * h;
            c.b += c.v * h;
            if (c.x < sizes.bx - 60 || c.x > right) continue;
            const n = 9;
            const L = [];
            const Q = [];
            const pt = (u: number) => [
                c.x + c.lean * u * u + c.b * c.h * 0.62 * Math.pow(u, 1.8),
                c.y - c.h * u + Math.abs(c.b) * c.h * 0.2 * u * u
            ];
            x.fillStyle = colours.b0;
            x.beginPath();
            for (let i = 0; i <= n; i++) {
                const p = pt(i / n);
                const w = (c.w / 2) * (1 - (0.75 * i) / n);
                L.push([p[0] - w, p[1]]);
                Q.push([p[0] + w, p[1]]);
            }
            L.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])));
            for (let i = n; i >= 0; i--) {
                x.lineTo(Q[i][0], Q[i][1]);
            }
            x.fill();
            x.fillStyle = colours.b1;
            x.beginPath();
            for (let i = 0; i < n; i++) {
                const a = L[i];
                const b = Q[i];
                const d = L[i + 1];
                const e = Q[i + 1];
                x.moveTo(b[0], b[1] - 1.5);
                x.lineTo(e[0], e[1] + 1.2);
                x.lineTo(mix(d[0], e[0], 0.42), e[1] + 1.2);
                x.lineTo(mix(a[0], b[0], 0.42), b[1] - 1.5);
            }
            x.fill();
            x.fillStyle = colours.b2;
            x.beginPath();
            for (let i = 1; i <= n; i++) {
                const a = L[i];
                const b = Q[i];
                x.rect(a[0] - 0.8, a[1] - 0.6, b[0] - a[0] + 1.6, 1.4);
            }
            x.fill();
            if (state.warm > 0.2 && c.x > 640) {
                x.globalAlpha = state.warm;
                x.fillStyle = "#c8703a";
                x.beginPath();
                x.moveTo(Q[0][0], Q[0][1]);
                for (let i = 1; i < 5; i++) {
                    x.lineTo(Q[i][0], Q[i][1]);
                }
                for (let i = 3; i >= 0; i--) {
                    x.lineTo(Q[i][0] - 2.4 * (1 - i / 4), Q[i][1]);
                }
                x.fill();
                x.globalAlpha = 1;
            }
            for (const [u, s, k, z] of c.tufts) {
                const p = pt(u);
                x.save();
                x.translate(p[0], p[1]);
                x.rotate(-c.b * 1.5 * u + 0.06 * sin(t * 1.4 + c.p + u * 5));
                x.scale(s * k, k);
                x.fillStyle = z ? colours.b1 : colours.b2;
                x.fill(z ? denseTuft : lightTuft);
                x.restore();
            }
        }
        // steam from the hot spring
        // steam: torn strips leave the water wide and low, rise one above the other, get thin and fall apart
        const g = wind(860, t);
        for (let j = 4; j >= 0; j--) {
            const v = t * 0.085 + j / 5;
            const u = v % 1;
            const no = Math.floor(v) * 5 + j;
            const w = (92 - 58 * u) * (0.75 + 0.25 * state.steam);
            const h = 6.6 * Math.min(1, u * 7) * Math.pow(1 - u, 0.9);
            const cx = 860 + sin(u * 3.6 + no * 2.4) * 17 * u - g * 130 * u;
            if (h > 0.5) {
                for (const q of tornMist(
                    cx - w / 2,
                    cx + w / 2,
                    25 - u * (30 + 16 * state.steam),
                    h,
                    no * 1.7,
                    t * 1.6
                )) {
                    fillSoft(x, j % 2 ? colours.mist : colours.mist2, q);
                }
            }
        }
        // leaves, later snow
        const want = Math.round(
            (state.leaves + (sinceChange < 5 && goalKey === "night" ? 90 : 0)) * Math.min(1, 0.5 + sizes.bw / 1600)
        );
        const top = sizes.by;
        while (falling.length < want && dt) {
            const rain = goalKey === "night" && sinceChange < 5;
            falling.push({
                vx: 0,
                x: sizes.bx + Math.random() * (sizes.bw + 160),
                y: rain
                    ? -120 - Math.random() * 130
                    : bitsEverywhere
                      ? top + Math.random() * sizes.bh
                      : top - 10 - Math.random() * 260,
                s: 4 + Math.random() * 4.5,
                p: Math.random() * 6.3,
                v: 22 + Math.random() * 22,
                c: LEAF_COLOURS[Math.floor(Math.random() * 3)],
                snow: Math.random() < state.snow
            });
        }
        bitsEverywhere = false;
        falling = falling.filter(q => {
            q.y += q.v * dt * (q.snow ? 0.62 : 1);
            const g = wind(q.x, t);
            q.x += (sin(t * 0.9 + q.p) * (q.snow ? 9 : 22) - 10 - g * 420 - (q.vx || 0)) * dt;
            if (g > 0.12) {
                q.y -= g * 60 * dt;
            }
            const out = q.y > 210 + q.s * 8 || q.x < sizes.bx - 20;
            if (out && falling.length <= want) {
                q.y = top - 10;
                q.x = sizes.bx + Math.random() * (sizes.bw + 160);
                q.snow = Math.random() < state.snow;
                return true;
            }
            return !out;
        });
        for (const q of falling) {
            x.fillStyle = colours[q.c];
            if (q.snow) {
                const s = q.s * 0.34;
                x.beginPath();
                x.moveTo(q.x, q.y - s);
                x.lineTo(q.x + s, q.y - s * 0.2);
                x.lineTo(q.x + s * 0.5, q.y + s);
                x.lineTo(q.x - s * 0.7, q.y + s * 0.7);
                x.lineTo(q.x - s, q.y - s * 0.3);
                x.fill();
            } else {
                const a = t * 0.8 + q.p;
                x.save();
                x.translate(q.x, q.y);
                x.rotate(sin(a) * 1.1 + q.p);
                x.scale(q.s, q.s * (0.25 + 0.75 * Math.abs(cos(a * 1.3))));
                x.fill(leafPath);
                x.restore();
            }
        }
    }

    /** Short phones have little room between heading and ground: the far mountains get smaller there, so that moon and dragon stay in view */

    const belowTitle = () => {
        const q = title();
        return q ? q.getBoundingClientRect().bottom + 38 : innerHeight * 0.15;
    };

    function makeRoom() {
        const slot = campSlot();
        const H = innerHeight;
        const base = H * 0.4;
        const g = cam.h;
        const z = (f: number) => base + (g - base) * f;
        const up = world.dataset["view"] === "sky";
        const write = world.dataset["view"] === "write";
        let top =
            slot && !up
                ? Math.max(24, slot.getBoundingClientRect().top + (slot.dataset["fit"] === "low" ? 0 : scrollY))
                : H * 0.15;
        if (write) {
            top = 0;
        }
        if (g > H * 0.62 && !up) {
            top = H * 0.15;
        }
        const high = g > H * 0.5;
        const k = high
            ? Math.max(0.42, Math.min(1, H / 844))
            : write
              ? 0.8
              : Math.max(0.52, Math.min(1, (g - top - 2) / 90));
        const y = write
            ? 0
            : high
              ? Math.max(0, belowTitle() + 6 + 292 * k - z(0.35))
              : k < 1
                ? top - 4 + 180 * k - z(0.35)
                : Math.max(Math.min(0, g + 68 - z(0.35)), top - 4 + 180 - z(0.35));
        const off = cam.x + 180 * cam.s - innerWidth / 2;
        const set = (n: string, v: string) => world.style.setProperty("--mo-" + n, v);
        framing.mx =
            (high ? (k - 1) * 150 : 0) +
            Math.min(0, Math.min(innerWidth, 390 * Math.max(1, cam.s)) * 0.31 - 125) * (innerWidth > 700 ? 0 : 1);
        set("k", k.toFixed(3));
        set("far", `${framing.mx.toFixed(1)}px ${y.toFixed(1)}px`);
        set("sky", Math.max(0, top + 4 + 178 * k - z(0.3)).toFixed(1) + "px");
        set("roof", high ? "-150px" : Math.max(0, top + 150 + (innerWidth > 700 ? 14 : 6) - z(0.4)).toFixed(1) + "px");
        framing.k = k;
        framing.off = Math.abs(off);
        const t = k < 0.97 && !high;
        if (t !== framing.tight) {
            framing.tight = t;
            goal = goalFor(goalKey, goal === READING_GOAL);
            if (sinceChange > 9) {
                state = clone(goal);
            }
        }
    }

    function fitCanvases() {
        if (!farCanvas || !nearCanvas) return;
        const w = Math.ceil(innerWidth + framing.off * 2);
        const k = framing.k;
        const d = Math.min(innerWidth < 700 ? 2 : 1.4, devicePixelRatio || 1);
        if (sizes.w === w && sizes.H === innerHeight && sizes.k <= k) return;
        const aw = Math.min(1900, w / k + 24 + 2 * Math.abs(framing.mx) + (k < 1 ? 250 * (1 / k - 1) : 0));
        const ah = 580;
        const bw = w + 24;
        sizes = {
            w,
            k,
            H: innerHeight,
            aw,
            ah,
            ax: 1000 - aw / 2,
            ay: -570,
            kA: d * Math.min(1, k * 1.1),
            bw,
            bh: 830,
            bx: 1000 - bw / 2,
            by: -600,
            kB: Math.min(1.7, d)
        };
        farCanvas.width = aw * sizes.kA;
        farCanvas.height = ah * sizes.kA;
        farCanvas.style.cssText = `left:${sizes.ax}px;top:${sizes.ay}px;transform-origin:${1125 - sizes.ax}px ${-sizes.ay}px;width:${aw}px;height:${ah}px`;
        nearCanvas.width = bw * sizes.kB;
        nearCanvas.height = sizes.bh * sizes.kB;
        nearCanvas.style.cssText = `left:${sizes.bx}px;top:${sizes.by}px;width:${bw}px;height:${sizes.bh}px`;
        farPen = context(farCanvas);
        nearPen = context(nearCanvas);
    }

    let viewObserver: MutationObserver | null = null;

    let nearWaited = 0;

    let farWaited = 0;

    let nextGust = 5;

    let nextBlink = 6;

    let reading = false;

    function frame(dt: number, t: number) {
        fitCanvases();
        changeState(dt);
        nearWaited += dt;
        const up = goalKey === "dawn" && world.dataset["view"] === "sky";
        if (up !== reading) {
            reading = up;
            if (goalKey === "dawn") {
                changingFrom = clone(state);
                goal = goalFor("dawn", up);
                sinceChange = still() || !dt ? 99 : 0;
                if (sinceChange === 99) {
                    state = clone(goal);
                }
                goalKey = "dawn";
            }
        }
        if (dt && (nextGust -= dt) < 0) {
            nextGust = 7 + Math.random() * 8;
            gusts.push({ x: 1500, s: 260 + Math.random() * 90, f: 0.16 + Math.random() * 0.16 });
        }
        if ((goalKey === "witching" || goalKey === "dawn") && sinceChange > 9) {
            nextBlink -= dt;
            blink = nextBlink < 0 ? Math.pow(sin(Math.min(1, -nextBlink / 0.9) * 3.1416), 0.6) : 0;
            if (nextBlink < -0.9) {
                nextBlink = 5 + Math.random() * 6;
            }
        } else {
            blink *= 0.9;
        }
        for (const m of acts) {
            m.a += dt;
        }
        look = 0.5 * sin(t * 0.23) + 0.3 * sin(t * 0.61);
        peek = 0;
        for (const m of acts) {
            m.f(m.a, dt);
        }
        acts = acts.filter(m => m.a < m.l);
        if (!dt) {
            paintFar(t);
            paintNear(0, t);
        } else if (nearWaited > 0.03) {
            paintNear(nearWaited, t);
            nearWaited = 0;
        } else if ((farWaited += dt) > 0.034) {
            paintFar(t);
            farWaited = 0;
        } // each canvas about 30 times per second, never both in one frame
    }

    return {
        name: "The mountain that listens",
        times: [
            { key: "day", name: "Maple evening" },
            { key: "dusk", name: "Lantern hour" },
            { key: "night", name: "The moon that is too big" },
            { key: "witching", name: "The mountain wakes" },
            { key: "dawn", name: "First snow" }
        ],
        back: () =>
            layer(
                "sky",
                0.3,
                drawing(
                    [-420, -262, -178, -128, -88].map((y, i) => band("s" + (i + 1), y, 70 + i)).join(""),
                    "mo-bands"
                ) +
                    drawing(stars(70, 3), "mo-st1") +
                    drawing(stars(50, 8), "mo-st2")
            ) +
            layer("far", 0.35, "<canvas></canvas>") +
            layer("hillbox", 0.45, drawing(cedarHill())) +
            layer("mountbox", 0.65, templeMountain() + drawing(lanterns(), "mo-lamps")) +
            layer(
                "nearbox",
                1,
                drawing(bank()) +
                    heron() +
                    mistOnTheBridge() +
                    thicket() +
                    drawing(nearCedars()) +
                    "<canvas></canvas>" +
                    bathingMonkeys()
            ) +
            layer("roof", 0.4, drawing(bareBoughs(), "mo-bare") + CROWNS.map(mapleCrown).join("")),
        floor,
        fore: () => "",
        enter(el) {
            running.stop();
            viewObserver?.disconnect();
            viewObserver = new MutationObserver(() => {
                makeRoom();
                if (still() || fire.speed < 1) {
                    fitCanvases();
                    paintFar(3);
                    paintNear(0, 3);
                }
            });
            viewObserver.observe(find(el, ".mo-far"), { attributes: true, attributeFilter: ["style"] });
            farCanvas = find<HTMLCanvasElement>(world, ".mo-far canvas");
            nearCanvas = find<HTMLCanvasElement>(world, ".mo-nearbox canvas");
            sizes = { ...sizes, w: 0 };
            if (!bamboo.length) {
                plantBamboo();
            }
            falling = [];
            bitsEverywhere = false;
            gusts = [];
            bigGust = false;
            acts = [];
            updateColours();
        },
        leave() {
            running.stop();
            viewObserver?.disconnect();
            viewObserver = null;
            acts = [];
            ["k", "far", "sky", "roof"].forEach(n => world.style.removeProperty("--mo-" + n));
            releaseCanvases(world);
            farCanvas = null;
            nearCanvas = null;
            farPen = null;
            nearPen = null;
        },
        time(i, jump) {
            goalKey = TIME_KEYS[i];
            reading = goalKey === "dawn" && world.dataset["view"] === "sky";
            goal = goalFor(goalKey, reading);
            if (jump || still() || fire.speed < 1) {
                // the new colours are set before the page allows transitions again
                void getComputedStyle(find<SVGElement>(world, ".mo-l0")).fill;
                acts = [];
                world
                    .querySelectorAll(".mo-veil, .mo-h1, .mo-h2, .mo-flight, .mo-wing, .mo-lamp, .mo-shade, .mo-eyes")
                    .forEach(e =>
                        e
                            .getAnimations()
                            .filter(a => a.constructor.name === "Animation")
                            .forEach(a => a.cancel())
                    );
                state = clone(goal);
                changingFrom = null;
                sinceChange = 99;
                updateColours();
                falling = [];
                bitsEverywhere = true;
                if (farCanvas) {
                    fitCanvases();
                    for (let k = 0; k < 8; k++) {
                        paintNear(0.5, 3 + k * 0.5);
                    }
                    paintFar(3);
                }
            } else {
                changingFrom = clone(state);
                sinceChange = 0;
            }
        },
        frame,
        moments: {
            gust: {
                ms: 6500,
                times: ["day", "dusk", "night"],
                run(w) {
                    let due = 0;
                    startAct(6.5, (a, dt) => {
                        if (a < 0.1 && !bigGust) {
                            bigGust = true;
                            gusts.push({ x: 1330, s: 250, f: 0.55 }, { x: 1560, s: 270, f: 0.4 });
                        }
                        if (a < 3.6 && (due += 34 * dt) > 1) {
                            for (; due > 1; due--) {
                                falling.push({
                                    x: sizes.bx + sizes.bw + 10 + Math.random() * 60,
                                    y: -200 + Math.random() * 300,
                                    s: 5 + Math.random() * 6,
                                    p: Math.random() * 6,
                                    v: 6 + Math.random() * 18,
                                    vx: 90 + Math.random() * 110,
                                    c: GUST_COLOURS[Math.floor(due * 7) % 4]
                                });
                            }
                        }
                    });
                    [6, 5, 4, 3, 2, 1].forEach((n, i) =>
                        running.animate(
                            find(w, ".mo-n" + n),
                            [
                                { translate: "0 0", rotate: "0deg" },
                                { translate: "-16px 3px", rotate: "-.8deg", offset: 0.3 },
                                { translate: "7px -2px", rotate: ".4deg", offset: 0.62 },
                                { translate: "0 0", rotate: "0deg" }
                            ],
                            { duration: 3400, delay: 300 + i * 420, easing: "ease-in-out" }
                        )
                    );
                }
            },
            /** the lamps go out one after another, from the summit down to the camp. As if somebody walked past them */
            steps: {
                ms: 10500,
                times: ["night", "dusk"],
                run(w) {
                    w.querySelectorAll(".mo-lamp").forEach((l, i) => {
                        if (i > 10) return;
                        const out = (0.6 + (10 - i) * 0.62) / 10.5;
                        const on = (8.4 + i * 0.16) / 10.5;
                        running.animate(
                            l,
                            [
                                [0, 1],
                                [out - 0.02, 1],
                                [out - 0.012, 0.35],
                                [out - 0.006, 0.9],
                                [out, 0],
                                [on, 0],
                                [on + 0.012, 0.6],
                                [on + 0.02, 0.3],
                                [on + 0.04, 1],
                                [1, 1]
                            ].map(([offset, opacity]) => ({ offset, opacity })),
                            10500
                        );
                    });
                }
            },
            /** somebody stands on the bridge until the mist has passed */
            bridge: {
                ms: 12000,
                times: ["dusk", "witching"],
                run(w) {
                    const g = (c: string) => find(w, ".mo-" + c);
                    const p = (el: Element, k: Keyframe[] | PropertyIndexedKeyframes, o: KeyframeAnimationOptions) =>
                        running.animate(el, k, { fill: "backwards", ...o });
                    const at = (el: Element, l: [number, Keyframe][]) =>
                        p(
                            el,
                            l.map(([t, o]) => ({ offset: t / 12, ...o })),
                            { duration: 12000, easing: "linear" }
                        );
                    const vis = (el: Element, a: number, b: number, f = 0.3) =>
                        at(el, [
                            [0, { opacity: 0 }],
                            [a, { opacity: 0 }],
                            [a + f, { opacity: 1 }],
                            [b, { opacity: 1 }],
                            [b + 0.01, { opacity: 0 }],
                            [12, { opacity: 0 }]
                        ]);
                    at(g("v1"), [
                        [0, { transform: "translateX(230px) scaleX(.7)", opacity: 1 }],
                        [2.5, { transform: "translateX(12px) scaleX(1.05)", opacity: 1 }],
                        [4.6, { transform: "translateX(-120px) scaleX(1.25)", opacity: 1 }],
                        [6.6, { transform: "translateX(-250px) scale(1.5, .1)", opacity: 1 }],
                        [6.7, { transform: "translateX(-260px) scale(1.5, 0)", opacity: 0 }],
                        [12, { opacity: 0 }]
                    ]);
                    at(g("v2"), [
                        [0, { transform: "translateX(290px) scaleX(.8)", opacity: 1 }],
                        [2.7, { transform: "translateX(-6px) scaleX(1)", opacity: 1 }],
                        [3.9, { transform: "translateX(-60px) scaleX(1.1)", opacity: 1 }],
                        [7, { transform: "translateX(-300px) scale(1.3, .1)", opacity: 1 }],
                        [7.1, { transform: "translateX(-300px) scale(1.3, 0)", opacity: 0 }],
                        [12, { opacity: 0 }]
                    ]);
                    vis(g("h1"), 2, 8.6);
                    vis(g("h2"), 8.6, 9.7, 0.01);
                    running.animate(
                        g("h1"),
                        [
                            { transform: "none" },
                            { transform: "none", offset: 0.55 },
                            { transform: "rotate(-5deg) skewX(5deg)", offset: 0.58 },
                            { transform: "rotate(-5deg) skewX(5deg)", offset: 0.68 },
                            { transform: "none", offset: 0.71 },
                            { transform: "none" }
                        ],
                        12000
                    );
                    p(
                        g("flight"),
                        [
                            { opacity: 1, transform: "translate(0, 0) scale(1.2)" },
                            { opacity: 1, transform: "translate(-60px, -48px) scale(1.2)", offset: 0.45 },
                            { opacity: 1, transform: "translate(-200px, -92px) scale(.8)", offset: 0.93 },
                            { opacity: 0, transform: "translate(-222px, -98px) scale(.74)" }
                        ],
                        { duration: 2300, delay: 9700, fill: "none", easing: "cubic-bezier(.4, 0, .8, .8)" }
                    );
                    p(
                        g("wing"),
                        [{ transform: "scaleY(1)" }, { transform: "scaleY(-.75)" }, { transform: "scaleY(1)" }],
                        { duration: 560, iterations: 4, delay: 9700, fill: "none", easing: "ease-in-out" }
                    );
                }
            },
            /** two pairs of eyes in the steam. In the morning one sees who it was */
            bathers: {
                ms: 9000,
                times: ["witching", "night"],
                run(w) {
                    w.querySelectorAll(".mo-shade").forEach((e, i) => {
                        running.animate(
                            e,
                            [
                                { opacity: 0, transform: "translateY(9px)" },
                                { opacity: 1, transform: "translateY(0)", offset: 0.16 },
                                { opacity: 1, transform: "translateY(0)", offset: 0.84 },
                                { opacity: 0, transform: "translateY(11px)" }
                            ],
                            { duration: 7800 - i * 1200, delay: i * 1300, fill: "backwards", easing: "ease-in-out" }
                        );
                        running.animate(
                            find(e, ".mo-eyes"),
                            [
                                [0, 0],
                                [0.2, 0],
                                [0.24, 1],
                                [0.5, 1],
                                [0.52, 0.05],
                                [0.54, 1],
                                [0.6, 0.05],
                                [0.62, 1],
                                [0.8, 1],
                                [0.83, 0],
                                [1, 0]
                            ].map(([o, v]) => ({ offset: o, transform: `scaleY(${v})` })),
                            { duration: 7800 - i * 1200, delay: i * 1300, fill: "backwards" }
                        );
                    });
                }
            },
            /** at night the sleeper opens one eye a little. In the witching hour it looks at everybody, one after the other */
            glance: {
                ms: 9000,
                times: ["witching", "night"],
                run() {
                    nextBlink = 11;
                    startAct(9, a => {
                        const e = (x: number, l: number) => easeInOut((a - x) / l);
                        peek = goalKey === "night" ? 0.62 * (e(0.8, 2) - e(6.2, 1.6)) : 0;
                        look = mix(mix(mix(look, -1, e(0.4, 1)), 0.15, e(2.6, 0.5)), 1, e(4.4, 0.7));
                        if (goalKey === "witching") {
                            blink = Math.max(e(2.1, 0.4) - e(2.5, 0.5), e(6.2, 1) - e(7.6, 1.2));
                        }
                        if (a > 8) {
                            look = mix(1, 0.5 * sin(a), e(8, 1));
                        }
                    });
                }
            },
            /** snow slides from the bamboo, the grove straightens up */
            slide: {
                ms: 6000,
                times: ["dawn"],
                run(w) {
                    let done = 0;
                    startAct(6, (a, dt) => {
                        for (const c of bamboo) {
                            if (c.x > 640) {
                                const on = clamp(a * 2.2 - (c.x - 640) / 160);
                                if (a < 2.6) {
                                    c.v -= on * 3.4 * dt * (c.x > 780 ? 1 : 0.6);
                                }
                            }
                        }
                        if (a > 2.5 && !done) {
                            done = 1;
                            for (let i = 0; i < 90; i++) {
                                falling.push({
                                    x: 780 + Math.random() * 130,
                                    y: -260 + Math.random() * 120,
                                    s: 5 + Math.random() * 13,
                                    p: Math.random() * 6,
                                    v: 120 + Math.random() * 130,
                                    vx: -30 + Math.random() * 20,
                                    c: i % 3 ? "l0" : "l1",
                                    snow: true
                                });
                            }
                        }
                    });
                    running.animate(
                        find(w, ".mo-apes"),
                        [
                            { transform: "none" },
                            { transform: "translateY(3px)", offset: 0.5 },
                            { transform: "translateY(5px)", offset: 0.58 },
                            { transform: "none" }
                        ],
                        { duration: 5000, easing: "ease-in-out" }
                    );
                }
            }
        }
    };
};
