import { SeatSide } from "../stage.types";

/** A place at the fire in camp units, which are 360 x 400. scale: who sits nearer is larger */
export interface Seat {
    x: number;
    y: number;
    scale: number;
    side: SeatSide;
}

/** The fire itself is in the middle of the ring */
export const HEARTH = { x: 180, y: 240 };

/** More people than this get smaller */
const COMFORTABLE = 7;

/** The first one sits in front, with the back to us. The others follow around the fire */
export function seatOf(index: number, count: number): Seat {
    const angle = Math.PI / 2 + (index * 2 * Math.PI) / count;
    const x = 180 + 122 * Math.cos(angle);
    const y = 226 + (Math.sin(angle) < 0 ? 110 : 96) * Math.sin(angle) + (index ? 0 : 6);
    const crowd = count > COMFORTABLE ? Math.max(0.4, COMFORTABLE / count) : 1;
    const scale = (0.78 + (0.46 * (y - 130)) / 196) * crowd * 1.05;
    return { x, y, scale, side: sideOf(index, x, y) };
}

function sideOf(index: number, x: number, y: number): SeatSide {
    if (index === 0) {
        return "B";
    }
    if (x < 150) {
        return "R";
    }
    if (x > 210) {
        return "L";
    }
    return y < 226 ? "F" : "B";
}
