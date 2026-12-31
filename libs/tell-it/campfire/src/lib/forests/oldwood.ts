/* The Wood That Listens. An oak older than the villages holds the camp in its roots like in two hands. Hour by hour
   something else comes closer to hear the stories. At night one sees only eyes; at cockcrow one sees whose they were. */

import { Point, Random, clamp, mix, round1, seededRandom, smoothstep, softLine } from "./drawing";
import { CreateForest } from "./forest.types";
import { context, find, releaseCanvases, title } from "./page";
import { createRunning } from "./running";
export { styles } from "./oldwood.styles";

type Limb = ReturnType<typeof limb>;
type Hour = (typeof HOUR_VALUES)[number];
type Wall = ReturnType<typeof barkColumns> & { beech?: boolean };

interface BarkOptions {
    y0: number;
    y1: number;
    /** From where to where across the trunk, -1 to 1 */
    v0?: number;
    v1?: number;
    len?: number;
    wide?: number;
    wild?: number;
}

const path = (d: string, cls: string, more = "") => `<path class="${cls}" d="${d}" ${more}/>`;

const group = (cls: string, inner: string, more = "") => `<g class="${cls}" ${more}>${inner}</g>`;

/** a soft closed line through points; a third value makes a corner */

const polygon = (p: Point[]) =>
    p.map((q: Point, i) => (i ? "L" : "M") + round1(q[0]) + " " + round1(q[1])).join("") + "Z";

/** value of a hand-set profile [[y, centre, half width] ...] at any height */
function widthAt(keys: Point[], y: number) {
    let i = 0;
    while (i < keys.length - 2 && y > keys[i + 1][0]) {
        i++;
    }
    const a = keys[i];
    const b = keys[i + 1];
    const k = smoothstep(clamp((y - a[0]) / (b[0] - a[0])));
    return [mix(a[1], b[1], k), mix(a[2], b[2], k)];
}

/** a trunk with uneven edges. rough: how much the bark sticks out */
function trunk(r: Random, keys: Point[], rough = 2, step = 15) {
    const L = [];
    const R = [];
    const y0 = keys[0][0];
    const y1 = keys[keys.length - 1][0];
    let a = 0;
    let b = 0;
    for (let y = y0; y <= y1; y += step * (0.6 + r() * 0.8)) {
        const [c, w] = widthAt(keys, y);
        a = a * 0.5 + (r() - 0.5) * rough * 1.6;
        b = b * 0.5 + (r() - 0.5) * rough * 1.6;
        L.push([c - w + a, y]);
        R.unshift([c + w + b, y]);
    }
    return softLine([...L, ...R], true, 0.15);
}

/** bark: long slivers that follow the trunk, closer together at its edges */
function bark(
    r: Random,
    keys: Point[],
    n: number,
    { y0, y1, v0 = -1, v1 = 1, len = 60, wide = 5, wild = 0.05 }: BarkOptions
) {
    let d = "";
    for (let i = 0; i < n; i++) {
        const v = mix(v0, v1, r());
        const y = mix(y0, y1, r());
        const l = len * (0.35 + r() * 1.1);
        const t = wide * (0.4 + r() * 0.9) * Math.sqrt(1 - v * v * 0.85);
        const a = [];
        const b = [];
        const dv = (r() - 0.5) * wild * 2;
        for (let j = 0; j <= 4; j++) {
            const u = j / 4;
            const yy = y + l * u;
            const [c, w] = widthAt(keys, yy);
            const x = c + w * Math.sin((v + dv * u) * 1.5);
            const h = t * Math.sin(u * 3.14) * (0.7 + r() * 0.5);
            a.push([x - h / 2, yy]);
            b.unshift([x + h / 2, yy]);
        }
        d += softLine([...a, ...b], true, 0.12);
    }
    return d;
}

