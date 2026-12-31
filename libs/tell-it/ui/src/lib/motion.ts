export function wantsStillness(): boolean {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
