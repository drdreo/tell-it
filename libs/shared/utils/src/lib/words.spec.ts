import { countOf, firstLetter, listNames, possessive } from "./words";

describe("words", () => {
    it("lists names", () => {
        expect(listNames([])).toBe("");
        expect(listNames(["Anna"])).toBe("Anna");
        expect(listNames(["Anna", "Ben", "Cleo"])).toBe("Anna, Ben and Cleo");
    });

    it("counts", () => {
        expect(countOf(1, "story", "stories")).toBe("1 story");
        expect(countOf(3, "story", "stories")).toBe("3 stories");
    });

    it("finds the letter of a name", () => {
        expect(firstLetter(" oma")).toBe("O");
        expect(firstLetter("🦊fox")).toBe("🦊");
        expect(firstLetter("")).toBe("?");
    });

    it("says whose", () => expect(possessive("Mira")).toBe("Mira’s"));
});
