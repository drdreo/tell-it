/**
 * [x, y] and sometimes a third value: for soft lines 1 makes a corner, for trunks and limbs it is half of the width there.
 */
export type Point = number[];

/** Gives the next number between 0 and 1. The same start gives the same numbers, so a tree looks the same on every phone */
export type Random = () => number;

export function seededRandom(start: number): Random {
    let state = start;
    return () => {
        state = (state * 16807) % 2147483647;
        return state / 2147483647;
    };
}

/** One digit is enough in a path and keeps it short */
export const round1 = (value: number): number => Math.round(value * 10) / 10;

export const mix = (from: number, to: number, share: number): number => from + (to - from) * share;

export const clamp = (value: number, low = 0, high = 1): number => Math.max(low, Math.min(high, value));

/** Starts and ends gently. For values from 0 to 1 */
export const smoothstep = (value: number): number => value * value * (3 - 2 * value);

/** Path of a soft line through points. A point with a third value is a corner. bend: how round it gets */
export function softLine(points: Point[], close = true, bend = 0.17): string {
    const count = points.length;
    const at = (i: number) => (close ? points[(i + count) % count] : points[clamp(i, 0, count - 1)]);
    let d = `M${round1(points[0][0])} ${round1(points[0][1])}`;
    for (let i = 0; i < (close ? count : count - 1); i++) {
        const before = at(i - 1);
        const from = at(i);
        const to = at(i + 1);
        const after = at(i + 2);
        const bendFrom = from[2] ? 0 : bend;
        const bendTo = to[2] ? 0 : bend;
        const x1 = round1(from[0] + (to[0] - before[0]) * bendFrom);
        const y1 = round1(from[1] + (to[1] - before[1]) * bendFrom);
        const x2 = round1(to[0] - (after[0] - from[0]) * bendTo);
        const y2 = round1(to[1] - (after[1] - from[1]) * bendTo);
        d += `C${x1} ${y1} ${x2} ${y2} ${round1(to[0])} ${round1(to[1])}`;
    }
    return d + (close ? "Z" : "");
}
