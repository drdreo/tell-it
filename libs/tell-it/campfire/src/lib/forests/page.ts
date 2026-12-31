/*
 * Forests make room for the words in front of them: the moon does not hide behind a heading, an owl does not sit on it.
 * All they look at outside of the world is in this file.
 */

const first = (selector: string): HTMLElement | null => document.querySelector<HTMLElement>(selector);

/** The block with the title at the top of a screen, or the one beside the stories when they are read */
export const screenHead = (): HTMLElement | null => first(".head, .tellhead");

/** The heading that can be seen now */
export const title = (): HTMLElement | null =>
    Array.from(document.querySelectorAll<HTMLElement>("h1")).find(heading => heading.offsetWidth > 0) ?? null;

/** The free place that the camp fills */
export const campSlot = (): HTMLElement | null => first(".campslot");

/** The stories that wait to be read, in the order in which they are shown */
export const lanterns = (): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>(".lantern"));

/** One of the screens before the game */
export const isHome = (): boolean => first(".home .head") !== null;

/** The very first screen. The camp is small there */
export const asksName = (): boolean => first("#name") !== null;

export function find<T extends HTMLElement | SVGElement = HTMLElement>(parent: ParentNode, selector: string): T {
    const element = parent.querySelector<T>(selector);
    if (!element) {
        throw new Error(`The forest has no ${selector}`);
    }
    return element;
}

export function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
    const result = canvas.getContext("2d");
    if (!result) {
        throw new Error("This browser cannot draw on a canvas");
    }
    return result;
}

/** Phones keep the memory of a canvas until its size is zero. The canvas of the fire is not touched */
export function releaseCanvases(world: HTMLElement): void {
    world.querySelectorAll<HTMLCanvasElement>("#back canvas, #fore canvas").forEach(canvas => {
        canvas.width = 0;
        canvas.height = 0;
    });
}
