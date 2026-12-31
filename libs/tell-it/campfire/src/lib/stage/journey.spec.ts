import { PlaceKey } from "../stage.types";
import { ForestFile, Journey } from "./journey";
import { Lifetime } from "./lifetime";
import { fakeBrowser } from "./testing";

/** Lets the chunks arrive when the test says so */
class SlowNetwork {
    readonly asked: PlaceKey[] = [];
    private readonly answers = new Map<PlaceKey, { resolve(file: ForestFile): void; reject(error: Error): void }>();

    readonly load = (place: PlaceKey) =>
        new Promise<ForestFile>((resolve, reject) => {
            this.asked.push(place);
            this.answers.set(place, { resolve, reject });
        });

    async deliver(place: PlaceKey): Promise<void> {
        this.answers.get(place)?.resolve({ styles: place } as ForestFile);
        await settled();
    }

    async lose(place: PlaceKey): Promise<void> {
        this.answers.get(place)?.reject(new Error("offline"));
        await settled();
    }
}

const settled = async () => {
    for (let i = 0; i < 4; i++) {
        await Promise.resolve();
    }
};

describe("the way to another forest", () => {
    let network: SlowNetwork;
    let lifetime: Lifetime;
    let journey: Journey;
    let shown: PlaceKey[];
    let isDark: boolean;

    beforeEach(() => {
        jest.useFakeTimers();
        fakeBrowser();
        network = new SlowNetwork();
        lifetime = new Lifetime();
        shown = [];
        isDark = true;
        journey = new Journey(
            network.load,
            { setDark: dark => (isDark = dark), show: place => shown.push(place) },
            lifetime
        );
    });

    afterEach(() => {
        lifetime.end();
        jest.useRealTimers();
    });

    const arriveAt = async (place: PlaceKey) => {
        journey.travel(place);
        await network.deliver(place);
        jest.advanceTimersByTime(400);
    };

    it("shows the first forest as soon as it is there", async () => {
        journey.travel("lake");
        expect(isDark).toBe(true);
        await network.deliver("lake");
        expect(shown).toEqual(["lake"]);
        expect(isDark).toBe(false);
    });

    it("gets dark only when the next forest is loaded", async () => {
        await arriveAt("lake");
        journey.travel("ocean");
        jest.advanceTimersByTime(1_000);
        expect(isDark).toBe(false);
        await network.deliver("ocean");
        expect(isDark).toBe(true);
        expect(shown).toEqual(["lake"]);
        jest.advanceTimersByTime(400);
        expect(shown).toEqual(["lake", "ocean"]);
        expect(isDark).toBe(false);
    });

    it("goes to the last one when somebody changes their mind quickly", async () => {
        await arriveAt("lake");
        journey.travel("ocean");
        journey.travel("jungle");
        journey.travel("astra");
        await network.deliver("astra");
        await network.deliver("ocean");
        await network.deliver("jungle");
        jest.advanceTimersByTime(1_000);
        expect(shown).toEqual(["lake", "astra"]);
    });

    it("stays when somebody turns back on the way", async () => {
        await arriveAt("lake");
        journey.travel("ocean");
        await network.deliver("ocean");
        expect(isDark).toBe(true);
        journey.travel("lake");
        jest.advanceTimersByTime(1_000);
        expect(shown).toEqual(["lake"]);
        expect(isDark).toBe(false);
    });

    it("is not dark while it waits for a slow forest after another change of mind", async () => {
        await arriveAt("lake");
        journey.travel("ocean");
        await network.deliver("ocean");
        journey.travel("jungle");
        jest.advanceTimersByTime(1_000);
        expect(isDark).toBe(false);
        expect(shown).toEqual(["lake"]);
    });

    it("does not load a forest twice while it is on its way", () => {
        journey.travel("lake");
        journey.travel("lake");
        expect(network.asked).toEqual(["lake"]);
    });

    it("keeps the present forest when the next one cannot be loaded and tries again on the next call", async () => {
        await arriveAt("lake");
        journey.travel("ocean");
        await network.lose("ocean");
        expect(shown).toEqual(["lake"]);
        expect(isDark).toBe(false);
        await arriveAt("ocean");
        expect(shown).toEqual(["lake", "ocean"]);
    });

    it("tries again by itself when the connection is back", async () => {
        journey.travel("lake");
        await network.lose("lake");
        window.dispatchEvent(new Event("online"));
        await network.deliver("lake");
        expect(shown).toEqual(["lake"]);
    });

    it("gives up after a few tries", async () => {
        journey.travel("lake");
        for (let i = 0; i < 6; i++) {
            await network.lose("lake");
            jest.advanceTimersByTime(60_000);
        }
        expect(network.asked).toHaveLength(4);
        expect(jest.getTimerCount()).toBe(0);
    });

    it("shows nothing that arrives after the end", async () => {
        journey.travel("lake");
        lifetime.end();
        await network.deliver("lake");
        expect(shown).toEqual([]);
        expect(jest.getTimerCount()).toBe(0);
    });
});
