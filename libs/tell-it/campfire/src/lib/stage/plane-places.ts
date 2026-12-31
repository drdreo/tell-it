import { Seat } from "./seats";

/** x and y in camp units, angle: of the nose in degrees, 0 is up. roll: its width, 1 is flat */
export interface PlanePose {
    x: number;
    y: number;
    angle: number;
    roll: number;
    size: number;
}

/** person: who has this story now. Without it the plane is new */
interface Owned {
    person?: string;
}

export interface PlanePlan<T> {
    /** plane null: a new one is needed */
    waiting: { plane: T | null; person: string; index: number }[];
    gone: T[];
}

/**
 * Which plane belongs to whom when the stories have moved on. As many as possible stay where they are, the others fly to
 * those who have more now.
 */
export function planPlanes<T extends Owned>(planes: readonly T[], counts: Record<string, number>): PlanePlan<T> {
    const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
    const missing = new Map(Object.entries(counts));
    const kept: [plane: T | null, person: string][] = [];
    const free: T[] = [];
    for (const plane of planes.slice(0, total)) {
        const count = missing.get(plane.person ?? "") ?? 0;
        if (plane.person !== undefined && count > 0) {
            missing.set(plane.person, count - 1);
            kept.push([plane, plane.person]);
        } else {
            free.push(plane);
        }
    }
    missing.forEach((count, person) => {
        for (let i = 0; i < count; i++) {
            kept.push([free.pop() ?? null, person]);
        }
    });

    const used = new Map<string, number>();
    const waiting = kept.map(([plane, person]) => {
        const index = used.get(person) ?? 0;
        used.set(person, index + 1);
        return { plane, person, index };
    });
    return { waiting, gone: [...planes.slice(total), ...free] };
}

/** Where a plane lies when nobody sits there */
const NOWHERE: PlanePose = { x: 180, y: 200, angle: 60, roll: 0.5, size: 0.5 };

/** On the ground beside the person, the next ones lean on it */
export function restingPlace(seat: Seat | undefined, index: number): PlanePose {
    if (!seat) {
        return NOWHERE;
    }
    const { x, y, scale } = seat;
    const inward = x < 150 ? 1 : x > 210 ? -1 : 0;
    const direction = inward || 1;
    return {
        x: x + direction * (inward ? 47 - index * 3 : 52) * scale,
        y: y + (inward ? 16 : 36) * scale - index * 10 * scale,
        angle: direction * (62 + (index % 2) * 16),
        roll: 0.58,
        size: 0.66 * scale
    };
}
