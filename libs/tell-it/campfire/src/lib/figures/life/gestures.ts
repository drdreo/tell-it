import { View } from "../figure.types";
import { clamp, hill } from "./easing";
import { Moment } from "./moment";

/** A small movement that only this person makes. t: seconds since it began */
export interface Gesture {
    seconds: number;
    run(view: View, t: number, m: Moment): void;
}

const pushesUpGlasses: Gesture = {
    seconds: 3,
    run(view, t, m) {
        const k = hill(t, 0, 0.7, 1.9, 2.8);
        m.nearAtHead = view === "R" ? [8, 1.4, -84, k] : [-17, 5, -52, k];
        m.nod += k * 3 - 3 * hill(t, 0.9, 1.2, 1.3, 1.7);
        m.glasses = -1.2 * hill(t, 0.8, 1.15, 2.4, 2.9);
    }
};

const strokesBeard: Gesture = {
    seconds: 4.6,
    run(view, t, m) {
        const k = hill(t, 0, 0.7, 3.6, 4.5);
        const d = 3.6 * (0.5 - 0.5 * Math.cos(clamp((t - 0.7) / 2.8) * 12.57));
        m.nearAtHead = view === "R" ? [17, 7 + d * 1.6, -164, k] : [-8, 13 + d * 1.5, -42, k];
        m.nod += k * -4 + d * 0.6;
        m.see = [0.2, -0.5];
    }
};

const swingsBoots: Gesture = {
    seconds: 4.2,
    run(_view, t, m) {
        const k = hill(t, 0, 0.5, 3.4, 4.2);
        m.legs = [Math.sin(t * 6.2) * 17 * k, Math.sin(t * 6.2 + 2.7) * 15 * k];
        m.lean += Math.sin(t * 6.2 + 0.8) * 1.4 * k;
        m.nod += Math.sin(t * 6.2 + 2) * 2.4 * k;
    }
};

const putsCurlsBehindEar: Gesture = {
    seconds: 3.4,
    run(view, t, m) {
        const k = hill(t, 0, 0.7, 2.2, 3.2);
        const d = 4 * hill(t, 0.8, 1.5, 1.7, 2.2);
        m.nearAtHead = view === "R" ? [-1, 6 - d, -104, k] : [-24, 1 - d, -50, k];
        m.nod += k * -5;
    }
};

const pullsHoodDown: Gesture = {
    seconds: 3.4,
    run(view, t, m) {
        const k = hill(t, 0, 0.7, 2.3, 3.2);
        const d = hill(t, 0.9, 1.3, 2.4, 3.2);
        m.nearAtHead = view === "R" ? [12, -8 + d * 3, -98, k] : [-21, -5 + d * 3, -62, k];
        m.nod += d * 6;
        m.headY += d * 1.2;
        m.lean += d * 2;
    }
};

const rubsHandsAndBlows: Gesture = {
    seconds: 4,
    run(view, t, m) {
        const k = hill(t, 0, 0.8, 3, 3.9);
        const d = Math.sin(t * 9) * hill(t, 0.8, 1, 2.6, 2.9);
        const blow = hill(t, 1.2, 1.4, 1.9, 2.1);
        m.nearAtHead = view === "R" ? [19 + d, 21 - d * 1.6, -58, k] : [-3, 20 - d * 1.4, -40, k];
        m.farAtHead = view === "R" ? [21 - d, 22 + d * 1.6, -52, k] : [-3, 20 + d * 1.4, -40, k];
        m.nod += k * 5;
        m.lean += k * 2;
        if (blow > 0.4) {
            m.lips = 3;
        }
    }
};

const tapsCaneTwice: Gesture = {
    seconds: 2.6,
    run(_view, t, m) {
        const d = -6.4 * Math.max(hill(t, 0.1, 0.5, 0.62, 0.78), 0.7 * hill(t, 0.95, 1.2, 1.28, 1.42));
        m.nearShift = m.farShift = [0, d];
        m.cane = d;
        m.nod += d * 0.7;
        m.lean += d * -0.2;
    }
};

const touchesHat: Gesture = {
    seconds: 3,
    run(view, t, m) {
        const k = hill(t, 0, 0.7, 1.9, 2.8);
        const d = hill(t, 0.9, 1.2, 1.5, 1.9);
        m.nearAtHead = view === "R" ? [14, -8 + d * 1.4, -96, k] : [-21, -7 + d, -56, k];
        m.hat = d * 7;
        m.nod += d * 9;
        m.lean += d * 2;
    }
};

/** In the order of LOOKS */
export const GESTURES: Gesture[] = [
    pushesUpGlasses,
    strokesBeard,
    swingsBoots,
    putsCurlsBehindEar,
    pullsHoodDown,
    rubsHandsAndBlows,
    tapsCaneTwice,
    touchesHat
];
