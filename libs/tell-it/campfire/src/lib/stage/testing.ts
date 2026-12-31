/** What the test environment lacks and the stage needs. Only for tests */
export function fakeBrowser(options: { reducedMotion?: boolean } = {}): void {
    const query = Object.assign(new EventTarget(), { matches: options.reducedMotion ?? false });
    Object.assign(window, {
        matchMedia: () => query,
        ResizeObserver: class {
            observe = () => undefined;
            disconnect = () => undefined;
        }
    });
    HTMLCanvasElement.prototype.getContext = () => null;
    Element.prototype.animate = (() => ({})) as never;
}
