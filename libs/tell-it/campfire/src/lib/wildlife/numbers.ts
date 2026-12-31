export const CIRCLE = Math.PI * 2;
export const DEGREE = Math.PI / 180;
/** How much a step towards us moves things down on the screen */
export const DEPTH = 0.22;

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, low = 0, high = 1) => Math.max(low, Math.min(high, v));
export const ease = (t: number) => t * t * (3 - 2 * t);
/** 0 before a, 1 after b, soft in between */
export const ramp = (a: number, b: number, v: number) => ease(clamp((v - a) / (b - a)));
export const between = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
