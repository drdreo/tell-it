import { homePicture, LOOKS_TO_PICK, randomLook } from "./home-picture";

describe("homePicture", () => {
    it("shows me with my letter and two friends who look different", () => {
        for (let look = 0; look < LOOKS_TO_PICK; look++) {
            const { people } = homePicture("oma", look);
            expect(people[0]).toMatchObject({ me: true, look, letter: "O" });
            expect(new Set(people.map(person => person.look)).size).toBe(3);
        }
        expect(homePicture(" ", 0).people[0].letter).toBe("");
    });

    it("only picks looks one can pick", () => {
        const looks = Array.from({ length: 50 }, randomLook);
        expect(looks.every(look => look >= 0 && look < LOOKS_TO_PICK)).toBe(true);
    });
});
