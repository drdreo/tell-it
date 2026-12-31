import { seatOf } from "./seats";

describe("seats at the fire", () => {
    const sides = (count: number) => Array.from({ length: count }, (_, i) => seatOf(i, count).side).join("");

    it("puts me in front with the back to us and the others around the fire", () => {
        expect(sides(1)).toBe("B");
        expect(sides(2)).toBe("BF");
        expect(sides(4)).toBe("BRFL");
        expect(sides(6)).toBe("BRRFLL");
    });

    it("draws those who sit nearer larger", () => {
        expect(seatOf(0, 4).scale).toBeGreaterThan(seatOf(1, 4).scale);
        expect(seatOf(1, 4).scale).toBeGreaterThan(seatOf(2, 4).scale);
    });

    it("keeps everybody inside the camp", () => {
        for (let count = 1; count <= 16; count++) {
            for (let i = 0; i < count; i++) {
                const { x, y } = seatOf(i, count);
                expect(x).toBeGreaterThan(50);
                expect(x).toBeLessThan(310);
                expect(y).toBeGreaterThan(100);
                expect(y).toBeLessThan(330);
            }
        }
    });

    it("makes people smaller when it gets crowded, but not tiny", () => {
        expect(seatOf(0, 10).scale).toBeCloseTo(seatOf(0, 7).scale * 0.7);
        expect(seatOf(0, 40).scale).toBeCloseTo(seatOf(0, 7).scale * 0.4);
    });
});
