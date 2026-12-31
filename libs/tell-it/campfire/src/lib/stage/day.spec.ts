import { timeOfDay } from "./day";

describe("time of day", () => {
    it("moves on every five lines after the first three", () => {
        const times = [0, 2, 3, 7, 8, 12, 13, 17, 18, 99].map(lines => timeOfDay(lines, false, 5));
        expect(times).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 3, 3]);
    });

    it("keeps the last time for reading the stories", () => {
        expect(timeOfDay(0, true, 5)).toBe(4);
        expect(timeOfDay(99, true, 5)).toBe(4);
    });

    it("works for a forest with one time only", () => {
        expect(timeOfDay(99, false, 1)).toBe(0);
        expect(timeOfDay(0, true, 1)).toBe(0);
    });
});
