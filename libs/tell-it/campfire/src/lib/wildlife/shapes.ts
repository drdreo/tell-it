import { CIRCLE, clamp } from "./numbers";

export type Point = [x: number, y: number];
/** sharp: a corner instead of a curve */
export type ShapePoint = [x: number, y: number, sharp?: 1];
export type Placing = (x: number, y: number) => Point;

/** A closed curve through points */
export function shape(points: ShapePoint[], place: Placing): Path2D {
    const path = new Path2D();
    const p = points.map(([x, y, sharp]) => ({ at: place(x, y), bend: sharp ? 0 : 0.17 }));
    const n = p.length;
    path.moveTo(...p[0].at);
    for (let i = 0; i < n; i++) {
        const a = p[(i + n - 1) % n].at;
        const { at: b, bend: out } = p[i];
        const { at: c, bend: into } = p[(i + 1) % n];
        const d = p[(i + 2) % n].at;
        path.bezierCurveTo(
            b[0] + (c[0] - a[0]) * out,
            b[1] + (c[1] - a[1]) * out,
            c[0] - (d[0] - b[0]) * into,
            c[1] - (d[1] - b[1]) * into,
            c[0],
            c[1]
        );
    }
    path.closePath();
    return path;
}

/** Straight lines through points */
export function polygon(points: Point[]): Path2D {
    const path = new Path2D();
    points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
    return path;
}

/** A bone with flesh: tapered from r1 to r2 */
export function bone(path: Path2D, x1: number, y1: number, r1: number, x2: number, y2: number, r2: number): void {
    const l = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = -(y2 - y1) / l;
    const ny = (x2 - x1) / l;
    path.moveTo(x1 + r1, y1);
    path.arc(x1, y1, r1, 0, CIRCLE);
    path.moveTo(x2 + r2, y2);
    path.arc(x2, y2, r2, 0, CIRCLE);
    path.moveTo(x1 - nx * r1, y1 - ny * r1);
    path.lineTo(x2 - nx * r2, y2 - ny * r2);
    path.lineTo(x2 + nx * r2, y2 + ny * r2);
    path.lineTo(x1 + nx * r1, y1 + ny * r1);
    path.closePath();
}

/** Where the joint of two bones between a and b is. side says to which side it bends */
export function jointBetween([ax, ay]: Point, [bx, by]: Point, upper: number, lower: number, side: number): Point {
    const dx = bx - ax;
    const dy = by - ay;
    let l1 = upper;
    let l2 = lower;
    let d = Math.hypot(dx, dy) || 0.01;
    const full = (l1 + l2) * 0.995;
    if (d > full) {
        const k = d / full;
        l1 *= k;
        l2 *= k;
    }
    d = Math.max(d, Math.abs(l1 - l2) + 0.5);
    const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const a = Math.atan2(dy, dx) + side * Math.acos(c);
    return [ax + Math.cos(a) * l1, ay + Math.sin(a) * l1];
}

/** A round slice of a body part. height: when it is not a circle */
export interface Slice {
    x: number;
    y: number;
    width: number;
    height: number;
}

/** Slices, joined to one shape */
export function chain(slices: Slice[], path = new Path2D()): Path2D {
    slices.forEach((q, i) => {
        path.moveTo(q.x + q.width, q.y);
        path.ellipse(q.x, q.y, q.width, q.height, 0, 0, CIRCLE);
        const o = slices[i - 1];
        if (o && Math.hypot(q.x - o.x, q.y - o.y) > 0.8) {
            const r1 = (o.width + o.height) / 2;
            const r2 = (q.width + q.height) / 2;
            bone(path, o.x, o.y, r1 * 0.985, q.x, q.y, r2 * 0.985);
        }
    });
    return path;
}

/** More slices in between, on a curve through all of them */
export function smooth(slices: Slice[]): Slice[] {
    const fine: Slice[] = [];
    for (let i = 0; i < slices.length - 1; i++) {
        const a = slices[Math.max(0, i - 1)];
        const c = slices[i];
        const d = slices[i + 1];
        const e = slices[Math.min(slices.length - 1, i + 2)];
        for (let j = 0; j < 4; j++) {
            const t = j / 4;
            const on = (k: keyof Slice) =>
                0.5 *
                (2 * c[k] +
                    (d[k] - a[k]) * t +
                    (2 * a[k] - 5 * c[k] + 4 * d[k] - e[k]) * t * t +
                    (3 * c[k] - a[k] - 3 * d[k] + e[k]) * t * t * t);
            fine.push({ x: on("x"), y: on("y"), width: on("width"), height: on("height") });
        }
    }
    fine.push(slices[slices.length - 1]);
    return fine;
}

/** A slice that is a circle */
export const round = (x: number, y: number, radius: number): Slice => ({ x, y, width: radius, height: radius });
