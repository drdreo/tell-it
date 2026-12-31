import { clamp, mix } from "./numbers";
import { Point } from "./shapes";

/** The ground around the fire, in camp units */

const FIRE: Point = [180, 205];
/** The back and the front of it, and how large a fox is there */
const GROUND = { back: 110, front: 180 };
const SIZE = { back: 0.58, front: 0.72 };

/** Where the fox usually walks: behind the people at the sides */
export const PATH = 172;
/** Where it likes to sit or sleep */
export const SPOTS: Point[] = [
    [121, 173],
    [240, 172],
    [-70, 180],
    [430, 178]
];

export const isFireAhead = (x: number, face: number) => (FIRE[0] - x) * face > 0;

export const sizeAt = (y: number) => mix(SIZE.back, SIZE.front, (y - GROUND.back) / (GROUND.front - GROUND.back));

/** x and y: the direction to the fire. strength: how bright it is there */
export interface FireLight {
    x: number;
    y: number;
    strength: number;
}

export function lightAt(x: number, flick: number): FireLight {
    const dx = FIRE[0] - x;
    const k = clamp(dx / 60, -1, 1);
    const y = 0.3 + 0.5 * (1 - Math.abs(k));
    const l = Math.hypot(k, y);
    return { x: k / l, y: y / l, strength: clamp(1.25 - Math.abs(dx) / 260, 0.45, 1) * (1 + flick * 0.22) };
}
