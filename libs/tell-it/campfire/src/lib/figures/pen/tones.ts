/** Five flat tones of one material */
export interface Tone {
    /** The colour itself */
    c: string;
    /** Deep shade */
    k: string;
    /** Night side */
    m: string;
    /** Firelight */
    l: string;
    /** Rim */
    r: string;
}

type Amounts = Partial<Record<"k" | "m" | "l" | "r", number>>;

const channels = (color: string) => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
const hex = (channel: number) => Math.round(channel).toString(16).padStart(2, "0");

export function mix(from: string, to: string, amount: number): string {
    const target = channels(to);
    return (
        "#" +
        channels(from)
            .map((v, i) => hex(v + (target[i] - v) * amount))
            .join("")
    );
}

function isWarm(color: string): boolean {
    const [red, , blue] = channels(color);
    return red > blue + 24;
}

export const tone = (c: string, amounts: Amounts = {}): Tone => ({
    c,
    k: mix(c, isWarm(c) ? "#1d1730" : "#0a1e2a", amounts.k ?? 0.74),
    m: mix(c, isWarm(c) ? "#33203c" : "#143440", amounts.m ?? 0.5),
    l: mix(c, "#ff9d38", amounts.l ?? 0.2),
    r: mix(c, "#ffd27a", amounts.r ?? 0.78)
});

export const skin = (c: string): Tone => ({
    c,
    k: mix(c, "#4a2330", 0.5),
    m: mix(c, "#7d3b3c", 0.32),
    l: mix(c, "#ffa552", 0.14),
    r: mix(c, "#ffe2a0", 0.7)
});
