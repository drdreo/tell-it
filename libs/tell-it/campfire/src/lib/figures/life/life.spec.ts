import { figure } from "../figure";
import { Sitter } from "./actor";
import { Life } from "./life";

const sitter = (): Sitter => {
    const element = document.createElement("div");
    element.innerHTML = figure(0, "F");
    document.body.append(element);
    return { element, pose: 0, me: false, seat: { x: 180, y: 130, scale: 1, side: "F" } } as Sitter;
};

describe("Life", () => {
    it("lets go of people who left, also while they can still be seen", () => {
        const life = new Life({
            resting: () => true,
            still: () => false,
            listening: () => false,
            witching: () => false,
            flick: () => 1
        });
        const [stays, leaves] = [sitter(), sitter()];
        const pictureOf = ({ element }: Sitter) => element.innerHTML;
        const live = () => Array.from({ length: 60 }, () => life.step(0.05));
        life.sync([stays, leaves]);
        live();
        life.sync([stays]);
        const before = [pictureOf(stays), pictureOf(leaves)];
        live();
        expect(pictureOf(stays)).not.toBe(before[0]);
        expect(pictureOf(leaves)).toBe(before[1]);
    });
});
