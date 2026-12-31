/** Longest name one can type. Links may be longer, the server takes 64 */
const TYPED_NAME_LENGTH = 20;
const LINK_NAME_LENGTH = 64;

/** Names for new fires, short enough to be called across a room */
const FIRE_NAMES = ["MOONLAKE", "FOXHILL", "OWLWOOD", "STARHILL", "PINEROCK", "MOSSCAVE", "NIGHTOWL", "FIREFLY"];

/** Only A to Z, digits and the underscore are allowed in the name of a room */
export function cleanRoomName(typed: string, longest = TYPED_NAME_LENGTH): string {
    return typed
        .trim()
        .toUpperCase()
        .replace(/[\s-]+/g, "_")
        .replace(/[^A-Z0-9_]/g, "")
        .slice(0, longest);
}

/** The name from a link. Empty when nothing usable is in it */
export function roomNameFromLink(name: string): string {
    return cleanRoomName(name, LINK_NAME_LENGTH);
}

/** An open room wins over the cleaned name, because older rooms can have lower case letters */
export function findRoomName(name: string, openRooms: readonly string[]): string {
    const sameName = (room: string) => room.toUpperCase() === name.toUpperCase();
    return openRooms.find(room => room === name) ?? openRooms.find(sameName) ?? name;
}

/** The name for a new fire that nobody uses yet. random: from 0 to below 1 */
export function newRoomName(openRooms: readonly string[], random: number): string {
    const taken = new Set(openRooms.map(room => room.toUpperCase()));
    for (let round = 1; ; round++) {
        const free = FIRE_NAMES.map(name => (round === 1 ? name : name + round)).filter(name => !taken.has(name));
        if (free.length > 0) {
            return free[Math.floor(random * free.length)];
        }
    }
}

export function inviteLink(origin: string, room: string): string {
    return `${origin}/room/${encodeURIComponent(room)}`;
}

/** The place somebody chose. Until then the room name decides, so that everybody sees the same without asking the server */
export function placeOf<Place extends string>(room: string, chosen: string | null, places: readonly Place[]): Place {
    const known = places.find(place => place === chosen);
    if (known) {
        return known;
    }
    const sum = [...room].reduce((hash, letter) => (hash * 31 + letter.charCodeAt(0)) >>> 0, 7);
    return places[sum % places.length];
}