/** a limb along points [x, y, half thickness]: roots, boughs, fingers */
function limb(p: Point[], r: Random, rough = 1, sub = 5) {
    const q: Point[] = [];
    for (let i = 0; i < p.length - 1; i++) {
        const a = p[Math.max(0, i - 1)];
        const b = p[i];
        const c = p[i + 1];
        const e = p[Math.min(p.length - 1, i + 2)];
        for (let j = 0; j < sub; j++) {
            const t = j / sub;
            const f = (k: number) =>
                0.5 *
                (2 * b[k] +
                    (c[k] - a[k]) * t +
                    (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t +
                    (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t * t * t);
            q.push([f(0), f(1), Math.max(0.3, f(2))]);
        }
    }
    q.push(p[p.length - 1]);
    const A: Point[] = [];
    const B: Point[] = [];
    q.forEach((c, i) => {
        const a = q[Math.max(0, i - 1)];
        const b = q[Math.min(q.length - 1, i + 1)];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const nx = -(b[1] - a[1]) / l;
        const ny = (b[0] - a[0]) / l;
        const h = c[2] + (r() - 0.5) * rough;
        A.push([c[0] + nx * h, c[1] + ny * h]);
        B.unshift([c[0] - nx * h, c[1] - ny * h]);
    });
    return { d: softLine([...A, ...B], true, 0.15), q, A, B: B.slice().reverse() };
}

/** the lit strip on one side of a limb: from the edge s (1 or -1) inwards */
function litEdge(L: Limb, s: number, from: number, to: number, k: number, k2 = k) {
    const n = L.q.length;
    const a = Math.round(from * (n - 1));
    const b = Math.round(to * (n - 1));
    const E = s > 0 ? L.A : L.B;
    const o = [];
    const i = [];
    for (let j = a; j <= b; j++) {
        const u = (j - a) / (b - a || 1);
        const kk = mix(k, k2, u) * Math.sin(Math.min(1, u * 5) * 1.57) * Math.sin(Math.min(1, (1 - u) * 4) * 1.57);
        o.push(E[j]);
        i.unshift([mix(E[j][0], L.q[j][0], kk), mix(E[j][1], L.q[j][1], kk)]);
    }
    return softLine([...o, ...i], true, 0.15);
}

/** one oak leaf with round lobes */
function leaf(x: number, y: number, s: number, a: number, thin = 1) {
    const c = Math.cos(a) * s;
    const n = Math.sin(a) * s;
    return polygon(
        [
            [0, 0],
            [0.1, 0.1],
            [0.22, 0.27],
            [0.33, 0.15],
            [0.47, 0.36],
            [0.58, 0.19],
            [0.72, 0.31],
            [0.8, 0.14],
            [1, 0.03],
            [0.82, -0.13],
            [0.72, -0.29],
            [0.58, -0.18],
            [0.46, -0.34],
            [0.34, -0.15],
            [0.2, -0.24],
            [0.1, -0.08]
        ].map(([u, v]) => [x + u * c - v * n * thin, y + u * n + v * c * thin])
    );
}

/** foliage: a mass whose edge is made of single leaves */
function leaves(r: Random, p: Point[], size = 15, gap = 7, out = 0.55) {
    let d = softLine(p, true, 0.2);
    const n = p.length;
    for (let i = 0; i < n; i++) {
        const a = p[i];
        const b = p[(i + 1) % n];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const g = Math.atan2(b[1] - a[1], b[0] - a[0]) - 1.57;
        for (let t = r() * gap; t < l; t += gap * (0.5 + r())) {
            const s = size * (0.6 + r() * 0.7);
            const an = g + (r() - 0.5) * 2.1;
            d += leaf(
                mix(a[0], b[0], t / l) - Math.cos(an) * s * (1 - out),
                mix(a[1], b[1], t / l) - Math.sin(an) * s * (1 - out),
                s,
                an
            );
        }
    }
    return d;
}

const blob = (r: Random, x: number, y: number, w: number, h: number, n = 9, k = 0.3) =>
    Array.from({ length: n }, (_, i) => {
        const a = (i / n) * 6.283 + r() * 0.3;
        const q = 1 - k / 2 + r() * k;
        return [x + Math.cos(a) * w * q, y + Math.sin(a) * h * q];
    });

const leafSpray = (r: Random, x: number, y: number, w: number, h: number, n: number, s: number) => {
    let d = "";
    for (let i = 0; i < n; i++) {
        const a = r() * 6.28;
        const q = Math.sqrt(r());
        d += leaf(x + Math.cos(a) * w * q, y + Math.sin(a) * h * q, s * (0.6 + r() * 0.7), r() * 6.28);
    }
    return d;
};

const tuft = (r: Random, x: number, y: number, n: number, h: number, w = 1.6) => {
    let d = "";
    for (let i = 0; i < n; i++) {
        const u = n > 1 ? i / (n - 1) - 0.5 : 0;
        const l = h * (0.5 + r() * 0.65) * (1 - Math.abs(u) * 0.5);
        const b = x + u * n * w * 0.6;
        const e = u * l * 1.2 + (r() - 0.4) * l * 0.35;
        const k = w * (0.4 + r() * 0.3);
        d += `M${round1(b - k)} ${round1(y + 0.6)}Q${round1(b - k + e * 0.15)} ${round1(y - l * 0.6)} ${round1(b + e)} ${round1(y - l)}Q${round1(b + k + e * 0.45)} ${round1(y - l * 0.45)} ${round1(b + k)} ${round1(y + 0.8)}Z`;
    }
    return d;
};

/* ---------- the trees that one knows by sight ---------- */
const OAK_SHAPE = [
    [-1500, 850, 60],
    [-420, 868, 74],
    [-300, 892, 86],
    [-190, 902, 80],
    [-90, 903, 81],
    [-30, 902, 93],
    [10, 902, 126],
    [44, 904, 186]
];

const BEECHES = [
    {
        k: [
            [-1500, 1140, 12],
            [-300, 1122, 16],
            [-60, 1116, 19],
            [0, 1115, 24],
            [22, 1115, 38]
        ],
        reach: 0.8,
        v: -0.35,
        scars: [
            [-168, 1],
            [-98, 0.8]
        ]
    },
    {
        k: [
            [-1500, 1160, 30],
            [-260, 1180, 35],
            [-60, 1191, 37],
            [2, 1194, 46],
            [30, 1194, 74]
        ],
        reach: 0.9,
        v: -0.5,
        scars: [[-122, 1.25]]
    },
    {
        k: [
            [-1500, 660, 40],
            [-200, 690, 44],
            [-20, 694, 50],
            [30, 694, 86]
        ],
        reach: 0.84,
        v: 0.7,
        scars: [[-120, 1.2]]
    },
    {
        k: [
            [-1500, 1330, 40],
            [-200, 1322, 48],
            [-20, 1318, 56],
            [30, 1316, 96]
        ],
        reach: 0.84,
        v: -0.75,
        scars: [
            [-140, 1.3],
            [-60, 0.9]
        ]
    },
    {
        k: [
            [-1500, 500, 50],
            [-200, 520, 56],
            [-10, 524, 66],
            [34, 524, 110]
        ],
        reach: 0.26,
        v: 0.85,
        scars: []
    },
    {
        k: [
            [-1500, 1530, 50],
            [-200, 1512, 58],
            [-10, 1508, 70],
            [34, 1506, 120]
        ],
        reach: 0.26,
        v: -0.85,
        scars: []
    },
    {
        k: [
            [-1500, 1760, 46],
            [-200, 1748, 52],
            [-10, 1750, 62],
            [34, 1750, 104]
        ],
        reach: 0,
        v: -0.85,
        scars: [[-150, 1.2]]
    }
];

const eyeScar = (keys: Point[], y: number, s: number) => {
    const [c, w] = widthAt(keys, y);
    const x = c - w * 0.1;
    const a = w * 0.5 * s;
    return {
        rim: softLine([
            [x - a * 1.25, y + a * 0.1, 1],
            [x - a * 0.5, y - a * 0.5],
            [x + a * 0.2, y - a * 0.58],
            [x + a * 1.2, y - a * 0.02, 1],
            [x + a * 0.4, y + a * 0.42],
            [x - a * 0.4, y + a * 0.46]
        ]),
        hole: softLine([
            [x - a * 0.8, y + a * 0.02, 1],
            [x - a * 0.2, y - a * 0.28],
            [x + a * 0.75, y - a * 0.04, 1],
            [x + a * 0.1, y + a * 0.24]
        ]),
        lid: softLine([
            [x - a * 1.5, y - a * 0.15, 1],
            [x - a * 0.4, y - a * 0.98],
            [x + a * 0.5, y - a * 0.95],
            [x + a * 1.55, y - a * 0.1, 1],
            [x + a * 0.5, y - a * 0.78],
            [x - a * 0.4, y - a * 0.8]
        ])
    };
};

function forest(r: Random, list: Point[], stub: number) {
    let d = "";
    for (const [x, w, lean] of list) {
        const b = (r() - 0.5) * w * 2;
        const keys = [
            [-205, x + lean + b, w * 0.72],
            [-165, x + lean * 0.8 + b, w * 0.76],
            [-120, x + b * 0.6, w * 0.85],
            [-14, x, w],
            [14, x, w * 1.9]
        ];
        d += trunk(r, keys, w * 0.14, 34);
        for (let i = 0; i < stub; i++) {
            const y = -90 - r() * 190;
            const s = r() < 0.5 ? -1 : 1;
            const [c, h] = widthAt(keys, y);
            const l = w * (1.6 + r() * 3.4);
            d += limb(
                [
                    [c + s * h * 0.5, y + 4, w * 0.2],
                    [c + s * (h + l * 0.4), y - l * 0.25, w * 0.13],
                    [c + s * (h + l), y - l * (0.5 + r() * 0.5), 0.5]
                ],
                r,
                0.5,
                3
            ).d;
        }
    }
    return d;
}

const row = (r: Random, from: number, to: number, gap: number, w0: number, w1: number) => {
    const l = [];
    for (let x = from; x < to; x += gap * (0.35 + r() * r() * 2.1)) {
        l.push([x, mix(w0, w1, r()), (r() - 0.5) * 46]);
    }
    return l;
};

const svgBox = (inner: string) => `<svg width="2000" height="900">${inner}</svg>`;

const layer = (cls: string, f: number, inner: string) => `<div class="layer ${cls}" data-f="${f}">${inner}</div>`;

/** the ceiling of leaves of one depth, open at the gap in the crowns */
function ceiling(r: Random, y: number, size: number, hole: Point[]) {
    const p = [
        [-300, -1600],
        [2500, -1600],
        [2500, y - 40]
    ];
    for (let x = 1980; x > 250; x -= 34 + r() * 74) {
        p.push([x, y - 22 - r() * 34 - 12 * Math.cos((x - 1000) / 90)]);
    }
    p.push([-300, y - 40]);
    let d = leaves(r, p, size, size * 0.55) + (hole ? leaves(r, hole.slice().reverse(), size, size * 0.6, 0.45) : "");
    for (let x = 280; x < 1980; x += 50 + r() * 120) {
        d +=
            leaves(r, blob(r, x, y - 34 + r() * 8, 22 + r() * 44, 14 + r() * 26, 8, 0.5), size, size * 0.6) +
            leafSpray(r, x + 20, y + 6, 26, 12, 3, size * 0.8);
    }
    return d;
}

/** the floor of one depth. Only seen when one looks up and the near ground sinks */
const groundLine = (r: Random, y: number, amp: number, bumps: Point[] = []) => {
    const p = [
        [-300, 420, 1],
        [-300, y, 1]
    ];
    for (let x = 250; x < 1960; x += 46 + r() * 50) {
        p.push([x, y + (r() - 0.5) * amp + bumps.reduce((a, [m, h, w]) => a - h * Math.exp(-(((x - m) / w) ** 2)), 0)]);
    }
    p.push([2500, y, 1], [2500, 420, 1]);
    return softLine(p, true, 0.17);
};

const HUT_SHAPE = softLine(
    [
        [-15, 2, 1],
        [-14, -11, 1],
        [-19, -10, 1],
        [-12, -19],
        [-5, -27, 1],
        [2, -26, 1],
        [2, -33, 1],
        [7, -34, 1],
        [8, -25, 1],
        [13, -17],
        [20, -9, 1],
        [15, -10, 1],
        [16, 2, 1]
    ],
    true,
    0.1
);

function back() {
    const r = seededRandom(4711);
    const hole = (dy: number, k: number) =>
        [
            [960, -352],
            [1000, -392],
            [1052, -404],
            [1098, -380],
            [1122, -338],
            [1104, -296],
            [1060, -276],
            [1012, -286],
            [972, -312]
        ].map(([x, y]) => [1045 + (x - 1045) * k, -340 + (y + 340) * k + dy]);
    const sky =
        `<rect class="ow-sky" x="0" y="-1600" width="2600" height="2600"/>` +
        path(
            softLine([
                [1044, -331],
                [1061, -329],
                [1071, -314],
                [1066, -297],
                [1050, -290],
                [1035, -297],
                [1030, -313]
            ]),
            "ow-moon"
        ) +
        path(
            softLine([
                [300, -178],
                [620, -196],
                [800, -168],
                [930, -186],
                [1060, -170],
                [1230, -190],
                [1500, -172],
                [1750, -186],
                [2500, -170, 1],
                [2500, 300, 1],
                [-300, 300, 1],
                [-300, -180, 1]
            ]),
            "ow-glow1"
        ) +
        path(
            softLine([
                [300, -96],
                [560, -104],
                [840, -86],
                [960, -112],
                [1040, -116],
                [1150, -92],
                [1400, -104],
                [1750, -90],
                [2500, -96, 1],
                [2500, 300, 1],
                [-300, 300, 1],
                [-300, -96, 1]
            ]),
            "ow-glow2"
        ) +
        path(
            softLine([
                [880, 20],
                [930, -46],
                [990, -70],
                [1050, -76],
                [1110, -50],
                [1170, 10]
            ]),
            "ow-glow3"
        );
    return (
        layer("ow-l0", 0.35, svgBox(sky)) +
        layer(
            "ow-l1",
            0.45,
            svgBox(
                path(forest(r, row(r, 300, 1960, 24, 2.6, 6), 1), "ow-t1") +
                    path(
                        groundLine(r, -6, 8, [
                            [1036, 138, 42],
                            [880, 40, 60],
                            [1240, 60, 80]
                        ]),
                        "ow-hill"
                    ) +
                    group(
                        "ow-hut",
                        path(HUT_SHAPE, "ow-hutw") +
                            path(
                                "M-7 -3 L-6.5 -10.5 L-1.5 -11 L-1.8 -3Z M4 -5 L4.3 -10 L8.3 -10.3 L8.4 -4.6Z",
                                "ow-win"
                            ),
                        `transform="translate(1030 -142)"`
                    ) +
                    path(ceiling(r, -166, 11, hole(34, 1.15)), "ow-c1")
            )
        ) +
        layer(
            "ow-l2",
            0.58,
            svgBox(
                path(
                    groundLine(r, 2, 14, [
                        [1100, 26, 70],
                        [820, 30, 60]
                    ]),
                    "ow-floor2"
                ) +
                    path(
                        forest(
                            r,
                            [
                                ...row(r, 300, 940, 62, 7, 13),
                                [992, 6, 14],
                                [1058, 7, -14],
                                [1082, 9, 12],
                                [1146, 5, -8],
                                ...row(r, 1215, 1960, 62, 7, 13)
                            ],
                            2
                        ),
                        "ow-t2"
                    ) +
                    creepingTrees(r) +
                    toadstools(
                        [
                            [1041, -6, 0.5],
                            [1030, -20, 0.42],
                            [1038, -32, 0.36],
                            [1030, -44, 0.3]
                        ],
                        5
                    ) +
                    path(ceiling(r, -166, 14, hole(0, 1)), "ow-c2")
            )
        ) +
        layer("ow-air", 0.92, `<canvas></canvas>`) +
        layer("ow-near", 0.92, svgBox(path(groundLine(r, 10, 8), "ow-g1") + behind() + nearTrees() + guests())) +
        layer("ow-light", 0.92, `<canvas></canvas>`) +
        crownArt() +
        layer("ow-beams", 0.92, svgBox(beams())) +
        roof() +
        layer("ow-ground", 1, svgBox(groundArt()))
    );
}

/* ---------- the listeners. o: what one sees of them, e: their eyes in the dark ---------- */
const listener = (no: number, x: number, y: number, s: number, art: string, eyes: Point[], col = "a") =>
    `<g transform="translate(${x} ${y}) scale(${s})">${group("ow-o", art)}<g class="ow-e ow-e${no} ow-${col}">${eyes
        .map(
            ([a, b, w, t]: Point) =>
                `<path d="${softLine([
                    [a - w, b + t * 0.3, 1],
                    [a - w * 0.2, b - w * 0.8],
                    [a + w, b - t * 0.3, 1],
                    [a + w * 0.1, b + w * 0.62]
                ])}"/>`
        )
        .join("")}</g></g>`;

const horn = (r: Random, p: Point[]) => limb(p, r, 0.3, 3).d;

function hart() {
    const r = seededRandom(9);
    const ant = [
        [
            [-3, -10, 1.8],
            [-9, -20, 1.6],
            [-18, -30, 1.5],
            [-21, -44, 1.3],
            [-15, -58, 0.4]
        ],
        [
            [-7, -17, 1.3],
            [-14, -18, 1],
            [-19, -23, 0.3]
        ],
        [
            [-18, -31, 1.3],
            [-26, -36, 1],
            [-31, -45, 0.3]
        ],
        [
            [-20, -45, 1.2],
            [-27, -52, 0.9],
            [-30, -61, 0.3]
        ],
        [
            [-19, -50, 1],
            [-20, -60, 0.8],
            [-24, -68, 0.3]
        ],
        [
            [3, -10, 1.8],
            [10, -21, 1.6],
            [18, -30, 1.5],
            [22, -43, 1.3],
            [18, -59, 0.4]
        ],
        [
            [8, -18, 1.3],
            [15, -20, 1],
            [19, -26, 0.3]
        ],
        [
            [18, -31, 1.3],
            [27, -35, 1],
            [33, -43, 0.3]
        ],
        [
            [21, -43, 1.2],
            [29, -50, 0.9],
            [33, -58, 0.3]
        ],
        [
            [20, -50, 1],
            [23, -60, 0.7],
            [27, -66, 0.3]
        ]
    ]
        .map(p => horn(r, p))
        .join("");
    return (
        path(
            softLine([
                [-5, 8],
                [-11, 24],
                [-15, 40],
                [-13, 58],
                [-8, 70],
                [-9, 98, 1],
                [-4, 98, 1],
                [-2, 74],
                [6, 72],
                [7, 99, 1],
                [12, 99, 1],
                [13, 72],
                [40, 66],
                [62, 68],
                [66, 98, 1],
                [71, 98, 1],
                [73, 64],
                [76, 46],
                [66, 36],
                [40, 36],
                [20, 34],
                [11, 22],
                [6, 8]
            ]),
            "ow-h1"
        ) +
        path(
            softLine([
                [4, 12],
                [8, 26],
                [6, 44],
                [8, 62],
                [16, 66],
                [40, 60],
                [62, 62],
                [73, 64],
                [74, 50],
                [50, 52],
                [26, 50],
                [16, 38],
                [11, 22]
            ]),
            "ow-h2"
        ) +
        path(ant, "ow-h3") +
        path(
            softLine([
                [-6, -6],
                [-14, -12],
                [-24, -11, 1],
                [-19, -4],
                [-10, 0]
            ]) +
                softLine([
                    [6, -6],
                    [14, -13],
                    [24, -13, 1],
                    [20, -5],
                    [10, 0]
                ]),
            "ow-h2"
        ) +
        path(
            softLine([
                [-7, -7],
                [-8, 1],
                [-6, 10],
                [-4, 18],
                [-3.4, 23],
                [0, 25.5],
                [3.4, 23],
                [4, 18],
                [6, 10],
                [8, 1],
                [7, -7],
                [3, -11],
                [-3, -11]
            ]),
            "ow-h1"
        ) +
        path(
            softLine([
                [2, -10],
                [3, 4],
                [2, 16],
                [3, 23],
                [4, 18],
                [6, 10],
                [8, 1],
                [7, -7]
            ]) +
                softLine([
                    [-14, -9],
                    [-21, -9.6, 1],
                    [-14, -5]
                ]),
            "ow-h2"
        ) +
        path(
            softLine([
                [-3, 21],
                [0, 20],
                [3, 21],
                [1.6, 24.4],
                [-1.6, 24.4]
            ]) +
                softLine([
                    [-7, 0, 1],
                    [-5, -2.2],
                    [-3.4, 0.6, 1],
                    [-5, 3.4]
                ]) +
                softLine([
                    [3.4, 0.6, 1],
                    [5, -2.2],
                    [7, 0, 1],
                    [5, 3.4]
                ]),
            "ow-h4"
        )
    );
}

const owl = () =>
    path(
        softLine([
            [-8, -1],
            [-11, -11],
            [-10.5, -20],
            [-12, -28],
            [-11, -33, 1],
            [-6, -31.5],
            [0, -30.6],
            [6, -31.6],
            [10.6, -33.4, 1],
            [11.6, -28],
            [10.4, -20],
            [10.8, -10],
            [7, -1],
            [3, 9, 1],
            [-2, 8.6, 1]
        ]),
        "ow-w1"
    ) +
    path(
        softLine([
            [-5, -2],
            [-7, -10],
            [-5, -17],
            [0, -18],
            [5, -17],
            [6.6, -10],
            [4, -1],
            [0, 1]
        ]),
        "ow-w2"
    ) +
    path(
        softLine([
            [-10, -24],
            [-7, -29],
            [-1, -28],
            [0, -23],
            [-2, -18.4],
            [-7, -18.4]
        ]) +
            softLine([
                [10, -24],
                [7, -29],
                [1, -28],
                [0, -23],
                [2, -18.4],
                [7, -18.4]
            ]),
        "ow-w2"
    ) +
    path(
        "M-4 -13l1.4 4.4l1.2 -4.4Z M1.6 -13.4l1.4 4.4l1.2 -4.6Z M-1.4 -8l1.4 4.2l1.4 -4.2Z M-5.6 -7l1.2 3.4l1 -3.4Z M3.6 -7l1 3.4l1 -3.6Z",
        "ow-w1"
    ) +
    path(
        softLine([
            [-1.5, -22, 1],
            [0, -23.4],
            [1.5, -22, 1],
            [0, -17.6, 1]
        ]) +
            softLine([
                [-7, -23.4],
                [-4.8, -25.6],
                [-2.8, -23.4],
                [-4.8, -21.4]
            ]) +
            softLine([
                [2.8, -23.4],
                [4.8, -25.6],
                [7, -23.4],
                [4.8, -21.4]
            ]) +
            "M-5 0h1.4v2.6h-1.4Z M3 0h1.4v2.6h-1.4Z",
        "ow-w3"
    );

const badger = () =>
    path(
        softLine([
            [-19, 15, 1],
            [-18, 3],
            [-8, -7],
            [8, -11],
            [26, -8],
            [36, 3],
            [38, 15, 1]
        ]),
        "ow-b1"
    ) +
    path(
        softLine([
            [-10, 6],
            [-8, 16, 1],
            [-2, 16, 1],
            [6, 16, 1],
            [12, 16, 1],
            [12, 8],
            [2, 12]
        ]),
        "ow-b3"
    ) +
    path(
        softLine([
            [-11, -6],
            [-12, -11],
            [-8.6, -13],
            [-4, -13.6],
            [4, -13.6],
            [8.6, -13],
            [12, -11],
            [11, -6],
            [9, 3],
            [4.4, 10],
            [0, 12],
            [-4.4, 10],
            [-9, 3]
        ]),
        "ow-b2"
    ) +
    path(
        softLine([
            [-7.6, -13, 1],
            [-3.6, -13.4, 1],
            [-3, -4],
            [-2.4, 5],
            [-3, 9],
            [-6, 4],
            [-8, -4]
        ]) +
            softLine([
                [3.6, -13.4, 1],
                [7.6, -13, 1],
                [8, -4],
                [6, 4],
                [3, 9],
                [2.4, 5],
                [3, -4]
            ]) +
            softLine([
                [-2.8, 9.6],
                [0, 8.4],
                [2.8, 9.6],
                [0, 13]
            ]),
        "ow-b3"
    );

const hare = () =>
    path(
        softLine([
            [-10, 1, 1],
            [-12, -8],
            [-9, -18],
            [-5, -24],
            [-7, -30],
            [-6, -37],
            [-3, -40],
            [-6, -52],
            [-5, -61],
            [-1.6, -57],
            [0, -41],
            [2, -41],
            [5, -56],
            [9.6, -60],
            [9, -51],
            [4.6, -39],
            [7, -34],
            [6.6, -28],
            [5, -24],
            [9, -18],
            [12, -8],
            [11, 1, 1]
        ]),
        "ow-r1"
    ) +
    path(
        softLine([
            [-4, 0, 1],
            [-5, -10],
            [-2, -20],
            [3, -20],
            [5, -10],
            [4, 0, 1]
        ]) +
            softLine([
                [-4.4, -43],
                [-4.6, -56],
                [-2.4, -52],
                [-1.6, -42]
            ]) +
            softLine([
                [3.4, -43],
                [6, -54],
                [8, -56],
                [7, -50],
                [4.4, -42]
            ]) +
            softLine([
                [-3, -29],
                [0, -31],
                [3, -29],
                [1.6, -26],
                [-1.6, -26]
            ]),
        "ow-r2"
    ) +
    path(
        softLine([
            [-5.4, -34.6],
            [-3.8, -36.4],
            [-2.2, -34.4],
            [-3.8, -33]
        ]) +
            softLine([
                [2.4, -34.4],
                [4, -36.4],
                [5.6, -34.6],
                [4, -33]
            ]) +
            softLine([
                [-1.2, -30.6],
                [0, -31],
                [1.2, -30.6],
                [0, -29]
            ]),
        "ow-b3"
    );

function behind() {
    return listener(
        3,
        1070,
        -86,
        1,
        hart(),
        [
            [-5.4, -0.2, 3.1, 0.8],
            [5.6, -0.2, 3.1, -0.8]
        ],
        "a"
    );
}

function guests() {
    const r = seededRandom(5);
    return (
        path(
            limb(
                [
                    [1108, -118, 5],
                    [1086, -128, 3.6],
                    [1062, -129, 2.6],
                    [1036, -138, 0.6]
                ],
                r,
                1,
                4
            ).d +
                limb(
                    [
                        [1070, -129, 2],
                        [1056, -121, 1.2],
                        [1048, -120, 0.4]
                    ],
                    r,
                    0.4,
                    3
                ).d,
            "ow-beech"
        ) +
        listener(
            1,
            1090,
            -131,
            0.92,
            owl(),
            [
                [-5.2, -23.4, 3.9, 0.2],
                [5.2, -23.4, 3.9, -0.2]
            ],
            "a"
        )
    );
}

const low = () =>
    listener(
        2,
        824,
        17,
        0.95,
        hare(),
        [
            [-4, -34.6, 2.5, 0.5],
            [4.2, -34.6, 2.5, -0.5]
        ],
        "c"
    ) +
    listener(
        4,
        1152,
        -5,
        1.1,
        badger(),
        [
            [-5.4, -4, 2.5, 0.7],
            [5.4, -4, 2.5, -0.7]
        ],
        "g"
    );

const beams = () =>
    [
        [1180, 60, 34, 90],
        [1096, 22, 20, 36],
        [1052, 30, 12, 60],
        [940, 16, 9, 30],
        [1330, 60, 40, 80],
        [720, 40, 26, 70]
    ]
        .map(
            ([x, w, g, l], i) =>
                `<path class="ow-beam ow-bm${i % 3}" d="M${x + 450} -900L${x + 450 + w} -900L${x - 60 + w + g} ${10 + l}L${x - 74} ${l - 6}Z"/>`
        )
        .join("");

const glowingEdge = (r: Random, keys: Point[], side: number, y0: number, y1: number, w: number) => {
    const a = [];
    const b = [];
    for (let y = y0; y <= y1; y += 13) {
        const [c, h] = widthAt(keys, y);
        const k = Math.sin(((y - y0) / (y1 - y0)) * 3.1) * (0.5 + r() * 0.8);
        a.push([c + side * (h + 0.6), y]);
        b.unshift([c + side * (h - w * k), y]);
    }
    return softLine([...a, ...b], true, 0.12);
};

/** trees that stand closer in the witching hour than they did before */
const creepingTrees = (r: Random) =>
    [
        [1066, 12, 1],
        [748, 15, -1],
        [1262, 14, 1],
        [1420, 18, -1],
        [600, 17, 1]
    ]
        .map(([x, w, s], i) => {
            const k = [
                [-205, x + s * 16, w * 0.6],
                [-150, x + s * 8, w * 0.7],
                [-60, x - s * 3, w * 0.8],
                [0, x, w],
                [16, x, w * 2.2]
            ];
            const b = (y: number, l: number, u: number) => {
                const [c] = widthAt(k, y);
                return [-1, 1]
                    .map(
                        d =>
                            limb(
                                [
                                    [c, y + 8, w * 0.4],
                                    [c + d * l * 0.4, y - 2, w * 0.26],
                                    [c + d * l * 0.7, y - u * 0.5, w * 0.2],
                                    [c + d * l * 0.8, y - u, w * 0.1],
                                    [c + d * l * 0.7, y - u * 1.3, 0.6]
                                ],
                                r,
                                0.8,
                                3
                            ).d +
                            limb(
                                [
                                    [c + d * l * 0.7, y - u * 0.5, w * 0.16],
                                    [c + d * l, y - u * 0.7, w * 0.1],
                                    [c + d * l * 1.12, y - u * 1.1, 0.5]
                                ],
                                r,
                                0.5,
                                3
                            ).d +
                            limb(
                                [
                                    [c + d * l * 0.75, y - u * 0.7, w * 0.12],
                                    [c + d * l * 1.02, y - u * 0.55, w * 0.08],
                                    [c + d * l * 1.2, y - u * 0.7, 0.5]
                                ],
                                r,
                                0.5,
                                3
                            ).d
                    )
                    .join("");
            };
            return path(trunk(r, k, 2, 20) + b(-104, 34, 34), `ow-creep ow-cr${i % 2}`);
        })
        .join("");

/** toadstools: red by day, in the witching hour they show a way */
const toadstools = (list: Point[], from: number) =>
    list
        .map(
            ([x, y, k]: Point, i) =>
                `<g class="ow-mush" style="--i:${from + i}" transform="translate(${x} ${y}) scale(${k})">` +
                path(
                    softLine([
                        [-24, 1],
                        [-10, -4],
                        [6, -3],
                        [25, 0],
                        [12, 5],
                        [-8, 5]
                    ]),
                    "ow-mglow"
                ) +
                path(
                    softLine([
                        [-2.4, -9],
                        [-3.4, 0],
                        [0, 2],
                        [3.6, 0],
                        [2.4, -9]
                    ]),
                    "ow-mstem"
                ) +
                path(
                    softLine([
                        [-10, -8, 1],
                        [-9, -14],
                        [-4, -19],
                        [1, -20.5],
                        [6, -18],
                        [10, -12],
                        [11, -7.4, 1],
                        [4, -6],
                        [-4, -6.2]
                    ]),
                    "ow-mcap"
                ) +
                path(
                    "M-5 -14l2.6 -1.6l1.4 2l-2.4 1.4Z M1.6 -17.6l2.6 .4l-.4 2l-2.4 -.4Z M4.6 -11.4l2.8 -.6l.6 1.8l-2.6 .8Z M-1.4 -10.4l2.2 -.4l.2 1.6l-2 .4Z",
                    "ow-mdot"
                ) +
                "</g>"
        )
        .join("");

/** wood anemones: they close at night and open with the sun */
const anemones = (r: Random, list: Point[]) =>
    list
        .map(([x, y, n]: Point, j) => {
            let d = "";
            let st = "";
            let pi = "";
            for (let m = 0; m < n; m++) {
                const a = (r() - 0.5) * n * 9;
                const b = (r() - 0.5) * n * 2.6;
                const k = (0.55 + (y + b) / 500) * (0.8 + r() * 0.4);
                const o = r() * 2;
                for (let i = 0; i < 6; i++) {
                    const g = o + i * 1.047 + r() * 0.3;
                    const q = (6 + r() * 1.6) * k;
                    const z = (u: number, l: number, f: number) =>
                        round1(a + Math.cos(g + u) * q * l) + " " + round1(b + Math.sin(g + u) * q * f);
                    d += `M${round1(a)} ${round1(b)}Q${z(-0.5, 0.8, 0.55)} ${z(0, 1, 0.7)}Q${z(0.5, 0.8, 0.55)} ${round1(a)} ${round1(b)}Z`;
                }
                st += tuft(r, a, b + 11 * k, 3, 9 * k, 2.4);
                pi += `M${round1(a - 1.6 * k)} ${round1(b)}l${round1(1.6 * k)} ${round1(-1.5 * k)}l${round1(1.6 * k)} ${round1(1.5 * k)}l${round1(-1.6 * k)} ${round1(1.5 * k)}Z`;
            }
            return `<g transform="translate(${x} ${y})">${path(st, "ow-g2")}<g class="ow-bloom" style="--i:${j}">${path(d, "ow-petal")}${path(pi, "ow-pistil")}</g></g>`;
        })
        .join("");

function nearTrees() {
    const r = seededRandom(77);
    let beech = "";
    let dark = "";
    let pale = "";
    let scars = "";
    for (const b of BEECHES) {
        beech += trunk(r, b.k, 1.6, 26);
        const w = b.k[2][2];
        dark += bark(r, b.k, 7, {
            y0: -420,
            y1: -10,
            v0: b.v < 0 ? 0.45 : -1,
            v1: b.v < 0 ? 1 : -0.45,
            len: 190,
            wide: w * 0.3,
            wild: 0.03
        });
        for (let i = 0; i < 9; i++) {
            const y = -20 - r() * 380;
            const [c, h] = widthAt(b.k, y);
            const v = (r() - 0.5) * 1.3;
            const x = c + h * v;
            const l = h * (0.25 + r() * 0.5);
            pale += softLine([
                [x - l, y, 1],
                [x, y + 2.2],
                [x + l * 0.8, y - 1, 1],
                [x, y + 0.5]
            ]);
        }
        b.scars.forEach(([y, s]) => {
            const q = eyeScar(b.k, y, s);
            scars += path(q.lid, "ow-bd") + path(q.rim, "ow-bl") + path(q.hole, "ow-bh");
        });
    }
    const arms = [
        [
            [905, -250, 60],
            [985, -322, 36],
            [1072, -372, 27],
            [1168, -452, 20],
            [1290, -492, 13],
            [1400, -560, 5]
        ],
        [
            [1040, -356, 18],
            [1100, -330, 13],
            [1160, -334, 9],
            [1230, -308, 4]
        ],
        [
            [850, -260, 50],
            [790, -330, 34],
            [742, -420, 26],
            [650, -468, 16],
            [560, -540, 6]
        ],
        [
            [820, -300, 20],
            [760, -290, 14],
            [690, -316, 9],
            [630, -300, 3]
        ],
        [
            [868, -400, 60],
            [890, -520, 44],
            [950, -640, 30],
            [940, -800, 16]
        ]
    ].map(p => limb(p, r, 3));
    const oak =
        path(trunk(r, OAK_SHAPE, 7, 12) + arms.map(a => a.d).join(""), "ow-oak") +
        path(
            bark(r, OAK_SHAPE, 140, { y0: -760, y1: 0, len: 74, wide: 8, wild: 0.07 }) +
                arms.map(a => litEdge(a, -1, 0.12, 0.95, 0.7, 0.6)).join(""),
            "ow-oakd"
        ) +
        path(bark(r, OAK_SHAPE, 70, { y0: -700, y1: 0, v0: -0.95, v1: 0.95, len: 52, wide: 5, wild: 0.06 }), "ow-oakl");
    const e =
        glowingEdge(r, OAK_SHAPE, 1, -250, 6, 4.4) +
        glowingEdge(r, OAK_SHAPE, -1, -210, -20, 4) +
        glowingEdge(r, OAK_SHAPE, 1, -400, -262, 5) +
        BEECHES.map(b =>
            [-1, 1]
                .map(k =>
                    glowingEdge(r, b.k, k, -190 - r() * 60, -4, b.k[2][2] * (k === (b.v < 0 ? -1 : 1) ? 0.16 : 0.09))
                )
                .join("")
        ).join("");
    return path(beech, "ow-beech") + path(dark, "ow-bd") + path(pale, "ow-bd") + scars + oak + path(e, "ow-rim");
}

/** the crown of the oak in three pieces, so that a gust can go through it */
function crownArt() {
    const r = seededRandom(303);
    const m = (x: number, y: number, w: number, h: number, s = 17) => leaves(r, blob(r, x, y, w, h), s, 8);
    const tree = (cls: string, a: string, b: string) =>
        layer(
            "ow-crown",
            0.92,
            `<div><svg class="ow-sway ow-${cls}" width="2000" height="10">${path(a, "ow-lf1") + path(b, "ow-lf2")}</svg></div>`
        );
    return (
        tree(
            "sa",
            m(1000, -560, 180, 90) +
                m(800, -560, 160, 110) +
                m(1180, -640, 240, 120) +
                m(860, -760, 420, 130) +
                m(1420, -520, 190, 160) +
                m(480, -520, 190, 180),
            leafSpray(r, 1010, -552, 150, 60, 44, 16) +
                leafSpray(r, 800, -540, 120, 70, 34, 16) +
                leafSpray(r, 1180, -640, 190, 80, 40, 16)
        ) +
        tree(
            "sb",
            m(1210, -300, 74, 34) + m(1330, -350, 110, 60) + m(1240, -470, 120, 62) + m(1150, -262, 34, 16, 14),
            leafSpray(r, 1212, -306, 62, 26, 26, 15) +
                leafSpray(r, 1240, -478, 100, 46, 34, 16) +
                leafSpray(r, 1330, -350, 90, 44, 24, 16) +
                leafSpray(r, 1150, -262, 30, 12, 8, 13)
        ) +
        tree(
            "sc",
            m(700, -300, 90, 40) + m(620, -400, 130, 84) + m(780, -262, 44, 20, 15),
            leafSpray(r, 690, -306, 76, 30, 22, 15) +
                leafSpray(r, 620, -400, 110, 60, 30, 16) +
                leafSpray(r, 780, -262, 36, 14, 10, 14)
        )
    );
}

function groundArt() {
    const r = seededRandom(91);
    const edge = [
        [-400, 2400, 1],
        [-400, 6, 1]
    ];
    for (let x = 250; x < 1960; x += 40 + r() * 60) {
        edge.push([x, 6 + (r() - 0.5) * 12]);
    }
    edge.push([2600, 6, 1], [2600, 2400, 1]);
    let g = "";
    let lit = "";
    let lit2 = "";
    for (let x = 300; x < 1940; x += 8 + r() * 26) {
        g += tuft(r, x, 10 + r() * 6, 2 + Math.floor(r() * 5), 7 + r() * 11);
    }
    for (let i = 0; i < 330; i++) {
        const y = 16 + 620 * r() ** 1.5;
        const x = 1000 + (r() - 0.5) * 1500;
        const k = 0.45 + y / 420;
        const q = leaf(x, y, 11 * k * (0.7 + r() * 0.5), r() * 6.28, 0.5);
        if (r() < 0.6) {
            lit += q;
        } else {
            lit2 += q;
        }
    }
    const sun = [
        [1064, 22, 60, 5],
        [1120, 40, 34, 4],
        [930, 26, 40, 4],
        [868, 300, 46, 9],
        [1150, 236, 40, 8],
        [1240, 60, 90, 9],
        [720, 90, 110, 11],
        [1370, 190, 120, 16],
        [600, 260, 130, 20],
        [820, 420, 70, 14],
        [1180, 440, 80, 14]
    ]
        .map(
            ([x, y, w, h]) =>
                softLine(blob(r, x, y, w, h, 13, 0.8), true, 0.2) +
                softLine(blob(r, x + w * 0.9, y + h * 0.9, w * 0.4, h * 0.4, 7, 0.8)) +
                leafSpray(r, x, y, w * 1.25, h * 1.5, 7, 5 + h * 0.4)
        )
        .join("");
    return (
        path(softLine(edge, true, 0.16) + g, "ow-g1") +
        path(sun, "ow-sun") +
        path(lit, "ow-g2") +
        path(lit2, "ow-g3") +
        low()
    );
}

/** boughs that hang close to us, on the screen and not in the world: behind the heading it stays dark at every hour */
function roof() {
    const r = seededRandom(812);
    const p = [
        [-1300, -900, 1],
        [1300, -900, 1]
    ];
    let d = "";
    let b = "";
    for (let x = 1300; x > -1300; x -= 26 + r() * 44) {
        p.push([x, -14 - r() * 16]);
    }
    d = leaves(r, p, 17, 8);
    for (let x = -1280; x < 1280; x += 60 + r() * 120) {
        const y = -12 + r() * 12;
        d +=
            leaves(r, blob(r, x, y - 18, 20 + r() * 34, 14 + r() * 12, 8, 0.5), 16, 8) +
            leafSpray(r, x + r() * 40, y + 8, 14, 7, 2, 14);
    }
    for (let x = -1290; x < 1290; x += 13) {
        if (r() < 0.8) {
            b += leaf(x, -16 - r() * r() * 120, 13 + r() * 7, r() * 6.28);
        }
    }
    return `<div class="ow-roof"><svg width="10" height="10">${path(d, "ow-ro1") + path(b, "ow-ro2")}</svg></div>`;
}

function sideArt() {
    const r = seededRandom(431);
    const p = [
        [1500, -900, 1],
        [1500, -10, 1]
    ];
    for (let x = 1440; x > 40; x -= 26 + r() * 44) {
        p.push([x, -8 - r() * 20]);
    }
    p.push([22, -22], [4, -48]);
    for (let y = -80; y > -880; y -= 26 + r() * 40) {
        p.push([-8 + r() * 26 - (y < -110 ? (y + 110) * -0.12 : 0), y]);
    }
    p.push([-20, -900, 1]);
    let b = "";
    for (let i = 0; i < 150; i++) {
        b += leaf(10 + r() * 700, -14 - r() * 300, 13 + r() * 7, r() * 6.28);
    }
    return `<div class="ow-side"><svg width="10" height="10">${path(leaves(r, p, 17, 8), "ow-ro1") + path(b, "ow-ro2")}</svg></div>`;
}

/* ---------- the floor: the two hands of the oak and the light on the ground (camp units, fire at 180, 240) ---------- */
function lightPool(r: Random, rx: number, ry: number, h: number, cx = 180, cy = 250) {
    const ph = [r() * 6, r() * 6, r() * 6];
    const at = (a: number) => {
        const k = 1 + 0.05 * Math.sin(a * 2 + ph[0]) + 0.06 * Math.sin(a * 3 + ph[1]) + 0.04 * Math.sin(a * 7 + ph[2]);
        return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
    };
    let d = "";
    for (let i = 0; i < 130; i++) {
        const a = 3.14 + (i / 130) * 6.283;
        const q = at(a);
        const up = Math.sin(a) < 0;
        d += (i ? "L" : "M") + round1(q[0]) + " " + round1(q[1]);
        if (r() < 0.5 && Math.abs(Math.cos(a)) < 0.995) {
            const n = 1 + Math.floor(r() * 4);
            const dir = up ? 1 : -1;
            for (let j = 0; j < n; j++) {
                const l = h * (0.35 + r() * 0.8);
                const e = (r() - 0.42) * l * 0.8;
                const x = q[0] + dir * j * 1.6;
                const y = q[1];
                d += `L${round1(x)} ${round1(y)}Q${round1(x + e * 0.2)} ${round1(y - l * 0.6)} ${round1(x + e)} ${round1(y - l)}Q${round1(x + e * 0.4 + dir)} ${round1(y - l * 0.5)} ${round1(x + dir * 1.4)} ${round1(y)}`;
            }
        }
    }
    return d + "Z";
}

const HANDS = [
    [
        [-70, 372, 12],
        [-30, 353, 20],
        [8, 340, 18.5],
        [34, 333, 20.5],
        [56, 341, 14.5],
        [74, 352, 15.5],
        [90, 366, 11.5],
        [98, 378, 8]
    ],
    [
        [-70, 392, 12],
        [-28, 389, 21],
        [12, 381, 19.5],
        [41, 375, 22],
        [65, 384, 15.5],
        [84, 397, 16.5],
        [100, 413, 12],
        [106, 426, 8.6]
    ],
    [
        [-70, 410, 12],
        [-28, 425, 20],
        [10, 424, 18.5],
        [35, 420, 20.5],
        [57, 431, 14.5],
        [73, 446, 15.4],
        [86, 462, 11.4],
        [90, 475, 8]
    ],
    [
        [430, 360, 12],
        [392, 342, 20],
        [352, 329, 18.5],
        [327, 323, 20.5],
        [306, 332, 14.4],
        [291, 344, 15.2],
        [280, 357, 11.4],
        [275, 368, 8]
    ],
    [
        [430, 382, 12],
        [390, 376, 21],
        [348, 370, 19.6],
        [321, 366, 21.6],
        [301, 377, 15.2],
        [290, 392, 16],
        [284, 409, 11.8],
        [283, 422, 8.4]
    ],
    [
        [430, 402, 12],
        [390, 412, 20],
        [352, 413, 18.5],
        [327, 411, 20.4],
        [308, 424, 14.4],
        [298, 440, 15],
        [292, 457, 11.2],
        [292, 470, 8]
    ]
];

const BACKS = [
    [
        [-110, 336],
        [-60, 326],
        [-14, 320],
        [22, 316],
        [38, 330],
        [46, 352],
        [50, 376],
        [45, 402],
        [38, 430],
        [10, 444],
        [-40, 452],
        [-110, 440]
    ],
    [
        [470, 330],
        [410, 318],
        [366, 308],
        [336, 306],
        [322, 320],
        [314, 344],
        [311, 368],
        [316, 394],
        [325, 422],
        [352, 434],
        [400, 444],
        [470, 430]
    ]
];

const ARMS = [
    [
        [34, 113, 1],
        [4, 117, 7],
        [-34, 126, 14],
        [-94, 160, 19],
        [-146, 230, 24],
        [-156, 306, 31],
        [-134, 366, 42],
        [-98, 392, 42],
        [-66, 392, 28],
        [-50, 390, 9]
    ],
    [
        [104, 111, 1],
        [150, 114, 6],
        [214, 116, 9],
        [286, 114, 9.5],
        [372, 134, 12],
        [458, 190, 16],
        [506, 272, 24],
        [502, 344, 36],
        [466, 380, 41],
        [430, 384, 27],
        [414, 382, 8]
    ],
    [
        [66, 111, 1],
        [40, 122, 6],
        [14, 131, 7],
        [-14, 150, 5.4],
        [-30, 178, 3],
        [-34, 196, 0.6]
    ]
];

/** lines in the wood that follow a limb */
const woodGrain = (r: Random, L: Limb, n: number, a = 0.06, b = 0.92) => {
    let d = "";
    for (let i = 0; i < n; i++) {
        const m = L.q.length - 1;
        const u = mix(a, b - 0.12, r());
        const l = Math.max(3, Math.round(m * (0.05 + r() * 0.13)));
        const v = (r() - 0.5) * 1.5;
        const k0 = Math.round(u * m);
        const o: Point[] = [];
        const e: Point[] = [];
        for (let j = 0; j <= l; j++) {
            const k = Math.min(m, k0 + j);
            const t = Math.sin((j / l) * 3.14) * 0.13 * (0.6 + r() * 0.6);
            [o, e].forEach((w, side) => {
                const z = side ? v + t : v - t;
                const q = L.q[k];
                const E = z > 0 ? L.A[k] : L.B[k];
                w.push([mix(q[0], E[0], Math.abs(z)), mix(q[1], E[1], Math.abs(z))]);
            });
        }
        d += softLine([...o, ...e.reverse()], true, 0.12);
    }
    return d;
};

function floor() {
    const r = seededRandom(58);
    const part = (p: Point[], i: number, arm = false) => {
        if (!arm) {
            const [a, b] = p.slice(-2);
            const k = 5 / Math.hypot(b[0] - a[0], b[1] - a[1]);
            const dx = (b[0] - a[0]) * k;
            const dy = (b[1] - a[1]) * k;
            p = [...p, [b[0] + dx * 0.8, b[1] + dy * 0.8, 6.4], [b[0] + dx * 1.5, b[1] + dy * 1.5, 3]];
        } // a round finger tip
        const L = limb(p, r, arm ? 3 : 1.4, 6);
        const s = (arm ? i !== 1 : i < 3) ? -1 : 1;
        const joints = arm
            ? ""
            : [3, 5]
                  .map(k => {
                      const [x, y, w] = p[k];
                      const o = k === 3 ? 0 : 3;
                      return [-0.42, 0, 0.4]
                          .map(g =>
                              softLine([
                                  [x + g * w - s * w * 0.16, y - w * 0.62 + o + Math.abs(g) * 5, 1],
                                  [x + g * w, y - w * 0.1 + o],
                                  [x + g * w - w * 0.1, y + w * 0.3 + o, 1],
                                  [x + g * w + w * 0.16, y - w * 0.06 + o]
                              ])
                          )
                          .join("");
                  })
                  .join("");
        return (
            path(
                limb(
                    (arm && i < 2 ? [...p.slice(0, -3), [...p[p.length - 3].slice(0, 2), 30]] : p).map(
                        ([x, y, w]: Point) => [x + 2, y + (arm ? w * 0.5 + 3 : w * 0.28 + 1), w * 1.02]
                    ),
                    r,
                    1,
                    5
                ).d,
                "ow-dark"
            ) +
            path(L.d, "ow-root") +
            path(
                litEdge(L, -s, arm ? 0.02 : 0.34, arm && i < 2 ? 0.74 : 0.92, 0.7, 0.5) +
                    woodGrain(r, L, arm ? 26 : 4, arm ? 0.06 : 0.4),
                "ow-rootd"
            ) +
            path(litEdge(L, s, arm ? 0.06 : 0.2, 0.97, arm ? 1.15 : 0.95, 0.8), "ow-r3") +
            path(litEdge(L, s, arm ? 0.12 : 0.3, 0.93, arm ? 0.5 : 0.3, 0.26), arm ? "ow-r4" : "ow-r5") +
            path(arm ? woodGrain(r, L, 16) : joints, "ow-rootd")
        );
    };
    const hand = (a: number, b: number, side: string) =>
        group(
            "ow-hand ow-" + side,
            path(softLine(BACKS[a ? 1 : 0].map(([x, y]) => [x + 3, y + 12])), "ow-dark") +
                path(softLine(BACKS[a ? 1 : 0]), "ow-root") +
                path(
                    [0, 1, 2, 3, 4]
                        .map(i => {
                            const q = a ? 1 : 0;
                            const y0 = 352 + i * 17;
                            const x = q ? 440 - r() * 14 : -80 + r() * 14;
                            const e = q ? 338 : 24;
                            return limb(
                                [
                                    [x, 376 + i * 7, 1],
                                    [(x + e) / 2, y0 + 6, 2.6 + r() * 2],
                                    [e, y0 - 8 + i * 6, 0.6]
                                ],
                                r,
                                0.6,
                                4
                            ).d;
                        })
                        .join(""),
                    "ow-rootd"
                ) +
                HANDS.slice(a, b)
                    .map((p, i) =>
                        group(`ow-fg ow-fg${i}`, part(p, a + i), `style="transform-origin:${p[1][0]}px ${p[1][1]}px"`)
                    )
                    .join("")
        );
    const warm = (n: number, rx: number, ry: number, s: number) => {
        let d = "";
        for (let i = 0; i < n; i++) {
            const a = r() * 6.28;
            const q = 0.42 + 0.58 * Math.sqrt(r());
            d += leaf(
                180 + Math.cos(a) * rx * q,
                250 + Math.sin(a) * ry * q,
                s * (0.6 + r() * 0.7) * (0.8 + Math.sin(a) * 0.3),
                r() * 6.28,
                0.5
            );
        }
        return d;
    };
    return (
        `<svg width="360" height="400">` +
        group(
            "ow-pools",
            path(lightPool(r, 206, 116, 15), "ow-p1") +
                path(lightPool(r, 168, 90, 13), "ow-p2") +
                path(lightPool(r, 178, 97, 13), "ow-p2 ow-f1") +
                path(warm(60, 180, 100, 11), "ow-pl1") +
                path(lightPool(r, 112, 56, 11), "ow-p3") +
                path(lightPool(r, 124, 63, 11), "ow-p3 ow-f2") +
                path(warm(34, 118, 60, 10), "ow-pl2") +
                path(lightPool(r, 62, 27, 7, 180, 252), "ow-p4")
        ) +
        group(
            "ow-herbs",
            toadstools(
                [
                    [1166, 64, 1],
                    [1138, 50, 0.84],
                    [1118, 52, 0.7],
                    [1098, 40, 0.6],
                    [1082, 36, 0.5]
                ],
                0
            ) +
                toadstools(
                    [
                        [846, 70, 1],
                        [864, 58, 0.7],
                        [712, 192, 1.7],
                        [738, 209, 1.2],
                        [1262, 150, 1.5],
                        [1288, 166, 1.1]
                    ],
                    2
                ) +
                anemones(r, [
                    [1192, 78, 3],
                    [884, 44, 4],
                    [830, 96, 2],
                    [818, 330, 4],
                    [1176, 330, 3],
                    [1330, 90, 6],
                    [660, 120, 6],
                    [1420, 330, 8],
                    [560, 340, 8],
                    [760, 500, 6],
                    [1290, 540, 6]
                ]),
            `transform="translate(180 104) scale(.93) translate(-1000 0)"`
        ) +
        hand(0, 3, "lh") +
        hand(3, 6, "rh") +
        ARMS.map((p, i) => part(p, i, true)).join("") +
        `</svg>`
    );
}

/* ---------- canvas: light, face and shadows on the trunks; mist between the trees. Drawn like the fire ---------- */
const channels = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

const rgb = (c: Point) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;

/** lit: three tones of firelight on bark, hi: the edge, ink: hollows, reach: how far the light goes, turn/open/smile: the face, mist: two tones */
const HOURS = [
    {
        lit: ["#333b2d", "#434732", "#575438"],
        hi: "#7a6c44",
        ink: "#1a241d",
        sh: "#2b3429",
        bl: ["#4d5941", "#566047", "#6b6a49"],
        reach: 0.6,
        turn: -62,
        open: 0,
        smile: 0.1,
        face: 0.7,
        mist: ["#c9b768", "#8f9355"],
        fog: 0.35,
        own: 0
    },
    {
        lit: ["#33303c", "#553c3f", "#8a5440"],
        hi: "#c77f4e",
        ink: "#0f141d",
        sh: "#1f2734",
        bl: ["#46404e", "#6b4a4a", "#9a5f48"],
        reach: 0.82,
        turn: -40,
        open: 0,
        smile: 0.15,
        face: 0.9,
        mist: ["#b9665a", "#74465a"],
        fog: 0.7,
        own: 0
    },
    {
        lit: ["#33292a", "#6b4029", "#a85f2f"],
        hi: "#eda04c",
        ink: "#070f14",
        sh: "#0c222b",
        bl: ["#2c3335", "#6f452f", "#b56a37"],
        reach: 1,
        turn: -18,
        open: 0.6,
        smile: 0.75,
        face: 1,
        mist: ["#28626a", "#1a4650"],
        fog: 0.85,
        own: 0
    },
    {
        lit: ["#33202a", "#74332a", "#b4502c"],
        hi: "#f08a3e",
        ink: "#06060c",
        sh: "#11121f",
        bl: ["#2c2233", "#76372f", "#bb5630"],
        reach: 1.06,
        turn: 6,
        open: 1,
        smile: 0.45,
        face: 1,
        mist: ["#3d3560", "#252142"],
        fog: 1.15,
        own: 1
    },
    {
        lit: ["#46493f", "#6a5a45", "#94704c"],
        hi: "#d0a068",
        ink: "#16252a",
        sh: "#2c3f42",
        bl: ["#6a6b68", "#7d7065", "#a07e60"],
        reach: 0.72,
        turn: -8,
        open: 0,
        smile: 1,
        face: 0.95,
        mist: ["#f3c9a0", "#c79a8c"],
        fog: 0.9,
        own: 0
    }
];

const NUMBERS = ["reach", "turn", "open", "smile", "face", "fog", "own"] as const;

const parse = (h: (typeof HOURS)[number]) => ({
    ...h,
    lit: h.lit.map(channels),
    bl: h.bl.map(channels),
    mist: h.mist.map(channels),
    hi: channels(h.hi),
    ink: channels(h.ink),
    sh: channels(h.sh)
});

const HOUR_VALUES = HOURS.map(parse);

const blend = (a: Point, b: Point, k: number) => a.map((v, i) => mix(v, b[i], k));

const CANVAS_TOP = 250;

/** a closed soft line through points on a canvas */
function addSoft(c: CanvasRenderingContext2D, p: Point[]) {
    const n = p.length;
    let a = p[n - 1];
    let b = p[0];
    c.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    for (let i = 0; i < n; i++) {
        a = p[i];
        b = p[(i + 1) % n];
        if (a[2] === 1) {
            c.lineTo(a[0], a[1]);
            c.lineTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        } else {
            c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        }
    }
    c.closePath();
}

const fillSoft = (c: CanvasRenderingContext2D, color: Point, ...ps: Point[][]) => {
    c.fillStyle = rgb(color);
    c.beginPath();
    ps.forEach(p => addSoft(c, p));
    c.fill();
};

const barkColumns = (r: Random, keys: Point[], n: number, v: number, spread: number, rag: number, H: number) => ({
    keys,
    v,
    spread,
    H,
    cols: Array.from({ length: n }, (_, i) => ({
        v: -0.98 + (1.96 * (i + 0.5)) / n,
        h: r(),
        p: r() * 6,
        s: 0.7 + r() * 0.7
    })),
    rag,
    dv: 1.96 / n
});

const placed = (p: Point[], x: number, y: number, s: number, f = 1, turn = 0) => {
    const c = Math.cos(turn);
    const n = Math.sin(turn);
    return p.map(([a, b, k]: Point) => [x + (a * c - b * n) * s * f, y + (a * n + b * c) * s, k]);
};

/** the shadow of somebody who sits at the fire. own: it has thoughts of its own and grows ears */
function addSitter(c: CanvasRenderingContext2D, x: number, y: number, s: number, lean: number, own: number) {
    addSoft(
        c,
        [
            [-50, 6],
            [-52, -22],
            [-42, -48],
            [-22, -62],
            [-9, -68],
            [-12, -80],
            [-16, -92],
            [-13, -104],
            [-11 - own * 8, -109 - own * 24, own > 0.3 ? 1 : 0],
            [-2, -113],
            [3, -113],
            [11 + own * 10, -109 - own * 27, own > 0.3 ? 1 : 0],
            [14, -102],
            [16, -90],
            [12, -78],
            [9, -68],
            [24, -61],
            [43, -46],
            [51, -20],
            [49, 6]
        ].map(([a, b, k]) => [x + (a * 0.8 + lean * (b / -100) * 26) * s, y + b * s, k])
    );
}

/* ---------- the shadow theatre: a girl with a hood, and a wolf ---------- */
const GIRL = [
    [-23, -13, 1],
    [-22, -34],
    [-15, -58],
    [-12, -72],
    [-25, -93, 1],
    [-8, -104],
    [5, -106],
    [13, -98],
    [15, -90],
    [20, -85, 1],
    [15, -80],
    [13, -74],
    [15, -62],
    [20, -40],
    [24, -13, 1],
    [10, -10],
    [-8, -10]
];

const WOLF = [
    [-92, 130, 1],
    [-84, 60],
    [-74, 12],
    [-54, -24],
    [-40, -44],
    [-38, -86, 1],
    [-22, -56],
    [-12, -58],
    [-6, -88, 1],
    [4, -54],
    [18, -44],
    [36, -36],
    [60, -32],
    [74, -28],
    [77, -20],
    [70, -14, 1],
    [64, -14],
    [60, -3, 1],
    [55, -14],
    [44, -12],
    [41, -5, 1],
    [37, -12],
    [14, -6],
    [8, 16],
    [14, 44],
    [30, 130, 1]
];

const JAW = [
    [-2, -10],
    [22, -2],
    [44, -3],
    [47, -13, 1],
    [51, -4],
    [58, -2],
    [60, 4],
    [48, 10],
    [24, 12],
    [0, 14]
];

const PUP = [
    [-22, -15],
    [-18, -26],
    [-2, -27],
    [7, -32],
    [6, -40],
    [3, -44],
    [0, -36, 1],
    [-2, -44],
    [4, -51],
    [14, -51],
    [20, -46],
    [29, -42],
    [30, -37],
    [22, -34],
    [17, -30],
    [16, -18],
    [10, -12],
    [-14, -12]
];

const addLegs = (c: CanvasRenderingContext2D, x: number, y: number, s: number, f: number, ph: number, w = 3) =>
    [-1, 1].forEach(k => {
        const a = Math.sin(ph + (k > 0 ? 3.14 : 0)) * 9;
        addSoft(
            c,
            placed(
                [
                    [-w, -16],
                    [w, -16],
                    [w * 0.8 + a, -2],
                    [w + 4 + a, 1, 1],
                    [-w * 0.8 + a, 1, 1]
                ],
                x + k * 4 * s * f,
                y,
                s,
                f
            )
        );
    });

function addTheatre(c: CanvasRenderingContext2D, t: number) {
    const at = (a: number, b: number) => smoothstep(clamp((t - a) / (b - a)));
    const gx = mix(790, 1088, clamp(t / 4.6)) + clamp((t - 9.2) / 3.4) * 190;
    const still = t > 4.6 && t < 9.2;
    const turn = 1 - 2 * at(5.4, 5.9) + 2 * at(8.7, 9.2);
    const hop = still ? 0 : Math.abs(Math.sin(t * 6)) * 3;
    const s = 0.78;
    const y = 4;
    const up = at(2.4, 5) * (1 - at(6.9, 7.8));
    const sad = at(6.1, 7);
    const f = Math.abs(turn) < 0.12 ? 0.12 : turn;
    addSoft(c, placed(GIRL, gx, y - hop, s, f));
    addLegs(c, gx, y, s, f, still ? 1.57 : t * 6);
    const raise = at(5.8, 6.3) * (1 - at(8.3, 8.8));
    const hx = 30 + raise * 4;
    const hy = mix(-44, -92, raise);
    addSoft(
        c,
        placed(
            [
                [6, -62],
                [14, -66],
                [hx, hy - 3],
                [hx + 4 + raise * 2, hy - 9 * raise - 1],
                [hx + 4, hy + 3],
                [12, -52]
            ],
            gx,
            y - hop,
            s,
            f
        )
    );
    if (raise < 0.5) {
        addSoft(
            c,
            placed(
                [
                    [hx - 8, hy + 6, 1],
                    [hx + 12, hy + 6, 1],
                    [hx + 9, hy + 20],
                    [hx - 5, hy + 20]
                ],
                gx,
                y - hop,
                s,
                f
            )
        );
    } else {
        addSoft(
            c,
            placed(
                [
                    [-22, -40, 1],
                    [-4, -40, 1],
                    [-7, -26],
                    [-19, -26]
                ],
                gx,
                y,
                s,
                f
            )
        );
    }
    if (up > 0.01) {
        const k = mix(0.55, 0.94, up) + Math.sin(t * 5) * 0.015;
        const wx = mix(836, 872, up) - sad * 12;
        const wy = mix(110, -58, up) + sad * 26;
        const open = 0.06 + 0.5 * at(3.6, 5) * (1 - sad) + Math.sin(t * 7) * 0.02 * (1 - sad);
        const tilt = -0.1 + 0.16 * at(3, 5) + sad * 0.3;
        const W = WOLF.map((q, i) =>
            i === 5 ? [q[0] - 14 * sad, q[1] + 36 * sad, 1] : i === 8 ? [q[0] - 22 * sad, q[1] + 30 * sad, 1] : q
        );
        addSoft(c, placed(W, wx, wy, k, 1, tilt));
        addSoft(
            c,
            placed(
                [
                    [8, -37 + sad * 2, 1],
                    [16, -34],
                    [24, -36 + sad * 3, 1],
                    [15, -43 + sad * 5]
                ],
                wx,
                wy,
                k,
                1,
                tilt
            )
        );
        const px = wx + (4 * Math.cos(tilt) + 6 * Math.sin(tilt)) * k;
        const py = wy + (4 * Math.sin(tilt) - 6 * Math.cos(tilt)) * k;
        addSoft(c, placed(JAW, px, py, k, 1, tilt + open));
        [0, 1, 2].forEach(i => {
            const e = up * (1 - sad);
            const hx2 = wx + 66 * k;
            const hy2 = wy + (74 - 30 * e) * k;
            addSoft(c, [
                [wx, wy + 70 * k],
                [hx2 - 10, hy2 + 4],
                [hx2 + 14 + i * 4, hy2 - 8 + i * 11],
                [hx2 + 34 + i * 2, hy2 + 4 + i * 12, 1],
                [hx2 + 10, hy2 + 6 + i * 10],
                [wx + 8, wy + 96 * k]
            ]);
        });
    }
    if (t > 7.5) {
        const dx = mix(1036, 1046, at(7.5, 8.2)) + clamp((t - 9.6) / 3) * 176;
        const j = Math.sin(clamp((t - 7.5) / 0.8) * 3.14) * 18;
        const run = t > 9.6;
        const wag = Math.sin(t * 19) * 7;
        const yy = y - j - (run ? Math.abs(Math.sin(t * 9)) * 4 : 0);
        const in_ = at(7.5, 7.8);
        addSoft(c, placed(PUP, dx, yy + (1 - in_) * 50, 0.9));
        addSoft(
            c,
            placed(
                [
                    [-20, -24],
                    [-26 + wag * 0.3, -36],
                    [-30 + wag, -46, 1],
                    [-24 + wag * 0.4, -34],
                    [-16, -18]
                ],
                dx,
                yy + (1 - in_) * 50,
                0.9
            )
        );
        [-14, 9].forEach((lx, i) =>
            addLegs(c, dx + lx, yy + (1 - in_) * 50, 0.9, 1, run ? t * 11 + i * 1.5 : 1.57 + i, 2.4)
        );
    }
}

/** leaves that come down all the time, each with its own way of falling */
const FALLING_LEAF = [
    [-3, 0.4, 1],
    [1, 0.6],
    [4, 5],
    [10, 5.4],
    [18, 0, 1],
    [10, -5.4],
    [4, -5],
    [1, -0.6]
];

const LEAF_COLOURS = ["#b79443", "#b9694a", "#4d7f7a", "#574b80", "#eab070"].map(channels);

/* ---------- between the trees: mist, bats, birds, and somebody very large ---------- */
const addWings = (c: CanvasRenderingContext2D, x: number, y: number, s: number, k: number, bat = false) => {
    const u = k * 9;
    addSoft(
        c,
        bat
            ? [
                  [0, -3],
                  [3, -5, 1],
                  [4, -1],
                  [12, -4 - u],
                  [24, -1 - u * 0.6, 1],
                  [17, 3 - u * 0.4],
                  [11, 3],
                  [5, 3],
                  [0, 6],
                  [-5, 3],
                  [-11, 3],
                  [-17, 3 - u * 0.4],
                  [-24, -1 - u * 0.6, 1],
                  [-12, -4 - u],
                  [-4, -1],
                  [-3, -5, 1]
              ].map(([a, b, e]) => [x + a * s, y + b * s, e])
            : [
                  [0, -2],
                  [4, -2],
                  [11, -5 - u],
                  [19, -3 - u * 1.3, 1],
                  [12, 1 - u * 0.4],
                  [4, 4],
                  [3, 9, 1],
                  [-3, 9, 1],
                  [-4, 4],
                  [-12, 1 - u * 0.4],
                  [-19, -3 - u * 1.3, 1],
                  [-11, -5 - u],
                  [-4, -2]
              ].map(([a, b, e]) => [x + a * s, y + b * s, e])
    );
};

const findAll = (w: HTMLElement, q: string) => Array.from(w.querySelectorAll<HTMLElement>(q));

export const createForest: CreateForest = kit => {
    const { world, fire } = kit;
    const still = () => kit.still();
    const running = createRunning();

    let now!: Hour;

    let changingFrom: Hour | null = null;

    let timeGoal = 0;

    let timeBefore = 0;

    let progress = 1;

    const changeSeconds = 6;

    function tween(dt: number) {
        if (progress >= 1) {
            now = { ...HOUR_VALUES[timeGoal] };
            return;
        }
        progress = Math.min(1, progress + dt / changeSeconds);
        const a = changingFrom ?? HOUR_VALUES[timeBefore];
        const b = HOUR_VALUES[timeGoal];
        const k = smoothstep(progress);
        now = {
            ...b,
            lit: a.lit.map((c, i) => blend(c, b.lit[i], k)),
            bl: a.bl.map((c, i) => blend(c, b.bl[i], k)),
            mist: a.mist.map((c, i) => blend(c, b.mist[i], k)),
            hi: blend(a.hi, b.hi, k),
            ink: blend(a.ink, b.ink, k),
            sh: blend(a.sh, b.sh, k)
        };
        NUMBERS.forEach(n => (now[n] = mix(a[n], b[n], k)));
    }

    let lightCanvas!: HTMLCanvasElement;

    let airCanvas!: HTMLCanvasElement;

    let lightPen!: CanvasRenderingContext2D;

    let airPen!: CanvasRenderingContext2D;

    let sizes = { key: "", W: 0, D: 1, w: 0, d: 1, cut: false }; // light canvas, air canvas and their contexts
    let zoom = 1;

    function fitCanvases() {
        zoom = parseFloat(getComputedStyle(lightCanvas).scale) || 1;
        const q = (lightCanvas.parentElement ?? lightCanvas).getBoundingClientRect();
        const mid = q.left + 1000;
        const full = (Math.max(mid, innerWidth - mid) * 2 + 8) / zoom;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const key = full + "/" + dpr;
        if (sizes.key === key) return;
        sizes = {
            key,
            W: Math.min(full, 1000),
            D: dpr * (full > 1000 ? 0.75 : 1) * zoom,
            w: Math.min(full, 2000),
            d: Math.min(1.5, dpr) * (full > 1000 ? 0.66 : 1) * zoom,
            cut: full > 1000
        };
        const fit = (c: HTMLCanvasElement, w: number, d: number) => {
            c.width = Math.round(w * d);
            c.height = Math.round(310 * d);
            c.style.cssText = `left:${1000 - w / 2}px;top:${-CANVAS_TOP}px;width:${w}px;height:310px;transform-origin:50% ${CANVAS_TOP}px`;
        };
        fit(lightCanvas, sizes.W, sizes.D);
        fit(airCanvas, sizes.w, sizes.d);
    }

    let litTrunks: Wall[] = [];

    let furrow!: Path2D;

    let holes!: Path2D;

    function prepareTrunks() {
        const r = seededRandom(21);
        litTrunks = [
            barkColumns(r, OAK_SHAPE, 22, 0.3, 1, 46, 176),
            ...BEECHES.map(b => ({ ...barkColumns(r, b.k, 7, b.v, 0.8, 16, 190 * b.reach), beech: true }))
        ];
        furrow = new Path2D(bark(r, OAK_SHAPE, 54, { y0: -230, y1: -10, len: 50, wide: 6, wild: 0.06 }));
        holes = new Path2D(
            BEECHES.map(b =>
                b.scars.map(([y, s]) => eyeScar(b.k, y, s).hole + bark(r, b.k, 0, { y0: 0, y1: 1 })).join("")
            ).join("")
        );
    }

    function drawLitBark(w: Wall, k: number, col: Point, heat: number, t: number) {
        const H = w.H * [1, 0.72, 0.4][k] * now.reach * (0.86 + 0.2 * heat);
        lightPen.fillStyle = rgb(col);
        lightPen.beginPath();
        let open = false;
        let last = 0;
        const X = (v: number, y: number) => {
            const q = widthAt(w.keys, y);
            return q[0] + q[1] * Math.sin(v * 1.5) * 1.0;
        };
        if (w.beech) {
            const s = w.v < 0 ? -1 : 1;
            const e = [1.98, 1.5, 0.62][k];
            const top = 14 - H * [1, 0.98, 1.1][k];
            const a = [];
            const b = [];
            for (let j = 0; j <= 7; j++) {
                const u = j / 7;
                const y = mix(top, 24, u);
                const c = w.cols[j % 7];
                const g =
                    Math.min(1, Math.pow(u * 1.5, 0.6)) * e +
                    (Math.sin(t * 2.4 * c.s + c.p) * 0.05 + (c.h - 0.5) * 0.16) * (u > 0.1 ? 1 : 0);
                a.push([X(s * 1.04, y), y, j ? 0 : 1]);
                b.unshift([X(s * (1.04 - g), y), y]);
            }
            addSoft(lightPen, [...a, [X(s * (1.04 - e), 40), 40, 1], ...b]);
            lightPen.fill();
            return;
        }
        for (const c of w.cols) {
            const u = (c.v - w.v) / (w.spread * [1.25, 0.95, 0.62][k]);
            const bell = Math.exp(-u * u) - 0.16;
            if (bell <= 0.02) {
                if (open) {
                    lightPen.lineTo(X(last, 20), 24);
                    open = false;
                }
                continue;
            }
            const flick = Math.sin(t * 2.6 * c.s + c.p) * 5 + Math.sin(t * 7.1 * c.s + c.p * 2) * 3;
            const top = 14 - H * bell - (c.h * w.rag + flick) * (0.4 + bell * 0.7);
            const low = 14 - H * bell + w.rag * 0.35;
            const a = c.v - w.dv / 2;
            const b = c.v + w.dv / 2;
            if (!open) {
                lightPen.moveTo(X(a, 20), 24);
                lightPen.lineTo(X(a, low), low);
                open = true;
            }
            lightPen.quadraticCurveTo(X(a + w.dv * 0.12, (top + low) / 2), (top + low) / 2, X(c.v, top), top);
            lightPen.quadraticCurveTo(X(b - w.dv * 0.1, (top + low) / 2), (top + low) / 2, X(b, low), low);
            last = b;
        }
        if (open) {
            lightPen.lineTo(X(last, 20), 24);
        }
        lightPen.fill();
    }

    /* ---------- the face. Every point is [along the bark, down, out], so it can turn around the trunk ---------- */
    const faceNow = { y: -106, s: 1.1, blink: 0, look: [0.5, 0.5], calm: 1, gape: 0 };

    function drawFace(t: number, heat: number) {
        const n = now;
        const T = n.turn;
        const at = (p: Point[]) =>
            p.map(([a, y, d = 0, c]: Point) => {
                const yy = faceNow.y + y * faceNow.s;
                const [cx, w] = widthAt(OAK_SHAPE, yy);
                const g = clamp(((a + T) * faceNow.s) / 80, -1.57, 1.57);
                return [cx + (w + d) * Math.sin(g), yy, c];
            });
        const put = (c: Point, ...ps: Point[][]) => fillSoft(lightPen, c, ...ps.map(at));
        const line = (c: Point, w: number, ...ps: Point[][]) => {
            lightPen.strokeStyle = rgb(c);
            lightPen.lineWidth = w;
            lightPen.lineCap = "round";
            lightPen.beginPath();
            ps.forEach(p => {
                const q = at(p);
                lightPen.moveTo(q[0][0], q[0][1]);
                for (let i = 1; i < q.length - 1; i++) {
                    lightPen.quadraticCurveTo(
                        q[i][0],
                        q[i][1],
                        (q[i][0] + q[i + 1][0]) / 2,
                        (q[i][1] + q[i + 1][1]) / 2
                    );
                }
                lightPen.lineTo(q[q.length - 1][0], q[q.length - 1][1]);
            });
            lightPen.stroke();
        };
        const [l1, l2, l3] = n.lit;
        const { hi, ink, sh } = n;
        const sm = n.smile;
        const h = (heat - 1) * 6;
        const breath = Math.sin(t * 0.7) * 0.8;
        lightPen.globalAlpha = n.face * faceNow.calm;
        // the bark opens like a curtain round the face
        put(l1, [
            [-72, 8, 0, 1],
            [-66, -22],
            [-63, -52, 0, 1],
            [-55, -34],
            [-47, -68, 0, 1],
            [-38, -40],
            [-27, -58, 0, 1],
            [-18, -34],
            [-6, -74, 0, 1],
            [3, -36],
            [15, -60, 0, 1],
            [23, -38],
            [36, -72, 0, 1],
            [44, -40],
            [57, -56, 0, 1],
            [63, -24],
            [74, -6, 0, 1],
            [66, 30],
            [71, 66, 0, 1],
            [58, 72],
            [54, 108, 0, 1],
            [38, 98],
            [28, 122, 0, 1],
            [8, 106],
            [-6, 124, 0, 1],
            [-22, 104],
            [-38, 118, 0, 1],
            [-46, 88],
            [-62, 98, 0, 1],
            [-62, 52]
        ]);
        // cheeks: burls, the wood runs round them
        put(
            l2,
            [
                [-64, 30],
                [-54, 20 - sm * 4],
                [-38, 19 - sm * 4],
                [-26, 28],
                [-20, 46],
                [-28, 62],
                [-44, 68],
                [-58, 57]
            ],
            [
                [26, 30],
                [38, 19 - sm * 4],
                [54, 18 - sm * 4],
                [65, 30],
                [64, 48],
                [54, 62],
                [38, 66],
                [25, 50]
            ],
            [
                [-40, 98, 0, 1],
                [-22, 92],
                [0, 95],
                [22, 92],
                [42, 96, 0, 1],
                [30, 106],
                [12, 104],
                [4, 114, 0, 1],
                [-6, 105],
                [-26, 108]
            ]
        );
        put(
            l3,
            [
                [-60, 44, 0, 1],
                [-46, 53],
                [-30, 50],
                [-23, 42, 0, 1],
                [-27, 59],
                [-43, 65 + h * 0.4],
                [-56, 56]
            ],
            [
                [27, 43, 0, 1],
                [40, 52],
                [54, 48],
                [64, 38, 0, 1],
                [61, 52],
                [49, 62 + h * 0.4],
                [35, 60]
            ]
        );
        line(
            sh,
            1.7,
            [
                [-58, 32],
                [-47, 27],
                [-34, 32],
                [-30, 43],
                [-38, 50]
            ],
            [
                [-53, 40],
                [-45, 35],
                [-38, 40]
            ],
            [
                [34, 34],
                [45, 27],
                [57, 32],
                [59, 43],
                [51, 50]
            ],
            [
                [41, 41],
                [48, 35],
                [54, 41]
            ]
        );
        // hollows, and what looks out of them
        const eye = (m: number, s: number) => {
            const X = (a: number) => m + a * s;
            const lid = clamp(1 - n.open * (1 - faceNow.blink));
            const up = -12 + lid * 20;
            put(ink, [
                [X(-29), 5, 0, 1],
                [X(-19), -13],
                [X(-6), -20],
                [X(12), -16],
                [X(27), -3, 0, 1],
                [X(21), 11],
                [X(5), 18],
                [X(-14), 15]
            ]);
            if (lid < 0.94) {
                const ex = m + faceNow.look[0] * 5;
                const ey = -1 + faceNow.look[1] * 5;
                put(hi, [
                    [X(-15), 1],
                    [X(-9), -10],
                    [X(3), -13],
                    [X(14), -6],
                    [X(15), 5],
                    [X(5), 12],
                    [X(-8), 11]
                ]);
                put(l3, [
                    [X(-15), 1],
                    [X(-9), -10],
                    [X(3), -13],
                    [X(14), -6],
                    [X(15), 0],
                    [X(8), -6],
                    [X(-2), -8],
                    [X(-10), -4]
                ]);
                put(ink, [
                    [ex - 4.4, ey],
                    [ex - 1.6, ey - 7.4],
                    [ex + 1.6, ey - 7.6],
                    [ex + 4.4, ey],
                    [ex + 1.4, ey + 7],
                    [ex - 1.6, ey + 7]
                ]);
                put(
                    [255, 236, 190],
                    [
                        [ex + 1.4, ey - 1],
                        [ex + 3.4, ey - 3.4],
                        [ex + 5.4, ey - 1],
                        [ex + 3.4, ey + 1.6]
                    ]
                );
            }
            put(l2, [
                [X(-27), 4, 0, 1],
                [X(-18), -12],
                [X(-5), -17],
                [X(11), -14],
                [X(25), -3, 0, 1],
                [X(13), up - 1],
                [X(-1), up + 2 + lid * 2],
                [X(-15), up]
            ]);
            if (lid > 0.3) {
                line(
                    sh,
                    1.4,
                    [
                        [X(-18), -5 + lid * 2],
                        [X(-4), -9 + lid * 3],
                        [X(14), -5 + lid * 2]
                    ],
                    [
                        [X(-17), -1 + lid * 3],
                        [X(-3), -4 + lid * 4],
                        [X(15), -1 + lid * 2]
                    ]
                );
            }
            put(l3, [
                [X(-24), 8, 0, 1],
                [X(-10), 13 - sm * 2 * lid],
                [X(6), 14 - sm * 2 * lid],
                [X(22), 7, 0, 1],
                [X(14), 18],
                [X(0), 22],
                [X(-14), 18]
            ]);
            if (lid > 0.5) {
                line(ink, 2.6, [
                    [X(-22), 5 + sm * 5],
                    [X(-9), 12 - sm * 9],
                    [X(6), 12 - sm * 9],
                    [X(20), 4 + sm * 5]
                ]);
            }
            line(
                sh,
                1.8,
                [
                    [X(-30), 14],
                    [X(-16), 25],
                    [X(4), 27],
                    [X(20), 20]
                ],
                [
                    [X(-33), -4],
                    [X(-24), -20],
                    [X(-8), -27]
                ]
            );
        };
        eye(-35, 1);
        eye(35, -1);
        // brows: splinters of bark that hang over the hollows
        const bw = (1 - n.open) * 3 + breath;
        const up = n.open * 3;
        put(
            l2,
            [
                [-70, 1 + bw, 2, 1],
                [-60, -15 + bw, 5],
                [-42, -26 + bw, 7],
                [-13, -24 + bw - up, 6, 1],
                [-24, -18 + bw, 7],
                [-30, -10 + bw, 7, 1],
                [-40, -17 + bw, 7],
                [-50, -5 + bw, 6, 1],
                [-57, -9 + bw, 5]
            ],
            [
                [70, 0 + bw, 2, 1],
                [61, -15 + bw, 5],
                [43, -27 + bw, 7],
                [13, -24 + bw - up, 6, 1],
                [25, -18 + bw, 7],
                [32, -10 + bw, 7, 1],
                [42, -18 + bw, 7],
                [53, -5 + bw, 6, 1],
                [58, -10 + bw, 5]
            ]
        );
        put(
            sh,
            [
                [-76, -4 + bw, 2, 1],
                [-66, -22 + bw, 5],
                [-55, -28 + bw, 6],
                [-50, -45 + bw, 5, 1],
                [-38, -35 + bw, 7],
                [-28, -47 + bw - up, 5, 1],
                [-22, -34 + bw - up, 6],
                [-8, -27 + bw - up, 6, 1],
                [-26, -23 + bw, 7],
                [-43, -22 + bw, 7],
                [-60, -12 + bw, 5]
            ],
            [
                [76, -5 + bw, 2, 1],
                [66, -22 + bw, 5],
                [58, -41 + bw, 5, 1],
                [50, -32 + bw, 6],
                [34, -48 + bw - up, 5, 1],
                [26, -35 + bw - up, 7],
                [8, -27 + bw - up, 6, 1],
                [27, -23 + bw, 7],
                [45, -23 + bw, 7],
                [61, -12 + bw, 5]
            ]
        );
        // nose: a bough that broke off a hundred years ago
        put(sh, [
            [-6, -20, 2, 1],
            [5, -21, 2, 1],
            [8, 2, 7],
            [15, 20, 13],
            [19, 40, 15],
            [13, 54, 14],
            [-2, 58, 13],
            [-14, 51, 11],
            [-17, 36, 10],
            [-13, 18, 10],
            [-8, 2, 7]
        ]);
        put(l2, [
            [-2, -15, 3, 1],
            [4, -9, 4],
            [7, 6, 8],
            [13, 22, 14],
            [-10, 24, 12],
            [-6, 6, 8]
        ]);
        put(l3, [
            [3, -4, 6, 1],
            [7, 8, 9],
            [13, 24, 14],
            [4, 26, 15],
            [3, 10, 9]
        ]);
        put(l3, [
            [-13, 36, 12],
            [-9, 25, 13],
            [3, 20, 15],
            [13, 25, 15],
            [17, 39, 16],
            [12, 51, 15],
            [0, 55, 14],
            [-10, 48, 12]
        ]);
        put(hi, [
            [-7, 48, 13, 1],
            [2, 52, 14],
            [11, 47, 15],
            [15, 34, 16, 1],
            [16, 43, 16],
            [10, 53, 15],
            [0, 55, 14]
        ]);
        put(l2, [
            [-6, 37, 14],
            [-3, 28, 15],
            [5, 25, 16],
            [11, 30, 16],
            [13, 40, 16],
            [8, 47, 16],
            [-1, 47, 15]
        ]);
        line(
            sh,
            1.3,
            [
                [0, 41, 15],
                [0, 33, 15],
                [5, 31, 16],
                [9, 36, 16],
                [7, 42, 16],
                [3, 40, 16],
                [4, 36, 16]
            ],
            [
                [-6, 40, 14],
                [-10, 41, 13],
                [-13, 44, 12]
            ],
            [
                [8, 26, 16],
                [11, 22, 15],
                [12, 17, 14]
            ]
        );
        // mouth: a long crack in the wood
        const c = sm * 10;
        const g = 2.5 + n.open + faceNow.gape * 13;
        const o = faceNow.gape * 13;
        put(ink, [
            [-56, 77 - c, 0, 1],
            [-38, 79 - c * 0.4],
            [-22, 75 + c * 0.1 - o],
            [-8, 79 + c * 0.2 - o * 1.2],
            [12, 77 + c * 0.2 - o * 1.2],
            [30, 78 - c * 0.1 - o],
            [44, 73 - c * 0.5],
            [57, 71 - c, 0, 1],
            [42, 80 - c * 0.3 + g * 0.4],
            [16, 83 + c * 0.3 + g],
            [-10, 84 + c * 0.3 + g],
            [-34, 83 + g * 0.4]
        ]);
        put(l3, [
            [-38, 86 + g * 0.4 - c * 0.2, 0, 1],
            [-10, 87 + c * 0.3 + g],
            [16, 86 + c * 0.3 + g],
            [42, 82 + g * 0.4 - c * 0.2, 0, 1],
            [20, 93 + c * 0.3 + g],
            [2, 91 + c * 0.3 + g],
            [-14, 94 + c * 0.3 + g]
        ]);
        line(
            sh,
            1.8,
            [
                [-24, 58],
                [-44, 72],
                [-62, 71 - c]
            ],
            [
                [24, 58],
                [44, 70],
                [62, 66 - c]
            ],
            [
                [-60, 84 - c],
                [-66, 96],
                [-64, 112]
            ],
            [
                [60, 78 - c],
                [67, 90],
                [64, 108]
            ],
            [
                [-24, 100],
                [-28, 112],
                [-26, 126]
            ],
            [
                [22, 100],
                [25, 112],
                [22, 126]
            ],
            [
                [-22, -46],
                [2, -41],
                [26, -47]
            ],
            [
                [-14, -56],
                [4, -52],
                [20, -57]
            ]
        );
        lightPen.globalAlpha = 1;
    }

    /** what is happening now: { n: name, t: seconds, ms } */
    let story: { n: string; t: number; ms: number } | null = null;

    let waited = 0;

    const heatOfFire = () => clamp(still() ? fire.want : fire.heat, 0.5, 1.6);

    const redraw = () => {
        if (shown && still()) {
            frame(0, 3);
        }
    };

    const isPlaying = (n: string) => story?.n === n;

    const storySeconds = () => story?.t ?? 0;

    function drawLight(dt: number, t: number) {
        const { W, D, cut } = sizes;
        const heat = heatOfFire() + (dt ? 0.07 * Math.sin(t * 9.3) + 0.05 * Math.sin(t * 5.7 + 1) : 0);
        lightPen.setTransform(D, 0, 0, D, (W / 2 - 1000) * D, CANVAS_TOP * D);
        lightPen.globalCompositeOperation = "source-over";
        lightPen.clearRect(1000 - W / 2, -CANVAS_TOP, W, 320);
        litTrunks.forEach(w => {
            const c = w.keys[2][1];
            if (Math.abs(c - 1000) > W / 2 + (cut ? -90 : 60)) return;
            for (let k = 0; k < 3; k++) {
                drawLitBark(w, k, (w.beech ? now.bl : now.lit)[k], heat + (isPlaying("play") ? 0.25 : 0), t);
            }
        });
        lightPen.globalCompositeOperation = "source-atop";
        lightPen.fillStyle = rgb(now.sh);
        lightPen.fill(furrow);
        lightPen.fillStyle = rgb(now.ink);
        lightPen.fill(holes);
        lightPen.globalCompositeOperation = "source-over";
        if (faceNow.calm > 0.02) {
            drawFace(t, heat);
        }
        lightPen.globalCompositeOperation = "source-atop";
        lightPen.fillStyle = rgb(now.sh);
        lightPen.beginPath();
        addShadows(lightPen, t, heat);
        lightPen.fill();
        if (isPlaying("play")) {
            lightPen.beginPath();
            addTheatre(lightPen, storySeconds());
            lightPen.fill();
        }
        lightPen.globalCompositeOperation = "source-over";
        if (dt) {
            drawFallingLeaves(t);
        }
        if (isPlaying("yawn")) {
            lightPen.globalCompositeOperation = "source-over";
            lightPen.fillStyle = "#ffe3b0";
            lightPen.beginPath();
            for (let i = 0; i < 6; i++) {
                const u = storySeconds() - 2 - i * 0.3;
                if (u > 0 && u < 4.5) {
                    addWings(
                        lightPen,
                        902 + u * (40 + ((i * 37) % 50)),
                        -18 - u * (30 + ((i * 23) % 44)) + Math.sin(u * 5 + i) * 8,
                        Math.min(0.62, 0.2 + u),
                        Math.sin(u * 21 + i)
                    );
                }
            }
            lightPen.fill();
        } // small birds slept in its mouth
    }

    function drawFallingLeaves(t: number) {
        lightPen.fillStyle = rgb(
            blend(
                LEAF_COLOURS[timeGoal],
                changingFrom && progress < 1 ? LEAF_COLOURS[timeBefore] : LEAF_COLOURS[timeGoal],
                1 - smoothstep(progress)
            )
        );
        lightPen.beginPath();
        for (let i = 0; i < 5; i++) {
            const g = t / (9 + i * 1.7) + i * 0.39;
            const u = g % 1;
            const n = Math.floor(g);
            const x =
                820 + (((n * 137 + i * 89) % 360) * sizes.W) / 390 - (sizes.W - 390) * 0.5 + Math.sin(u * 13 + i) * 22;
            const y = -250 + u * 318;
            const a = Math.sin(u * 13 + i + 1) * 1.1 + i;
            const f = Math.cos(u * 23 + i * 2) * 0.75 + 0.1;
            addSoft(
                lightPen,
                FALLING_LEAF.map(([p, q, k]) => {
                    const X = (p - 8) * 0.8;
                    const Y = q * f * 0.9;
                    return [x + X * Math.cos(a) - Y * Math.sin(a), y + X * Math.sin(a) + Y * Math.cos(a), k];
                })
            );
        }
        lightPen.fill();
    }

    /** the shadows of the people round the fire: low fire, tall shadows */
    function addShadows(c: CanvasRenderingContext2D, t: number, heat: number) {
        if (now.reach < 0.8 || isPlaying("play")) return;
        const sway = Math.sin(t * 3.1) * 0.07 + Math.sin(t * 1.3) * 0.08 + (heat - 1) * 0.4;
        const tall = 1.4 - heat * 0.35;
        addSitter(c, 1171, 14, tall * 0.86, 0.2 + sway, now.own);
        if (sizes.w > 560) {
            addSitter(c, 1318, 16, tall * 0.98, 0.3 - sway, 0);
            addSitter(c, 692, 16, tall * 0.92, -0.3 - sway, now.own * 0.6);
        }
    }

    function addGiant(c: CanvasRenderingContext2D, t: number) {
        const go = t < 3.6 ? t : t < 6.6 ? 3.6 : t - 3;
        const stop = t > 3.4 && t < 6.8;
        const x = sizes.w > 620 ? 1300 - go * 74 : 1228 - go * 52;
        const b = stop ? 0 : Math.abs(Math.sin(go * 2.2)) * 6;
        const y = 48 - b;
        const n = stop ? -3 : Math.sin(go * 2.2) * 4;
        const q = (p: Point[]) => p.map(([a, d, e]: Point) => [x - a, y + d, e]);
        addSoft(
            c,
            q([
                [-74, 40, 1],
                [-66, -60],
                [-50, -130],
                [-20, -176],
                [16, -190],
                [34, -178],
                [44, -160 + n],
                [66, -150 + n],
                [72, -142 + n],
                [60, -134 + n],
                [44, -132],
                [38, -110],
                [50, -60],
                [56, 40, 1]
            ])
        );
        [
            [1, 0],
            [0.82, 16]
        ].forEach(([k, o]) => {
            const h = (p: Point[]) => q(p.map(([a, d, w]: Point) => [24 - o + a * k, -184 + n + d * k, w]));
            [
                [
                    [0, 6],
                    [-4, -20],
                    [-22, -40],
                    [-28, -66],
                    [-20, -92, 1],
                    [-22, -64],
                    [-14, -42],
                    [6, -22],
                    [10, 4]
                ],
                [
                    [-4, -18],
                    [14, -30],
                    [30, -46],
                    [36, -72, 1],
                    [36, -44],
                    [20, -24],
                    [2, -10]
                ],
                [
                    [-24, -44],
                    [-42, -54],
                    [-52, -76, 1],
                    [-46, -50],
                    [-26, -36]
                ],
                [
                    [26, -40],
                    [44, -44],
                    [56, -60, 1],
                    [48, -38],
                    [28, -32]
                ]
            ].forEach(p => addSoft(c, h(p)));
        });
        return [x - 40, y - 153 + n, smoothstep(clamp((t - 3.9) / 0.5)) * (1 - smoothstep(clamp((t - 6.2) / 0.4)))];
    }

    /** mist: long torn ribbons whose edges breathe */
    function drawAir(dt: number, t: number) {
        const { w: W, d: D } = sizes;
        const x0 = 1000 - W / 2;
        const dim = blend(now.sh, now.mist[1], 0.45);
        airPen.setTransform(D, 0, 0, D, -x0 * D, CANVAS_TOP * D);
        airPen.clearRect(x0, -CANVAS_TOP, W, 320);
        airPen.fillStyle = rgb(dim);
        if (story && story.n === "giant") {
            airPen.fillStyle = rgb(now.ink);
            airPen.beginPath();
            const [ex, ey, o] = addGiant(airPen, storySeconds());
            airPen.fill();
            if (o > 0.1) {
                fillSoft(
                    airPen,
                    [214, 240, 200],
                    [
                        [ex - 15, ey - 1],
                        [ex - 9, ey - 4 * o],
                        [ex - 3, ey + 1],
                        [ex - 9, ey + 3 * o]
                    ],
                    [
                        [ex + 4, ey + 1],
                        [ex + 10, ey - 4 * o],
                        [ex + 16, ey - 1],
                        [ex + 10, ey + 3 * o]
                    ]
                );
            }
        }
        [
            [-46, 24, 0.6, 0, 1],
            [-10, 22, -0.8, 2, 0]
        ].forEach(([y, h, v, p, c]) => {
            const H = h * now.fog;
            const top = [];
            const bot = [];
            for (let x = x0 - 40; x <= x0 + W + 60; x += 30) {
                const a = 0.5 + 0.5 * Math.sin(x * 0.0125 + t * 0.13 * v + p) * Math.cos(x * 0.0043 - t * 0.09 + p * 2);
                const q = c ? Math.max(0, a - 0.42) * 1.9 : a * 1.6;
                const b = Math.sin(x * 0.037 - t * 0.3 * v + p) * 3 + Math.sin(x * 0.011 + p) * 9 * c;
                top.push([x, y - H * q + b]);
                bot.unshift([x, c ? y + H * q * 0.55 + b : y + 70]);
            }
            fillSoft(airPen, now.mist[c], [...top, ...bot]);
        });
        if (isPlaying("play")) {
            airPen.fillStyle = rgb(now.sh);
            airPen.beginPath();
            addTheatre(airPen, storySeconds());
            airPen.fill();
        }
        // bats at dusk and at night, birds in the light
        const bat = timeGoal === 1 || timeGoal === 2;
        const n = bat ? 3 : timeGoal === 3 ? 0 : 2;
        if ((dt && progress >= 1) || (dt && bat)) {
            airPen.fillStyle = rgb(bat ? now.sh : blend(now.sh, now.mist[1], 0.4));
            airPen.beginPath();
            for (let i = 0; i < n; i++) {
                const g = (t * (bat ? 0.13 : 0.06) + i * 0.37) % 1;
                const sp = (W + 200) / 700;
                const x = bat
                    ? 1040 + Math.sin(g * 6.28 + i * 2) * 190 * sp + Math.sin(t * 1.7 + i) * 22
                    : x0 - 80 + g * (W + 160) * (1 + i * 0.1);
                const y = bat
                    ? -112 + Math.sin(g * 12.6 + i) * 34 + Math.sin(t * 2.3 + i * 2) * 9
                    : -118 - Math.sin(g * 3.14) * 30 + i * 24 + Math.sin(t * 2 + i) * 4;
                addWings(airPen, x, y, bat ? 0.5 + i * 0.07 : 0.42, Math.sin(t * (bat ? 17 : 13) + i * 2), bat);
            }
            airPen.fill();
        }
    }

    /** Where does the heading stand? The leaf roof hangs behind it, and the face moves down until the eyes are free. */
    const facePlace = { y: -106, s: 1.1 };

    function makeRoom() {
        if (!shown || document.hidden) return;
        const h = title();
        const sub = h?.nextElementSibling as HTMLElement | null | undefined;
        const view = shown.dataset["view"];
        const box_ = (lightCanvas.parentElement ?? lightCanvas).getBoundingClientRect();
        let end = 0;
        let l = 0;
        let w = 0;
        let low = 0;
        if (h && view !== "write") {
            const g = document.createRange();
            g.selectNodeContents(h);
            const q = g.getBoundingClientRect();
            const a = q.width ? q : h.getBoundingClientRect();
            const t = sub && sub.tagName === "P" && sub.offsetWidth ? sub.getBoundingClientRect() : null;
            const bare = sub && t && getComputedStyle(sub).backgroundColor === "rgba(0, 0, 0, 0)";
            l = a.left;
            w = a.width;
            low = t ? t.bottom : a.bottom;
            end = bare ? low : a.bottom + 12;
        }
        const aside = l > innerWidth * 0.45;
        const top = aside ? 8 : Math.min(end + 16, innerHeight * 0.42);
        shown.style.setProperty("--ow-roof", Math.round(view === "write" ? -40 : end ? top : 40) + "px");
        shown.style.setProperty("--ow-sx", Math.round(aside ? l - 46 : innerWidth + 60) + "px");
        shown.style.setProperty("--ow-sy", Math.round(end + 22) + "px");
        const fx = box_.left + 1000 - 175 * zoom;
        const over = low && l < fx + 150 * zoom && l + Math.max(w, 200) > fx;
        const R = over ? (box_.top - low - 3) / zoom : 200;
        const S = clamp(R / 122, 0.78, 1.1);
        const Y = Math.max(-106, Math.min(-52, -R + 34 * S));
        if (facePlace.y !== Y || facePlace.s !== S) {
            facePlace.y = Y;
            facePlace.s = S;
            if (still()) {
                redraw();
            }
        }
    }

    /* ---------- small lives: blinking, looking round, and the moments ---------- */
    let blinkAt = 4;

    let lookAt = 3;

    let look = [0.4, 0.5];

    let eyeAt = 2;

    let shown: HTMLElement | null = null;

    function moveFace(dt: number, t: number) {
        const kk = dt ? Math.min(1, dt * 4) : 1;
        faceNow.y += (facePlace.y - faceNow.y) * kk;
        faceNow.s += (facePlace.s - faceNow.s) * kk;
        if (!dt) {
            faceNow.look = [0.3, 0.4];
            faceNow.blink = 0;
            faceNow.calm = 1;
            faceNow.gape = 0;
            return;
        }
        if (t > blinkAt) {
            blinkAt = t + 2.6 + Math.random() * 5;
        }
        faceNow.blink = clamp(1 - Math.abs(blinkAt - t - 0.16) / 0.16); // the lids are down shortly before the next date
        if (t > lookAt) {
            lookAt = t + 2 + Math.random() * 5;
            look = Math.random() < 0.35 ? [0, 0.1] : [Math.random() * 2 - 0.9, Math.random() * 1.1 - 0.2];
        }
        if (isPlaying("giant")) {
            look = [mix(1.4, -1.4, storySeconds() / 10), -0.7];
        }
        faceNow.look = faceNow.look.map((v, i) => v + (look[i] - v) * Math.min(1, dt * 5));
        if (t > eyeAt) {
            eyeAt = t + 0.7 + Math.random() * 1.8;
            const l = world.querySelectorAll(".ow-e");
            const e = l[Math.floor(Math.random() * l.length)];
            if (e) {
                e.classList.add("ow-shut");
                running.later(() => e.classList.remove("ow-shut"), 150);
            }
        }
        faceNow.calm = clamp(faceNow.calm + (isPlaying("play") ? -dt * 0.9 : dt * 0.6));
        if (isPlaying("yawn")) {
            const u = storySeconds();
            faceNow.gape = smoothstep(clamp(u / 1.8)) * (1 - smoothstep(clamp((u - 3.6) / 1.4)));
        } else {
            faceNow.gape = Math.max(0, faceNow.gape - dt);
        }
        if (story && (story.t += dt) > story.ms / 1000) {
            story = null;
        }
    }

    const beginStory = (n: string, ms: number) => {
        story = { n, t: 0, ms };
    };

    const moments = {
        upfall: {
            ms: 7000,
            times: ["sun", "owl", "cock"],
            run(w: ParentNode) {
                const box_ = find(w, ".ow-fx div");
                for (let i = 0; i < 13; i++) {
                    const e = document.createElement("i");
                    const x = 830 + Math.random() * 340;
                    const y = 60 + Math.random() * 180;
                    const s = Math.random() < 0.5 ? -1 : 1;
                    const k = 0.7 + Math.random() * 0.8;
                    e.className = "ow-leaf";
                    e.innerHTML = `<svg width="20" height="20"><path d="${leaf(1, 10, 17, 0)}"/></svg>`;
                    box_.append(e);
                    const f = (dx: number, dy: number, r: number, o: number, off: number, easing?: string) => ({
                        transform: `translate(${x + dx}px, ${y + dy}px) rotate(${r}deg) scale(${k}, ${k * (0.4 + 0.6 * Math.abs(Math.cos(r)))})`,
                        opacity: o,
                        offset: off,
                        easing
                    });
                    running.animate(
                        e,
                        [
                            f(0, 0, 0, 0, 0),
                            f(0, -3, 20 * s, 1, 0.1, "ease-in"),
                            f(34 * s, -70, 190 * s, 1, 0.34, "ease-out"),
                            f(-20 * s, -150, 300 * s, 1, 0.55, "ease-in-out"),
                            f(-12 * s, -158, 330 * s, 1, 0.7, "ease-in"),
                            f(26 * s, -300, 560 * s, 0, 1)
                        ],
                        { duration: 4600 + Math.random() * 1500, delay: i * 75, fill: "both" }
                    ).onfinish = () => e.remove();
                }
            }
        },
        trail: {
            ms: 9000,
            times: ["night"],
            run(w: HTMLElement) {
                const l = findAll(w, ".ow-mush").sort(
                    (a, b) => Number(a.style.getPropertyValue("--i")) - Number(b.style.getPropertyValue("--i"))
                );
                l.forEach(e => {
                    const i = +e.style.getPropertyValue("--i");
                    running.later(() => e.classList.add("ow-on"), 200 + i * 420);
                    running.later(() => e.classList.remove("ow-on"), 5600 + i * 260);
                });
                const win = w.querySelector(".ow-win");
                if (win) {
                    running.animate(
                        win,
                        [
                            { opacity: 1 },
                            { opacity: 0, offset: 0.2 },
                            { opacity: 0, offset: 0.4 },
                            { opacity: 1, offset: 0.55 },
                            { opacity: 0, offset: 0.7 },
                            { opacity: 1 }
                        ],
                        { duration: 1600, delay: 4300 }
                    );
                }
            }
        },
        fingers: {
            ms: 5200,
            times: ["witching", "night"],
            run(w: HTMLElement) {
                lookAt = 0;
                ["lh", "rh"].forEach((h, k) =>
                    findAll(w, `.ow-${h} .ow-fg`).forEach((e, i) => {
                        const up = k ? 15 : -15;
                        [0, 1100, 2900].forEach((at, j) =>
                            running.animate(
                                e,
                                [
                                    { rotate: "0deg" },
                                    { rotate: up + "deg", offset: 0.45, easing: "cubic-bezier(.6, 0, 1, .6)" },
                                    { rotate: "0deg", offset: 0.72 },
                                    { rotate: up * 0.14 + "deg", offset: 0.84 },
                                    { rotate: "0deg" }
                                ],
                                {
                                    duration: 620,
                                    delay: at + (2 - i) * 150 + k * (j === 2 ? 0 : 90),
                                    easing: "ease-out",
                                    composite: "add"
                                }
                            )
                        );
                    })
                );
            }
        },
        play: {
            ms: 13000,
            times: ["witching", "night"],
            run() {
                beginStory("play", 12900);
            }
        },
        giant: {
            ms: 10500,
            times: ["witching", "night"],
            run(w: HTMLElement) {
                beginStory("giant", 10000);
                findAll(w, ".ow-e").forEach((e, i) => {
                    running.later(() => e.classList.add("ow-hush"), 700 + i * 260);
                    running.later(() => e.classList.remove("ow-hush"), 8300 + i * 420);
                });
            }
        },
        yawn: {
            ms: 7000,
            times: ["cock"],
            run(w: HTMLElement) {
                beginStory("yawn", 7000);
                ["lh", "rh"].forEach((h, k) =>
                    findAll(w, `.ow-${h} .ow-fg`).forEach((e, i) =>
                        running.animate(
                            e,
                            [
                                { rotate: "0deg" },
                                { rotate: (k ? 9 : -9) + "deg", offset: 0.4 },
                                { rotate: (k ? 8 : -8) + "deg", offset: 0.6 },
                                { rotate: "0deg" }
                            ],
                            { duration: 4200, delay: 500 + i * 160, easing: "ease-in-out", composite: "add" }
                        )
                    )
                );
            }
        }
    };

    /** drawn on twos, about 24 times per second */
    function frame(dt: number, t: number) {
        waited += dt;
        if (dt && waited < 0.038) return;
        const d = Math.min(0.1, waited);
        waited = 0;
        fitCanvases();
        tween(d);
        moveFace(d, t);
        drawLight(d, t);
        drawAir(d, t);
    }

    return {
        name: "The Wood That Listens",
        times: [
            { key: "sun", name: "Last sun" },
            { key: "owl", name: "Owl-light" },
            { key: "night", name: "Deep night" },
            { key: "witching", name: "The witching hour" },
            { key: "cock", name: "Cockcrow" }
        ],
        back,
        floor,
        fore: () => sideArt() + layer("ow-fx", 1, `<div></div>`),
        enter(w) {
            running.stop();
            shown = w;
            story = null;
            running.listen(window, "resize", redraw);
            lightCanvas = find<HTMLCanvasElement>(w, ".ow-light canvas");
            airCanvas = find<HTMLCanvasElement>(w, ".ow-air canvas");
            lightPen = context(lightCanvas);
            airPen = context(airCanvas);
            sizes = { ...sizes, key: "" };
            if (!litTrunks.length) {
                prepareTrunks();
            }
            progress = 1;
            running.every(makeRoom, 300);
            running.later(makeRoom);
        },
        time(i, jump) {
            changingFrom = now || HOUR_VALUES[i];
            timeBefore = timeGoal;
            timeGoal = i;
            progress = jump || still() ? 1 : 0;
            // the new colours are set before the page allows transitions again
            if (jump && shown) {
                void shown.offsetWidth;
            }
            if (!jump && !still() && i === 3) {
                kit.gust?.(-0.35);
            }
            if (!jump && i === 4 && !still()) {
                running.later(() => shown && moments.yawn.run(shown), 5200);
            }
        },
        frame,
        leave() {
            running.stop();
            story = null;
            shown = null;
            world.querySelectorAll(".ow-leaf").forEach(e => e.remove());
            ["--ow-roof", "--ow-sx", "--ow-sy"].forEach(n => world.style.removeProperty(n));
            releaseCanvases(world);
        },
        moments
    };
};
