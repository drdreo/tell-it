import { cleanRoomName, findRoomName, inviteLink, newRoomName, placeOf, roomNameFromLink } from "./room";

describe("cleanRoomName", () => {
    it.each([
        ["  sunday  ", "SUNDAY"],
        ["moon lake", "MOON_LAKE"],
        ["a - b", "A_B"],
        ["<b>Ärger</b>", "BRGERB"],
        ["../../etc", "ETC"],
        ["!?", ""],
        ["a".repeat(30), "A".repeat(20)]
    ])("turns %p into %p", (typed, name) => expect(cleanRoomName(typed)).toBe(name));
});

describe("roomNameFromLink", () => {
    it("keeps long names, because old links can have them", () => {
        expect(roomNameFromLink("a".repeat(70))).toBe("A".repeat(64));
    });
});

describe("findRoomName", () => {
    it("takes the open room, whatever its letters look like", () => {
        expect(findRoomName("TEST", ["other", "Test"])).toBe("Test");
        expect(findRoomName("test", ["TEST", "test"])).toBe("test");
        expect(findRoomName("NEW", ["TEST"])).toBe("NEW");
    });
});

describe("newRoomName", () => {
    it("never gives a name that somebody uses", () => {
        const taken = ["MOONLAKE", "foxhill"];
        for (let i = 0; i < 40; i++) {
            const name = newRoomName(taken, Math.random());
            expect(taken).not.toContain(name);
            expect(name).toMatch(/^\w{1,20}$/);
            taken.push(name);
        }
    });
});

describe("inviteLink", () => {
    it("leads to the room", () => expect(inviteLink("https://x.io", "FOXHILL")).toBe("https://x.io/room/FOXHILL"));
});

describe("placeOf", () => {
    const places = ["lake", "ocean", "jungle"] as const;

    it("shows what somebody chose", () => expect(placeOf("FOXHILL", "ocean", places)).toBe("ocean"));

    it("lets the name decide when nobody chose, or when this version does not know the choice", () => {
        const byName = placeOf("FOXHILL", "", places);
        expect(places).toContain(byName);
        expect(placeOf("FOXHILL", null, places)).toBe(byName);
        expect(placeOf("FOXHILL", "moon", places)).toBe(byName);
    });

    it("spreads the names over all places", () => {
        const seen = new Set(Array.from({ length: 30 }, (_, i) => placeOf(`ROOM${i}`, "", places)));
        expect(seen.size).toBe(3);
    });
});
