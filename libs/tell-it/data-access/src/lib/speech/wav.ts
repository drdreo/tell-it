const HEADER_LENGTH = 12;
const CHUNK_HEADER_LENGTH = 8;

interface Wav {
    /** Sample rate, channels and so on, as in the file */
    format: Uint8Array;
    samples: Uint8Array;
}

/** One file with all recordings after another. null when they do not fit together */
export async function joinWavs(recordings: readonly Blob[]): Promise<Blob | null> {
    const files = await Promise.all(recordings.map(async blob => readWav(new Uint8Array(await blob.arrayBuffer()))));
    const wavs = files.filter(wav => wav !== null);
    const [first] = wavs;
    if (!first || wavs.length < recordings.length || !wavs.every(wav => sameBytes(wav.format, first.format))) {
        return null;
    }
    const length = wavs.reduce((sum, wav) => sum + wav.samples.length, 0);
    const riffLength = 4 + CHUNK_HEADER_LENGTH + first.format.length + CHUNK_HEADER_LENGTH + length;
    return new Blob(
        [
            chunkHeader("RIFF", riffLength),
            ascii("WAVE"),
            chunkHeader("fmt ", first.format.length),
            first.format.slice(),
            chunkHeader("data", length),
            ...wavs.map(wav => wav.samples.slice())
        ],
        { type: "audio/wav" }
    );
}

function readWav(bytes: Uint8Array): Wav | null {
    if (bytes.length < HEADER_LENGTH || text(bytes, 0) !== "RIFF" || text(bytes, 8) !== "WAVE") {
        return null;
    }
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let format: Uint8Array | null = null;
    let at = HEADER_LENGTH;
    while (at + CHUNK_HEADER_LENGTH <= bytes.length) {
        const start = at + CHUNK_HEADER_LENGTH;
        // Some writers do not know the length of the last chunk yet when they write its header
        const length = Math.min(view.getUint32(at + 4, true), bytes.length - start);
        const content = bytes.subarray(start, start + length);
        const name = text(bytes, at);
        if (name === "fmt ") {
            format = content;
        } else if (name === "data" && format) {
            return { format, samples: content };
        }
        at = start + length + (length % 2);
    }
    return null;
}

function chunkHeader(name: string, length: number): Uint8Array<ArrayBuffer> {
    const header = new Uint8Array(CHUNK_HEADER_LENGTH);
    header.set(ascii(name));
    new DataView(header.buffer).setUint32(4, length, true);
    return header;
}

function ascii(word: string): Uint8Array<ArrayBuffer> {
    return Uint8Array.from(word, letter => letter.charCodeAt(0));
}

function text(bytes: Uint8Array, at: number): string {
    return String.fromCharCode(...bytes.subarray(at, at + 4));
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
    return a.length === b.length && a.every((byte, i) => byte === b[i]);
}
