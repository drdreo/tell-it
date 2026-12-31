import { seededRandom } from "./drawing";
import { CreateForest, Forest, ForestKit } from "./forest.types";
import * as astra from "./astra";
import * as jungle from "./jungle";
import * as lake from "./lake";
import * as mountain from "./mountain";
import * as ocean from "./ocean";
import * as oldwood from "./oldwood";

const forests: [string, { createForest: CreateForest; styles: string }][] = [
    ["lake", lake],
    ["ocean", ocean],
    ["oldwood", oldwood],
    ["jungle", jungle],
    ["mountain", mountain],
    ["astra", astra]
];

/** jsdom draws nothing: every method of this canvas does nothing and every value can be set */
function drawing(this: HTMLCanvasElement): CanvasRenderingContext2D {
    return new Proxy({ canvas: this } as Record<string | symbol, unknown>, {
        get: (values, name) => (name in values ? values[name] : () => undefined)
    }) as unknown as CanvasRenderingContext2D;
}

let animations: { playState: string }[] = [];
let listeners = 0;
let observers = 0;

function fakeAnimation(): Animation {
    const target = new EventTarget();
    const animation = Object.assign(target, {
        playState: "running",
        currentTime: 0,
        onfinish: null,
        finished: new Promise(() => undefined),
        cancel: () => (animation.playState = "idle"),
        finish: () => (animation.playState = "finished"),
        play: () => undefined,
        pause: () => undefined
    });
    animations.push(animation);
    return animation as unknown as Animation;
}

class FakeObserver {
    observe() {
        observers++;
    }
    disconnect() {
        observers--;
    }
}

const running = () => ({
    timers: jest.getTimerCount(),
    listeners,
    observers,
    animations: animations.filter(animation => animation.playState === "running").length
});
const nothing = { timers: 0, listeners: 0, observers: 0, animations: 0 };

function createStage(createForest: CreateForest) {
    document.body.innerHTML = `<div id="world"><div id="back"></div><div id="camp"><div id="floor"></div></div><div id="fore"></div></div>`;
    const get = (id: string) => document.getElementById(id) as HTMLElement;
    const world = get("world");
    const kit: ForestKit = {
        world,
        camp: get("camp"),
        cam: { x: 10, y: 200, s: 1, h: 300 },
        fire: { speed: 1, heat: 0.8, want: 0.8, t: 3, flick: 1 },
        still: () => false,
        people: () => [{ x: 80, y: 200, s: 1 }],
        rebuild: () => undefined,
        gust: () => undefined
    };
    const forest = createForest(kit);
    const arrive = () => {
        world.dataset["view"] = "camp";
        world.dataset["time"] = forest.times[0].key;
        get("back").innerHTML = forest.back();
        get("floor").innerHTML = forest.floor();
        get("fore").innerHTML = forest.fore?.() ?? "";
        forest.enter?.(world);
        forest.time?.(0, true);
    };
    return { world, forest, arrive };
}

const draw = (forest: Forest) => [forest.back(), forest.floor(), forest.fore?.() ?? ""];

describe.each(forests)("forest %s", (key, { createForest, styles }) => {
    beforeEach(() => {
        animations = [];
        listeners = 0;
        observers = 0;
        jest.useFakeTimers();
        jest.spyOn(Math, "random").mockImplementation(seededRandom(7));
        jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(drawing as never);
        const add = window.addEventListener.bind(window);
        const remove = window.removeEventListener.bind(window);
        jest.spyOn(window, "addEventListener").mockImplementation((...args: Parameters<typeof add>) => {
            listeners++;
            add(...args);
        });
        jest.spyOn(window, "removeEventListener").mockImplementation((...args: Parameters<typeof remove>) => {
            listeners--;
            remove(...args);
        });
        Object.assign(Element.prototype, { animate: fakeAnimation, getAnimations: () => [] });
        Object.assign(globalThis, {
            MutationObserver: FakeObserver,
            ResizeObserver: FakeObserver,
            Path2D: class {},
            matchMedia: () => ({
                matches: false,
                addEventListener: () => listeners++,
                removeEventListener: () => listeners--
            })
        });
    });

    afterEach(() => {
        jest.restoreAllMocks();
        jest.useRealTimers();
    });

    it("draws itself", () => {
        const { forest } = createStage(createForest);
        const [back, floor] = draw(forest);
        expect(forest.name).toBeTruthy();
        expect(back).toContain(`class="layer`);
        expect(floor).toContain("<svg");
        expect(draw(forest).join("")).not.toMatch(/NaN|undefined|\[object/);
    });

    it("only styles its own world", () => {
        const rules =
            styles
                .replace(/\/\*[\s\S]*?\*\//g, "")
                .replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, "")
                .match(/^\s*[^\s@}][^{};]*(?=\{)/gm) ?? [];
        expect(rules.length).toBeGreaterThan(5);
        rules.forEach(rule => expect(rule).toContain(`[data-scene="${key}"]`));
    });

    it("has an evening of at least four times, and moments that know them", () => {
        const { forest } = createStage(createForest);
        const keys = forest.times.map(time => time.key);
        expect(new Set(keys).size).toBe(keys.length);
        expect(keys.length).toBeGreaterThanOrEqual(4);
        const moments = Object.values(forest.moments);
        expect(moments.length).toBeGreaterThan(0);
        moments.forEach(moment => {
            expect(moment.ms).toBeGreaterThan(0);
            expect(keys).toEqual(expect.arrayContaining(moment.times ?? []));
        });
    });

    it("can be made twice without sharing anything", () => {
        const alone = createStage(createForest);
        const expected = draw(alone.forest);
        const other = createStage(createForest);
        other.arrive();
        other.forest.time?.(3, false);
        other.forest.frame?.(0.05, 4);
        const second = createStage(createForest);
        jest.spyOn(Math, "random").mockImplementation(seededRandom(7));
        expect(draw(second.forest)).toEqual(expected);
        other.forest.leave?.();
    });

    it("leaves nothing behind and can be entered again", () => {
        const { world, forest, arrive } = createStage(createForest);
        const styleBefore = world.getAttribute("style");
        arrive();
        const first = running();

        forest.times.forEach((time, i) => {
            world.dataset["time"] = time.key;
            forest.time?.(i, false);
            Object.values(forest.moments)
                .filter(moment => !moment.times || moment.times.includes(time.key))
                .forEach(moment => {
                    moment.run(world);
                    jest.advanceTimersByTime(moment.ms / 3);
                    forest.frame?.(0.05, 5 + i);
                });
        });
        forest.leave?.();
        expect(running()).toEqual(nothing);
        expect(world.getAttribute("style") || null).toBe(styleBefore);

        arrive();
        expect(running()).toEqual(first);
        forest.leave?.();
        forest.leave?.();
        expect(running()).toEqual(nothing);
    });
});
