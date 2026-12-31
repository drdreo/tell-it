import { planFlight } from "./plane-flight";
import { restingPlace } from "./plane-places";
import { seatOf } from "./seats";

describe("flight of a plane", () => {
    const from = restingPlace(seatOf(0, 4), 0);
    const to = restingPlace(seatOf(1, 4), 0);
    const pictures = () => {
        const flight = planFlight(from, to);
        return Array.from({ length: 101 }, (_, i) => flight.at(i / 100));
    };

    it("starts where the plane lies and ends beside the other person", () => {
        const all = pictures();
        expect(all[0].pose.x).toBeCloseTo(from.x);
        expect(all[0].pose.y).toBeCloseTo(from.y);
        expect(all[100].pose.x).toBeCloseTo(to.x);
        expect(all[100].pose.y).toBeCloseTo(to.y);
        expect(all[100].pose.size).toBeCloseTo(to.size);
    });

    it("takes the long way around the fire to a neighbour", () => {
        const all = pictures();
        expect(all.some(picture => picture.behindFire)).toBe(true);
        expect(all.some(picture => picture.pose.x > 250)).toBe(true);
    });

    it("never turns its nose around within one picture", () => {
        const all = pictures();
        all.slice(1).forEach(({ pose }, i) => {
            expect(Math.abs(pose.angle - all[i].pose.angle)).toBeLessThan(45);
        });
    });
});
