import { soft } from "./motion";
import { PlanePose } from "./plane-places";

/** The round trip goes around this point, on a circle seen from the side */
const CENTER = { x: 180, y: 236 };
const FLAT = 0.5;
const RADIUS = 104;
const FULL_TURN = Math.PI * 2;
/** Neighbours are nearer than this. Their planes take the long way round, so that everybody sees them */
const SHORT_WAY = 1.9;

/** On the ground below the plane */
interface Spot {
    x: number;
    y: number;
    ground: number;
}

export interface FlightPicture {
    pose: PlanePose;
    /** On the far side of the fire */
    behindFire: boolean;
}

export interface Flight {
    ms: number;
    /** k: from 0 to 1. Call it in order, the nose turns the short way from one picture to the next */
    at(k: number): FlightPicture;
}

const polar = ({ x, y }: PlanePose) => {
    const deep = (y - CENTER.y) / FLAT;
    return { angle: Math.atan2(deep, x - CENTER.x), radius: Math.hypot(x - CENTER.x, deep) };
};

function sweepBetween(from: number, to: number): number {
    let sweep = (((to - from) % FULL_TURN) + FULL_TURN) % FULL_TURN;
    if (sweep > Math.PI) {
        sweep -= FULL_TURN;
    }
    return Math.abs(sweep) < SHORT_WAY ? sweep - Math.sign(sweep || 1) * FULL_TURN : sweep;
}

/** The same direction, written so that it is less than half a turn away from the other */
function nearest(angle: number, to: number): number {
    while (angle - to > 180) {
        angle -= 360;
    }
    while (angle - to < -180) {
        angle += 360;
    }
    return angle;
}

export function planFlight(from: PlanePose, to: PlanePose): Flight {
    const start = polar(from);
    const end = polar(to);
    const sweep = sweepBetween(start.angle, end.angle);
    let nose: number | null = null;

    const spotAt = (t: number): Spot => {
        const out = Math.min(1, t / 0.22);
        const home = Math.min(1, (1 - t) / 0.22);
        let radius = RADIUS;
        if (out < 1) {
            radius = start.radius + (RADIUS - start.radius) * soft(out);
        } else if (home < 1) {
            radius = end.radius + (RADIUS - end.radius) * soft(home);
        }
        const angle = start.angle + sweep * t;
        const height = Math.sin(Math.PI * Math.pow(t, 0.85)) * 46;
        const ground = CENTER.y + Math.sin(angle) * radius * FLAT;
        return { x: CENTER.x + Math.cos(angle) * radius, y: ground - height, ground };
    };

    const directionAt = (t: number): number => {
        const next = spotAt(Math.min(1, t + 0.015));
        const last = spotAt(Math.max(0, t - 0.015));
        const direction = (Math.atan2(next.x - last.x, last.y - next.y) * 180) / Math.PI;
        nose = nose === null ? direction : nearest(direction, nose);
        return nose;
    };

    return {
        ms: 1500 + Math.abs(sweep) * 260,
        at(k) {
            const t = Math.min(1, k * (1.25 - 0.25 * k));
            const { x, y, ground } = spotAt(t);
            const direction = directionAt(t);
            const landing = soft(Math.max(0, (k - 0.86) / 0.14));
            const inAir = Math.min(1, k / 0.15, (1 - k) / 0.2);
            // Nearer is larger
            const sizeInAir = 0.8 + ((ground - 184) / 104) * 0.5;
            return {
                pose: {
                    x,
                    y: y + Math.sin(k * 10) * 2 * inAir,
                    angle: direction + (nearest(to.angle, direction) - direction) * landing,
                    roll: (0.78 + Math.sin(k * 9) * 0.08) * (1 - landing) + to.roll * landing,
                    size: (from.size + (to.size - from.size) * t) * (1 - inAir) + sizeInAir * inAir
                },
                behindFire: ground < CENTER.y - 6
            };
        }
    };
}
