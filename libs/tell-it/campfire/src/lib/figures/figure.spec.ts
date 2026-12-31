import { LOOKS } from "../looks";
import { figure } from "./figure";

describe("drawn people", () => {
    const looks = LOOKS.map((_, look) => look);

    it.each(["F", "B", "L", "R"] as const)("draws everybody from side %s without gaps in the numbers", side => {
        for (const look of looks) {
            const svg = figure(look, side);
            expect(svg).toMatch(/^<svg class="fig/);
            expect(svg).not.toMatch(/NaN|undefined|null|Infinity/);
            const parsed = new DOMParser().parseFromString(svg, "text/html").body;
            expect(parsed.childElementCount).toBe(1);
            [".v0", ".v1", ".v2", ".v3", ".v4"].forEach(pose => expect(parsed.querySelector(pose)).toBeTruthy());
        }
    });

    it("draws everybody differently", () => {
        expect(new Set(looks.map(look => figure(look, "F"))).size).toBe(LOOKS.length);
    });
});
