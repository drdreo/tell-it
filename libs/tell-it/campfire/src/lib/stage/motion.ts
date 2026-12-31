const REDUCED = "(prefers-reduced-motion: reduce)";

export const reducedMotion = () => matchMedia(REDUCED);

/** Reduced motion: every picture stands still */
export const isStill = () => reducedMotion().matches;

/** Slow, quick, slow: from 0 to 1 */
export const soft = (t: number) => t * t * (3 - 2 * t);
