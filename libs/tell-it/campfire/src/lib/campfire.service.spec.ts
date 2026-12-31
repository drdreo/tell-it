import { CampfireService } from "./campfire.service";
import { CampPerson, CampPicture } from "./stage.types";
import { ForestFile } from "./stage/journey";
import { fakeBrowser } from "./stage/testing";

const mockLeave = jest.fn();
const mockFile: ForestFile = {
    styles: ".forest {}",
    createForest: kit => ({
        name: "Test forest",
        times: ["day", "dusk", "night", "eerie", "stars"].map(key => ({ key, name: key })),
        back: () => `<div class="layer" data-f="0.5"></div>`,
        floor: () => "",
        moments: { owl: { ms: 100, run: () => undefined } },
        leave: () => mockLeave(kit.people?.().length)
    })
};
jest.mock("./stage/forest-files", () => ({ loadForest: () => Promise.resolve(mockFile) }));
jest.mock("./wildlife/wildlife", () => ({
    Wildlife: class {
        step = jest.fn();
        sitStill = jest.fn();
        startle = jest.fn();
        remove = jest.fn();
    }
}));

const person = (id: string, more: Partial<CampPerson> = {}): CampPerson => ({
    id,
    name: id,
    look: 1,
    letter: id[0],
    pose: "",
    text: "",
    away: false,
    me: false,
    ...more
});
const picture = (...people: CampPerson[]): CampPicture => ({ people, fire: 0.8, tags: true });

const PAGE = { left: 16, top: 200, width: 300, height: 200 } as DOMRect;

/** With fake timers: lets the time go by, and everything that waits for a promise on the way */
async function pass(ms: number): Promise<void> {
    for (let gone = 0; gone <= ms; gone += 20) {
        jest.advanceTimersByTime(20);
        await Promise.resolve();
    }
}

