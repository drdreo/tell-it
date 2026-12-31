/** One decimal is enough for a drawing */
export const round = (v: number) => +v.toFixed(1);

export const DEGREE = Math.PI / 180;

/** A point of a contour. hard: a corner. off: takes no light, because it is hidden in a joint */
export interface ContourPoint {
    x: number;
    y: number;
    hard?: boolean;
    off?: boolean;
}

/** "x y, x y!, x y~": a contour. ! is a corner, ~ takes no light */
export type Contour = string | ContourPoint[];

export type XY = [number, number];

/** A piece of a contour: start, two control points, end */
type Curve = [ContourPoint, XY, XY, ContourPoint];

/** A place on a contour: where it is, how much light it takes, which way is out, how thick the shape is there */
export interface Sample {
    x: number;
    y: number;
    light: number;
    nx: number;
    ny: number;
    thickness: number;
}

export const points = (contour: Contour): ContourPoint[] =>
    typeof contour !== "string"
        ? contour
        : contour.split(",").map(point => {
              const [x, y] = point.trim().split(/\s+/);
              return { x: +x, y: parseFloat(y), hard: point.includes("!"), off: point.includes("~") };
          });

/** The direction of the contour at each point, null at corners */
function tangents(P: ContourPoint[]): (XY | null)[] {
    const n = P.length;
    return P.map((p, i) => {
        if (p.hard) {
            return null;
        }
        const a = P[(i + n - 1) % n];
        const b = P[(i + 1) % n];
        const la = Math.hypot(p.x - a.x, p.y - a.y) || 1;
        const lb = Math.hypot(b.x - p.x, b.y - p.y) || 1;
        const tx = ((p.x - a.x) / la) * lb + ((b.x - p.x) / lb) * la;
        const ty = ((p.y - a.y) / la) * lb + ((b.y - p.y) / lb) * la;
        const l = Math.hypot(tx, ty) || 1;
        return [tx / l, ty / l];
    });
}

function beziers(P: ContourPoint[]): Curve[] {
    const T = tangents(P);
    return P.map((p, i) => {
        const j = (i + 1) % P.length;
        const q = P[j];
        const l = Math.hypot(q.x - p.x, q.y - p.y) * 0.36;
        const straight: XY = [(q.x - p.x) / (l / 0.36 || 1), (q.y - p.y) / (l / 0.36 || 1)];
        const u = T[i] || straight;
        const w = T[j] || straight;
        return [p, [p.x + u[0] * l, p.y + u[1] * l], [q.x - w[0] * l, q.y - w[1] * l], q];
    });
}

export function outline(contour: Contour): string {
    const curves = beziers(points(contour));
    const start = curves[0][0];
    return (
        `M${round(start.x)} ${round(start.y)}` +
        curves
            .map(
                ([, a, b, end]) =>
                    `C${round(a[0])} ${round(a[1])} ${round(b[0])} ${round(b[1])} ${round(end.x)} ${round(end.y)}`
            )
            .join("") +
        "Z"
    );
}

function walk(P: ContourPoint[]): Sample[] {
    const found: Sample[] = [];
    beziers(P).forEach(([p, a, b, q]) => {
        const m = Math.max(3, Math.min(9, Math.round(Math.hypot(q.x - p.x, q.y - p.y) / 2.2)));
        for (let i = 0; i < m; i++) {
            const t = i / m;
            const u = 1 - t;
            found.push({
                x: u * u * u * p.x + 3 * u * u * t * a[0] + 3 * u * t * t * b[0] + t * t * t * q.x,
                y: u * u * u * p.y + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t * t * t * q.y,
                light: (p.off ? 0 : u) + (q.off ? 0 : t),
                nx: 0,
                ny: 0,
                thickness: 99
            });
        }
    });
    return found;
}

function findNormals(S: Sample[]): void {
    const n = S.length;
    let area = 0;
    S.forEach((p, i) => {
        const q = S[(i + 1) % n];
        area += p.x * q.y - q.x * p.y;
    });
    const o = area > 0 ? 1 : -1;
    S.forEach((p, i) => {
        const a = S[(i + n - 1) % n];
        const b = S[(i + 1) % n];
        const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        p.nx = (o * (b.y - a.y)) / l;
        p.ny = (-o * (b.x - a.x)) / l;
    });
}

/** From p straight into the shape: how far is the other side? */
function thicknessAt(p: Sample, S: Sample[]): number {
    let nearest = 99;
    S.forEach((a, i) => {
        const b = S[(i + 1) % S.length];
        const ex = b.x - a.x;
        const ey = b.y - a.y;
        const den = -p.nx * ey + p.ny * ex;
        if (Math.abs(den) < 1e-6) {
            return;
        }
        const t = (((a.x - p.x) * ey - (a.y - p.y) * ex) / -den) * -1;
        const s = (-p.nx * (a.y - p.y) + p.ny * (a.x - p.x)) / den;
        if (s >= 0 && s <= 1 && t > 0.3 && t < nearest) {
            nearest = t;
        }
    });
    return nearest;
}

export function samples(P: ContourPoint[]): Sample[] {
    const S = walk(P);
    findNormals(S);
    S.forEach(p => (p.thickness = thicknessAt(p, S)));
    return S;
}

/** Leaves out points that are closer than the tolerance to the line between their neighbours */
export function simplify(p: XY[], tolerance: number): XY[] {
    if (p.length < 3) {
        return p;
    }
    const [a, b] = [p[0], p[p.length - 1]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let far = 0;
    let at = 0;
    p.forEach((q, i) => {
        const e = Math.abs((q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0])) / l;
        if (e > far) {
            far = e;
            at = i;
        }
    });
    return far < tolerance
        ? [a, b]
        : [...simplify(p.slice(0, at + 1), tolerance).slice(0, -1), ...simplify(p.slice(at), tolerance)];
}
