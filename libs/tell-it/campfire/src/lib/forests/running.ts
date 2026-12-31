/** Everything a forest starts goes through this, so that one call ends it when somebody travels on */
export interface Running {
    later(run: () => void, ms?: number): number;
    every(run: () => void, ms: number): number;
    animate(
        element: Element,
        keyframes: Keyframe[] | PropertyIndexedKeyframes,
        options?: number | KeyframeAnimationOptions
    ): Animation;
    listen(target: EventTarget, type: string, listener: () => void): void;
    /** Ends all of it. Afterwards new things may be started */
    stop(): void;
}

export function createRunning(): Running {
    const timeouts = new Set<number>();
    const intervals = new Set<number>();
    const animations = new Set<Animation>();
    const listeners = new Set<() => void>();
    return {
        later(run, ms = 0) {
            const id = window.setTimeout(() => {
                timeouts.delete(id);
                run();
            }, ms);
            timeouts.add(id);
            return id;
        },
        every(run, ms) {
            const id = window.setInterval(run, ms);
            intervals.add(id);
            return id;
        },
        animate(element, keyframes, options) {
            const animation = element.animate(keyframes, options);
            animations.add(animation);
            animation.addEventListener("finish", () => animations.delete(animation));
            return animation;
        },
        listen(target, type, listener) {
            target.addEventListener(type, listener);
            listeners.add(() => target.removeEventListener(type, listener));
        },
        stop() {
            timeouts.forEach(id => clearTimeout(id));
            intervals.forEach(id => clearInterval(id));
            animations.forEach(animation => animation.cancel());
            listeners.forEach(remove => remove());
            [timeouts, intervals, animations, listeners].forEach(all => all.clear());
        }
    };
}
