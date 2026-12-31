import { Contour, ContourPoint, DEGREE, XY, points, round, samples } from "./contour";

export const wrap = (cls: string, h: string) => `<g class="${cls}">${h}</g>`;

/** From, to, and how far it is bent */
export type Line = [x1: number, y1: number, x2: number, y2: number, bend: number];

/** A drawn crease: thin at both ends */
export function fold(x1: number, y1: number, x2: number, y2: number, bend: number, w: number, fill: string): string {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const l = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = -(y2 - y1) / l;
    const ny = (x2 - x1) / l;
    return `<path d="M${round(x1)} ${round(y1)}Q${round(mx + nx * (bend + w / 2))} ${round(my + ny * (bend + w / 2))} ${round(x2)} ${round(y2)}Q${round(mx + nx * (bend - w / 2))} ${round(my + ny * (bend - w / 2))} ${round(x1)} ${round(y1)}Z" fill="${fill}"/>`;
}

export const folds = (lines: Line[], w: number, fill: string) => lines.map(line => fold(...line, w, fill)).join("");

/** A sleeve or leg along +x. profile: "t up down, ...", t from 0 to 1. The round ends lie inside the joints. */
export function limb(length: number, profile: string): ContourPoint[] {
    const R = profile.split(",").map(r => r.trim().split(/\s+/).map(Number));
    const a = R[0];
    const z = R[R.length - 1];
    const upper = R.map(([t, u], i) => ({ x: t * length, y: -u, off: i === 0 }));
    const lower = R.map(([t, , d], i) => ({ x: t * length, y: d, off: i === 0 })).reverse();
    return [
        { x: a[0] * length - a[1] * 0.7, y: (a[2] - a[1]) / 2, off: true },
        ...upper,
        { x: z[0] * length + z[1] * 0.6, y: (z[2] - z[1]) / 2, off: true },
        ...lower
    ];
}

/** Two bones of the lengths a and b that reach from (x, y) to (tx, ty). Returns the angles of both joints */
export function reach(
    x: number,
    y: number,
    tx: number,
    ty: number,
    a: number,
    b: number,
    bend: number
): [number, number] {
    const dx = tx - x;
    const dy = ty - y;
    const d = Math.min(Math.hypot(dx, dy), (a + b) * 0.998);
    const base = Math.atan2(dy, dx) / DEGREE;
    const A = Math.acos((a * a + d * d - b * b) / (2 * a * d)) / DEGREE;
    const C = Math.acos((a * a + b * b - d * d) / (2 * a * b)) / DEGREE;
    return [base + bend * A, bend * (C - 180)];
}

/** A soft edge: threads along a line of points */
export function fringe(line: Contour, len: number, fill: string, step = 2): string {
    const Q = points(line);
    let d = "";
    let n = 0;
    for (let i = 0; i < Q.length - 1; i++) {
        const a = Q[i];
        const b = Q[i + 1];
        const m = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / step));
        for (let k = 0; k < m; k++) {
            const t = k / m;
            const x = a.x + (b.x - a.x) * t;
            const y = a.y + (b.y - a.y) * t;
            const l = len * (0.8 + 0.4 * Math.abs(Math.sin(n * 2.4 + x)));
            const s = Math.sin(n++ * 1.7) * 0.7;
            d += `M${round(x - 0.7)} ${round(y - 0.6)}Q${round(x + s)} ${round(y + l * 0.5)} ${round(x + s * 1.4)} ${round(y + l)}Q${round(x + s + 0.9)} ${round(y + l * 0.4)} ${round(x + 0.9)} ${round(y - 0.6)}Z`;
        }
    }
    return `<path d="${d}" fill="${fill}"/>`;
}

