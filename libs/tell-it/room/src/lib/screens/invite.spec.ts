import { invite } from "./invite";

const isPhone = (matches: boolean) => Object.assign(window, { matchMedia: () => ({ matches }) });
const link = "https://x.io/room/LAKE";

describe("invite", () => {
    const share = jest.fn();
    const writeText = jest.fn();

    beforeEach(() => {
        share.mockReset().mockResolvedValue(undefined);
        writeText.mockReset().mockResolvedValue(undefined);
        Object.assign(navigator, { share, clipboard: { writeText } });
    });

    it("opens the share sheet of a phone", async () => {
        isPhone(true);
        expect(await invite("LAKE", link)).toBe("");
        expect(share).toHaveBeenCalledWith(expect.objectContaining({ url: link }));
        expect(writeText).not.toHaveBeenCalled();
    });

    it("does nothing more when they close the share sheet", async () => {
        isPhone(true);
        share.mockRejectedValue(new DOMException("closed", "AbortError"));
        expect(await invite("LAKE", link)).toBe("");
        expect(writeText).not.toHaveBeenCalled();
    });

    it("copies on a computer, and when sharing does not work", async () => {
        isPhone(false);
        expect(await invite("LAKE", link)).toBe("copied");
        isPhone(true);
        share.mockRejectedValue(new TypeError("no"));
        expect(await invite("LAKE", link)).toBe("copied");
        expect(writeText).toHaveBeenCalledWith(expect.stringContaining(link));
    });

    it("shows the link when nothing works", async () => {
        isPhone(false);
        writeText.mockRejectedValue(new Error("no"));
        expect(await invite("LAKE", link)).toBe("readout");
    });
});
