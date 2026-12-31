/** Timers, animation frames and listeners of the stage. When it ends, all of them are gone */
export class Lifetime {
    private readonly listeners = new AbortController();
    private readonly timers = new Set<number>();
    private readonly frames = new Set<{ id: number }>();
    private readonly endings = new Set<() => void>();
    private ended = false;

    after(ms: number, run: () => void): number {
        const id = window.setTimeout(() => {
            this.timers.delete(id);
            run();
        }, ms);
        this.timers.add(id);
        return id;
    }

    cancel(timer: number): void {
        clearTimeout(timer);
        this.timers.delete(timer);
    }

    /** Calls it now and before every picture until it returns false. Returns how to stop it before that */
    animate(step: (now: number) => boolean): () => void {
        const frame = { id: 0 };
        let isStopped = this.ended;
        const next = (now: number) => {
            this.frames.delete(frame);
            if (!isStopped && step(now) && !isStopped && !this.ended) {
                frame.id = requestAnimationFrame(next);
                this.frames.add(frame);
            }
        };
        next(performance.now());
        return () => {
            isStopped = true;
            cancelAnimationFrame(frame.id);
            this.frames.delete(frame);
        };
    }

    listen(target: EventTarget, type: string, run: (event: Event) => void): void {
        target.addEventListener(type, run, { signal: this.listeners.signal, passive: true });
    }

    /** Returns how to forget it */
    atEnd(run: () => void): () => void {
        this.endings.add(run);
        return () => this.endings.delete(run);
    }

    get isOver(): boolean {
        return this.ended;
    }

    end(): void {
        this.ended = true;
        this.listeners.abort();
        this.timers.forEach(id => clearTimeout(id));
        this.timers.clear();
        this.frames.forEach(({ id }) => cancelAnimationFrame(id));
        this.frames.clear();
        this.endings.forEach(run => run());
        this.endings.clear();
    }
}
