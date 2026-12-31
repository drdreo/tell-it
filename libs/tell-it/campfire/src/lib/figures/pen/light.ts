import { View } from "../figure.types";
import { Contour, DEGREE, Sample, XY, outline, points, round, samples, simplify } from "./contour";
import { Tone } from "./tones";

type ToneKey = keyof Tone;

/** Where the fire is, as the drawn person sees it */
interface Light {
    /** Directions to the fire on the screen, for the wide light */
    lit: XY[];
    /** Directions away from it, for the deep shade */
    dark: XY[];
    base: ToneKey;
    /** How deep light, rim and shade reach into a shape */
    light: number;
    rim: number;
    shade: number;
}

const LIGHTS: Record<View, Light> = {
    R: { lit: [[0.99, -0.12]], dark: [[-0.93, 0.36]], base: "m", light: 1.25, rim: 1, shade: 1 },
    F: {
        lit: [
            [-0.25, 0.97],
            [0.25, 0.97]
        ],
        dark: [
            [-0.85, -0.5],
            [0.85, -0.5]
        ],
        base: "l",
        light: 0,
        rim: 0.7,
        shade: 1
    },
    B: {
        lit: [
            [-0.72, -0.7],
            [0.72, -0.7]
        ],
        dark: [[0, 1]],
        base: "m",
        light: 0.5,
        rim: 1,
        shade: 1
    }
};

/** The pen: which light falls on the paper, and by how much the paper is turned right now */
export let light = LIGHTS.R;
export let turn = 0;

export function takeLight(view: View): void {
    light = LIGHTS[view];
    turn = 0;
}

export function turned(angle: number, draw: () => string): string {
    turn += angle;
    const drawing = draw();
    turn -= angle;
    return drawing;
}

/** What is drawn here gets mirrored afterwards */
export function mirrored(draw: () => string): string {
    turn = -turn;
    const drawing = draw();
    turn = -turn;
    return drawing;
}

/** How deep the light reaches into the shape at every sample. A little uneven, as if cut by hand */
function depths(S: Sample[], directions: XY[], w: number, threshold: number, power: number, seed: number): number[] {
    const n = S.length;
    const c = Math.cos(-turn * DEGREE);
    const s = Math.sin(-turn * DEGREE);
    const D = directions.map(([x, y]) => [x * c - y * s, x * s + y * c]);
    let run = 0;
    const e = S.map((p, i) => {
        const b = S[(i + n - 1) % n];
        run += Math.hypot(p.x - b.x, p.y - b.y);
        const a = Math.max(...D.map(v => (p.nx * v[0] + p.ny * v[1] - threshold) / (1 - threshold)));
        if (a <= 0 || !p.light) {
            return 0;
        }
        const uneven = 1 + 0.13 * Math.sin(run * 0.17 + seed) + 0.06 * Math.sin(run * 0.43 + seed * 2);
        return Math.min(w * p.light * Math.pow(a, power) * uneven, p.thickness * 0.68);
    });
    return e.map((v, i) => v && (e[(i + n - 1) % n] + 2 * v + e[(i + 1) % n]) / 4);
}

/** Lists of neighbouring samples that take light */
function litRuns(d: number[]): number[][] {
    const n = d.length;
    const start = d.findIndex((v, i) => v < 0.12 && d[(i + 1) % n] >= 0.12);
    const runs: number[][] = [];
    if (start < 0) {
        return runs;
    }
    for (let i = 0; i < n; ) {
        let j = (start + i) % n;
        i++;
        if (d[j] >= 0.12 || d[(j + 1) % n] < 0.12) {
            continue;
        }
        const run = [j];
        while (i <= n && d[(j = (start + i) % n)] >= 0.12) {
            run.push(j);
            i++;
        }
        run.push(j);
        if (run.length >= 4 && Math.max(...run.map(k => d[k])) >= 0.32) {
            runs.push(run);
        }
    }
    return runs;
}

/** Along the contour, and back on the inner side */
function crescentPath(S: Sample[], d: number[], run: number[]): string {
    const outer = simplify(
        run.map(k => [S[k].x, S[k].y]),
        0.05
    );
    const inside = run
        .slice(1, -1)
        .reverse()
        .map((k): XY => [S[k].x - S[k].nx * d[k], S[k].y - S[k].ny * d[k]]);
    const inner = simplify([...inside, [S[run[0]].x, S[run[0]].y]], 0.1);
    let path = "M" + outer.map(q => `${round(q[0])} ${round(q[1])}`).join("L");
    for (let k = 0; k < inner.length - 1; k++) {
        const a = inner[k];
        const b = inner[k + 1];
        path += `Q${round(a[0])} ${round(a[1])} ${round((a[0] + b[0]) / 2)} ${round((a[1] + b[1]) / 2)}`;
    }
    return path + "Z";
}

/** The part of a shape that faces one of the directions, as a crisp crescent of its own */
function crescent(S: Sample[], directions: XY[], w: number, threshold: number, power: number, seed: number): string {
    const d = depths(S, directions, w, threshold, power, seed);
    return litRuns(d)
        .map(run => crescentPath(S, d, run))
        .join("");
}

/** A shape in one colour, without light */
export const plain = (contour: Contour, fill: string) => `<path d="${outline(contour)}" fill="${fill}"/>`;

export interface PartOptions {
    base?: ToneKey;
    /** How deep light, rim and shade reach in, in units */
    light?: number;
    rim?: number;
    shade?: number;
    /** Drawn between the base and the light: patterns */
    on?: string;
}

const path = (d: string, fill: string, cls = "") =>
    d ? `<path${cls ? ` class="${cls}"` : ""} d="${d}" fill="${fill}"/>` : "";

/** One lit part. Light and rim are drawn twice, the larger ones (l2) show when the fire flares up */
export function part(contour: Contour, tone: Tone, options: PartOptions = {}): string {
    const P = points(contour);
    const S = samples(P);
    const seed = P.length + P[0].x;
    const w = (options.light ?? 5) * light.light;
    const r = (options.rim ?? 1.1) * light.rim;
    const k = (options.shade ?? 3) * light.shade;
    let drawing = path(outline(P), tone[options.base || light.base]) + (options.on || "");
    if (k) {
        drawing += path(crescent(S, light.dark, k, 0.2, 0.8, seed), light.base === "l" ? tone.m : tone.k);
    }
    if (w) {
        drawing += path(crescent(S, light.lit, w * 1.35, 0.02, 0.7, seed), tone.l, "l2");
        drawing += path(crescent(S, light.lit, w, 0.12, 0.8, seed), tone.l, "l1");
    }
    if (r) {
        drawing += path(crescent(S, light.lit, r * 1.8, 0.3, 0.8, seed + 2), tone.r, "l2");
        drawing += path(crescent(S, light.lit, r, 0.42, 0.8, seed), tone.r, "l1");
    }
    return drawing;
}

/** A joint: a group whose origin is the joint, so that it can be turned later */
export function joint(cls: string, x: number, y: number, angle: number, draw: () => string, attributes = ""): string {
    const place = `translate(${round(x)} ${round(y)})${angle ? ` rotate(${round(angle)})` : ""}`;
    return `<g transform="${place}"><g class="${cls}"${attributes}>${turned(angle, draw)}</g></g>`;
}
