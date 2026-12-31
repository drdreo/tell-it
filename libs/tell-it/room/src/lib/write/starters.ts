export const STARTERS: readonly string[] = [
    "The last bus was already gone when ",
    "Nobody believed Grandma when she said ",
    "There is only one rule in this house: ",
    "The parcel was ticking, so ",
    "At midnight the fridge began to sing, and ",
    "My neighbour has a key to a door that "
];

export function nextStarter(current: string): string {
    const index = STARTERS.indexOf(current);
    return STARTERS[index < 0 ? Math.floor(Math.random() * STARTERS.length) : (index + 1) % STARTERS.length];
}
