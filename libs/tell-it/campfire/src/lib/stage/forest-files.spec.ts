import { loadForest } from "./forest-files";

const mockAddresses: string[] = [];
let mockIsOnline = false;
const FILE = "https://x.y/chunk-LAKE.js";

jest.mock("../forests/lake", () => {
    throw new TypeError(`Failed to fetch dynamically imported module: https://x.y/chunk-LAKE.js`);
});
const again = (tries: number) => {
    jest.doMock(
        `${FILE}?again=${tries}`,
        () => {
            mockAddresses.push(`${FILE}?again=${tries}`);
            if (!mockIsOnline) {
                throw new TypeError("Failed to fetch");
            }
            return { styles: "lake" };
        },
        { virtual: true }
    );
};

describe("the files of the forests", () => {
    it("asks at another address after a failure, because Chromium remembers the first one", async () => {
        again(1);
        again(2);
        await expect(loadForest("lake")).rejects.toThrow("Failed to fetch");
        await expect(loadForest("lake")).rejects.toThrow("Failed to fetch");
        mockIsOnline = true;
        expect(await loadForest("lake")).toMatchObject({ styles: "lake" });
        expect(mockAddresses).toEqual([`${FILE}?again=1`, `${FILE}?again=2`]);
    });
});