function archRow([x1, y1, x2, y2, bend, count]: [...Line, count: number]): string {
    const at = (i: number) => {
        const t = i / count;
        return { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t + bend * 4 * t * (1 - t) };
    };
    let d = `M${round(x1)} ${round(y1)}`;
    for (let i = 1; i <= count; i++) {
        const a = at(i - 1);
        const b = at(i);
        d += `Q${round(a.x + (b.x - a.x) / 2 + 0.3)} ${round((a.y + b.y) / 2 + 1.7)} ${round(b.x)} ${round(b.y)}`;
    }
    return d;
}

/** Rows of little arches, as in crochet */
export const loops = (rows: [...Line, count: number][], ink: string, w = 0.7) =>
    `<path d="${rows.map(archRow).join("")}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round"/>`;

/** The frame of one glass of a pair of glasses */
export const lens = (x: number, y: number, rx: number, ry: number, c: string) =>
    `<path d="M${round(x - rx)} ${round(y)}C${round(x - rx)} ${round(y - ry * 0.62)} ${round(x - rx * 0.5)} ${round(y - ry)} ${round(x + rx * 0.08)} ${round(y - ry)}C${round(x + rx * 0.7)} ${round(y - ry)} ${round(x + rx)} ${round(y - ry * 0.5)} ${round(x + rx)} ${round(y + ry * 0.06)}C${round(x + rx)} ${round(y + ry * 0.66)} ${round(x + rx * 0.52)} ${round(y + ry)} ${round(x)} ${round(y + ry)}C${round(x - rx * 0.6)} ${round(y + ry)} ${round(x - rx)} ${round(y + ry * 0.56)} ${round(x - rx)} ${round(y)}Z" fill="none" stroke="${c}" stroke-width=".75"/>`;

export const buttons = (list: XY[], c: string) =>
    list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".95" fill="${c}"/>`).join("");

/** A soft, curly edge around a contour */
export function curlyEdge(contour: string, size: number, gap: number): ContourPoint[] {
    const S = samples(points(contour));
    const out: ContourPoint[] = [];
    let run = 0;
    let next = 0;
    let k = 0;
    S.forEach((p, i) => {
        const b = S[(i + S.length - 1) % S.length];
        run += i ? Math.hypot(p.x - b.x, p.y - b.y) : 0;
        if (run < next) {
            return;
        }
        const q = k % 2 ? 0 : size * (0.75 + 0.5 * Math.abs(Math.sin(k * 1.9)));
        out.push({ x: p.x + p.nx * q, y: p.y + p.ny * q, hard: k % 2 === 1 });
        next = run + gap * (0.8 + 0.4 * Math.abs(Math.sin(k * 2.7)));
        k++;
    });
    if (out.length % 2) {
        out.pop();
    }
    return out;
}

/** Rings around a sleeve of the given length and width */
export const rings = (len: number, w: number, ts: number[], ink: string, b = 1.4) =>
    ts.map(t => fold(t * len, -w, t * len, w, -b, 0.9, ink)).join("");

/** Knitting: rows of small v from (x1, y1) to (x2, y2) */
export const knits = (rows: [x1: number, y1: number, x2: number, y2: number, count: number][], ink: string) =>
    `<path d="${rows
        .map(([x1, y1, x2, y2, n]) =>
            Array.from({ length: n }, (_, i) => {
                const t = (i + 0.5) / n;
                return `M${round(x1 + (x2 - x1) * t - 1.1)} ${round(y1 + (y2 - y1) * t - 0.7)}l1.1 1.4l1.1 -1.5`;
            }).join("")
        )
        .join("")}" fill="none" stroke="${ink}" stroke-width=".7" stroke-linecap="round"/>`;

/** Curls inside the hair: where, and how large */
export const swirl = (list: [x: number, y: number, size: number][], ink: string) =>
    `<path d="${list.map(([x, y, q]) => `M${x} ${y}q${1.6 * q} -2.4 ${3.2 * q} -.4q.6 1.8 ${-1.2 * q} 2`).join("")}" fill="none" stroke="${ink}" stroke-width=".8" stroke-linecap="round"/>`;

export const mirror = (h: string) => `<g transform="scale(-1 1)">${h}</g>`;
