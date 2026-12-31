import { CampFit } from "../stage.types";
import { Free, placeCamp } from "./camera";

const PHONE = { width: 390, height: 844 };
const free = (fit: CampFit, height: number, width = 358, top = 120): Free => ({ left: 16, top, width, height, fit });

describe("where the camp is on the screen", () => {
    it("fills the width of a phone and stays in the middle of the free place", () => {
        const { x, y, scale, tiny } = placeCamp(free("all", 460), PHONE);
        expect(scale).toBeCloseTo(390 / 352);
        expect(x + 180 * scale).toBeCloseTo(195);
        expect(y + ((64 + 388) / 2) * scale).toBeCloseTo(120 + 230 - 14 * scale);
        expect(tiny).toBe(false);
    });

    it("leaves room for name tags, more below where the own one hangs lower", () => {
        const { y, scale } = placeCamp(free("all", 330), PHONE);
        expect(y + 64 * scale - 120).toBeCloseTo(28);
        expect(120 + 330 - (y + 388 * scale)).toBeCloseTo(56);
    });

    it("shows only the names when there is very little room", () => {
        const { tiny, y, scale } = placeCamp(free("all", 250), PHONE);
        expect(tiny).toBe(true);
        expect(y + 64 * scale - 120).toBeCloseTo(27);
    });

    it("needs no room for tags when only the friends are shown", () => {
        const { y, scale } = placeCamp(free("friends", 200, 390, 0), PHONE);
        expect(y + 58 * scale).toBeCloseTo(0);
        expect(y + 292 * scale).toBeCloseTo(200);
    });

    it("lets only the heads look in from below while the stories are read", () => {
        const { y, scale } = placeCamp(free("low", 144), PHONE);
        expect(scale).toBeCloseTo(844 / 860);
        expect(y + 252 * scale).toBeCloseTo(844 - 104);
    });

    it("does not grow without end on a large screen", () => {
        expect(placeCamp(free("all", 1400, 1200), { width: 2560, height: 1440 }).scale).toBe(1.5);
    });

    it("copes with a free place without any height", () => {
        const { scale } = placeCamp(free("bare", 0), PHONE);
        expect(scale).toBeGreaterThan(0);
    });
});
