import { planPlanes, restingPlace } from "./plane-places";
import { seatOf } from "./seats";

const plane = (name: string, person?: string) => ({ name, person });

describe("which plane goes where", () => {
    const who = (plan: ReturnType<typeof planPlanes<ReturnType<typeof plane>>>) =>
        plan.waiting.map(({ plane, person, index }) => `${plane?.name ?? "new"} ${person} ${index}`);

    it("leaves the planes alone when nothing has changed", () => {
        const plan = planPlanes([plane("1", "a"), plane("2", "b")], { a: 1, b: 1 });
        expect(who(plan)).toEqual(["1 a 0", "2 b 0"]);
        expect(plan.gone).toEqual([]);
    });

    it("sends the plane of the one who has passed on a story to the one who has it now", () => {
        const plan = planPlanes([plane("1", "a"), plane("2", "b")], { a: 0, b: 2 });
        expect(who(plan)).toEqual(["2 b 0", "1 b 1"]);
        expect(plan.gone).toEqual([]);
    });

    it("makes a new plane for a new story", () => {
        const plan = planPlanes([plane("1", "a")], { a: 1, b: 1 });
        expect(who(plan)).toEqual(["1 a 0", "new b 0"]);
    });

    it("sends the plane of somebody who has left to the next one", () => {
        expect(who(planPlanes([plane("1", "gone")], { a: 1 }))).toEqual(["1 a 0"]);
    });

    it("takes planes away when there are fewer stories", () => {
        const planes = [plane("1", "a"), plane("2", "b")];
        const plan = planPlanes(planes, {});
        expect(plan.waiting).toEqual([]);
        expect(plan.gone).toEqual(planes);
    });

    it("stacks the stories of one person", () => {
        expect(who(planPlanes([], { a: 3 }))).toEqual(["new a 0", "new a 1", "new a 2"]);
    });
});

describe("where a plane lies", () => {
    it("lies between the person and the fire", () => {
        const left = seatOf(1, 4);
        const right = seatOf(3, 4);
        expect(restingPlace(left, 0).x).toBeGreaterThan(left.x);
        expect(restingPlace(right, 0).x).toBeLessThan(right.x);
    });

    it("lies on top of the one before", () => {
        const seat = seatOf(1, 4);
        expect(restingPlace(seat, 1).y).toBeLessThan(restingPlace(seat, 0).y);
    });

    it("has a place although nobody sits there", () => {
        expect(restingPlace(undefined, 0)).toEqual(expect.objectContaining({ x: 180, y: 200 }));
    });
});
