import { SeatSide } from "../stage.types";
import { beardedMan } from "./cast/bearded-man";
import { bobbleHat } from "./cast/bobble-hat";
import { child } from "./cast/child";
import { curlyHair } from "./cast/curly-hair";
import { grandfather } from "./cast/grandfather";
import { grandmother } from "./cast/grandmother";
import { hiker } from "./cast/hiker";
import { hoodie } from "./cast/hoodie";
import { Person, View } from "./figure.types";
import { round } from "./pen/contour";
import { hipX, hipY, sitDown } from "./rig";
import { fromBehind } from "./views/from-behind";
import { fromFront } from "./views/from-front";
import { fromSide } from "./views/from-side";

/** In the order of LOOKS */
const CAST: Person[] = [grandmother, beardedMan, child, curlyHair, hoodie, bobbleHat, grandfather, hiker];
const VIEWS: Record<View, () => string> = { R: fromSide, F: fromFront, B: fromBehind };
const drawings = new Map<string, string>();

/**
 * The picture of a person. side: where the fire is. One drawing holds all five poses, a class picks one.
 * data-b tells the movement who it is and where the joints of the body are.
 */
export function figure(look: number, side: SeatSide = "F"): string {
    const who = look % CAST.length;
    const key = who + side;
    let drawing = drawings.get(key);
    if (!drawing) {
        drawing = draw(who, side);
        drawings.set(key, drawing);
    }
    return drawing;
}

function draw(who: number, side: SeatSide): string {
    const view: View = side === "L" ? "R" : side;
    sitDown(CAST[who], view);
    const { neck, lean = 0, nod = 0 } = CAST[who][view];
    const posture = lean ? ` style="--l0:${lean}deg;--n0:${nod}deg"` : "";
    const body = ` data-b="${[who, hipX, hipY, ...neck, lean, nod].join(" ")}"`;
    const mirrored = side === "L" ? ` transform="translate(90 0) scale(-1 1)"` : "";
    const faceHeight = round(hipY + neck[1] - 11);
    return (
        `<svg class="fig" viewBox="0 0 90 108" aria-hidden="true" style="--hy:${faceHeight}">` +
        `<g class="w w${view}"${posture}${body}${mirrored}>${VIEWS[view]()}</g></svg>`
    );
}
