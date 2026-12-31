export const clamp = (v: number, low = 0, high = 1) => Math.max(low, Math.min(high, v));

/** Slow, quick, slow: from 0 to 1 */
export function soft(v: number): number {
    const t = clamp(v);
    return t * t * (3 - 2 * t);
}

/** Arrives a little too far and comes back */
export function land(v: number): number {
    const t = clamp(v) - 1;
    return 1 + t * t * (2.3 * t + 1.3);
}

/** Rises from a to b, stays, falls from c to d */
export const hill = (t: number, a: number, b: number, c: number, d: number) =>
    soft((t - a) / (b - a)) * (1 - soft((t - c) / (d - c)));

/** The same angle between -180 and 180 degrees */
export const nearAngle = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

export const between = (a: number, b: number) => a + Math.random() * (b - a);
