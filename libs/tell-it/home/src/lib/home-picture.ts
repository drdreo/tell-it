import { CampPerson, CampPicture } from "@tell-it/campfire";
import { firstLetter } from "@tell-it/utils";

/** So many of the drawn people can be picked, the others are for players who did not pick */
export const LOOKS_TO_PICK = 6;

export function randomLook(): number {
    return Math.floor(Math.random() * LOOKS_TO_PICK);
}

/** Me and two friends at the fire */
export function homePicture(name: string, look: number): CampPicture {
    const [waiting, writing] = [3, 4, 1].filter(other => other !== look);
    return {
        people: [
            person({ id: "me", look, letter: name.trim() ? firstLetter(name) : "", me: true }),
            person({ id: "friend1", look: waiting, pose: "wait" }),
            person({ id: "friend2", look: writing, pose: "write" })
        ],
        fire: 0.72,
        tags: false
    };
}

function person(more: Partial<CampPerson> & { id: string; look: number }): CampPerson {
    return { name: "", letter: "", pose: "", text: "", away: false, me: false, ...more };
}