describe("CampfireService", () => {
    let service: CampfireService;
    let host: HTMLElement;

    beforeEach(() => {
        jest.useFakeTimers();
        fakeBrowser();
        mockLeave.mockClear();
        host = document.createElement("div");
        document.body.append(host);
        service = new CampfireService();
    });

    afterEach(() => {
        service.destroy();
        host.remove();
        jest.useRealTimers();
    });

    const find = (selector: string) => host.querySelector<HTMLElement>(selector);
    const all = (selector: string) => Array.from(host.querySelectorAll<HTMLElement>(selector));
    const flush = () => pass(1_000);

    it("shows what was asked for before it was on the page", async () => {
        service.travel("ocean");
        service.setView("sky");
        service.setProgress(8, false);
        service.draw(picture(person("anna", { me: true }), person("ben")));
        service.drawPlanes({ anna: 1, ben: 2 });
        service.mount(host);
        await flush();

        expect(find("#world")?.dataset).toMatchObject({ scene: "ocean", view: "sky", time: "night", mood: "calm" });
        expect(find("#world")?.classList).not.toContain("away");
        expect(all(".person")).toHaveLength(2);
        expect(all(".plane")).toHaveLength(3);
    });

    it("is the same after it was taken off the page and put back", async () => {
        service.mount(host);
        service.travel("lake");
        service.draw(picture(person("anna", { me: true })));
        await flush();
        service.destroy();
        expect(host.childElementCount).toBe(0);
        service.mount(host);
        await flush();
        expect(all("#world")).toHaveLength(1);
        expect(find("#world")?.dataset["scene"]).toBe("lake");
        expect(all(".person")).toHaveLength(1);
    });

    it("shows names and texts as they are written, never as HTML", () => {
        service.mount(host);
        const evil = `<img src=x onerror="alert(1)">`;
        service.draw(picture(person("a", { me: true }), person("b", { name: evil, letter: "<", text: evil })));
        expect(host.querySelector("img")).toBeNull();
        const tag = all(".person")[1].querySelector(".tag");
        expect(tag?.querySelector("b")?.textContent).toBe(evil);
        expect(tag?.querySelector("span")?.textContent).toBe(evil);
    });

    it("keeps the name tags apart when many sit at the fire", () => {
        const people = (count: number) =>
            Array.from({ length: count }, (_, i) => person(`p${i}`, { me: i === 0, name: `P${i}` }));
        const above = () => all(".person.up b").map(name => name.textContent);
        service.mount(host);
        service.draw(picture(...people(6)));
        expect(find("#camp")?.classList).not.toContain("crowd");
        expect(above()).toEqual(["P2", "P3", "P4"]);
        service.draw(picture(...people(8)));
        expect(find("#camp")?.classList).toContain("crowd");
        expect(above()).toEqual(["P2", "P3", "P4", "P5", "P6"]);
        service.draw(picture(...people(9)));
        expect(find("#camp")?.classList).toContain("many");
    });

    it("folds a page with any text in it", async () => {
        service.mount(host);
        service.draw(picture(person("a", { me: true })));
        const landed = jest.fn();
        void service.foldPage("<b>Once</b>", PAGE).then(landed);
        expect(document.querySelector(".folding p")?.textContent).toBe("<b>Once</b>");

        service.drawPlanes({ a: 1 });
        expect(all(".plane")).toHaveLength(0);
        await pass(1_100);
        expect(landed).toHaveBeenCalled();
        expect(all(".plane")).toHaveLength(1);
        expect(document.querySelector(".folding")).toBeNull();
    });

    it("lets people come, change and go", async () => {
        service.mount(host);
        service.draw(picture(person("a", { me: true }), person("b", { pose: "write" })));
        const [, ben] = all(".person");
        const drawing = ben.querySelector("svg");
        expect(drawing?.getAttribute("class")).toBe("fig write");

        service.draw(picture(person("a", { me: true }), person("b", { pose: "yes", away: true })));
        expect(ben.querySelector("svg")).toBe(drawing);
        expect(drawing?.getAttribute("class")).toBe("fig away");
        expect(ben.classList).toContain("away");

        service.draw(picture(person("a", { me: true })));
        expect(ben.classList).toContain("coming");
        await flush();
        expect(all(".person")).toHaveLength(1);
    });

    it("tells the forest about the others only", async () => {
        service.travel("lake");
        service.mount(host);
        service.draw(picture(person("a", { me: true }), person("b"), person("c")));
        await flush();
        service.destroy();
        expect(mockLeave).toHaveBeenCalledWith(2);
    });

    it("rests while somebody writes and goes on afterwards", async () => {
        service.travel("lake");
        service.mount(host);
        service.draw(picture(person("a", { me: true })));
        await flush();
        service.burn(0);
        await flush();
        expect(find("#world")?.classList).toContain("calm");
        const requested = jest.spyOn(window, "requestAnimationFrame");
        await flush();
        expect(requested).not.toHaveBeenCalled();
        service.burn(1);
        await flush();
        expect(requested).toHaveBeenCalled();
        requested.mockRestore();
    });

    it("moves nothing with reduced motion", async () => {
        fakeBrowser({ reducedMotion: true });
        service.travel("lake");
        service.mount(host);
        service.draw(picture(person("a", { me: true }), person("b")));
        service.drawPlanes({ a: 1 });
        await flush();
        const before = all(".person .fig, .plane").map(element => element.outerHTML);
        await service.foldPage("Once", PAGE);
        await flush();
        expect(all(".person .fig, .plane").map(element => element.outerHTML)).toEqual(before);
    });

    it("leaves no timer, frame or listener behind", async () => {
        const added = jest.spyOn(window, "addEventListener");
        service.travel("lake");
        service.mount(host);
        service.draw(picture(person("a", { me: true }), person("b", { pose: "write" }), person("c")));
        service.drawPlanes({ a: 1 });
        await flush();
        service.drawPlanes({ b: 1 });
        service.draw(picture(person("a", { me: true }), person("b")));
        const landed = jest.fn();
        void service.foldPage("Once", PAGE).then(landed);
        await pass(100);
        expect(jest.getTimerCount()).toBeGreaterThan(0);

        service.destroy();
        expect(jest.getTimerCount()).toBe(0);
        await pass(20);
        expect(jest.getTimerCount()).toBe(0);
        expect(landed).toHaveBeenCalled();
        expect(document.querySelector(".folding")).toBeNull();
        const signals = added.mock.calls.map(([, , options]) => (options as AddEventListenerOptions)?.signal);
        expect(signals.length).toBeGreaterThan(0);
        expect(signals.every(signal => signal?.aborted)).toBe(true);
        added.mockRestore();
    });

    it("can be used without being on the page", async () => {
        service.stir();
        service.pulse("a");
        service.destroy();
        await expect(service.foldPage("Once", PAGE)).resolves.toBeUndefined();
        expect(service.seatSide(1, 4)).toBe("R");
    });
});
