import { joinWavs } from "./wav";

function wav(samples: number[], rate = 24000): Blob {
    const bytes = new Uint8Array(44 + samples.length);
    const view = new DataView(bytes.buffer);
    const word = (at: number, letters: string) => bytes.set(Buffer.from(letters), at);
    word(0, "RIFF");
    view.setUint32(4, 36 + samples.length, true);
    word(8, "WAVEfmt ");
    view.setUint32(16, 16, true);
    view.setUint32(24, rate, true);
    word(36, "data");
    view.setUint32(40, samples.length, true);
    bytes.set(samples, 44);
    return new Blob([bytes]);
}

describe("joinWavs", () => {
    it("puts all samples behind one header", async () => {
        const joined = await joinWavs([wav([1, 2]), wav([3, 4, 5, 6])]);
        const expected = await wav([1, 2, 3, 4, 5, 6]).arrayBuffer();
        expect(Buffer.from(await (joined ?? new Blob()).arrayBuffer())).toEqual(Buffer.from(expected));
    });

    it("refuses recordings that do not fit together", async () => {
        expect(await joinWavs([wav([1, 2]), wav([3, 4], 8000)])).toBeNull();
        expect(await joinWavs([wav([1, 2]), new Blob(["not a wav"])])).toBeNull();
        expect(await joinWavs([])).toBeNull();
    });
});
