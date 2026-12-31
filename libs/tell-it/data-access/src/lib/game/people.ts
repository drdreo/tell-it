import { Player } from "./room-state";

/** Who gets the story of this player: the next one who is here. If nobody is, it waits at the next seat */
export function nextReader(players: readonly Player[], id: string): Player | undefined {
    const [me, ...others] = fromSeatOf(players, id);
    return me?.id === id ? (present(others)[0] ?? others[0]) : undefined;
}

/** In passing order, but this player first */
export function fromSeatOf(players: readonly Player[], id: string): Player[] {
    const seat = Math.max(
        0,
        players.findIndex(player => player.id === id)
    );
    return [...players.slice(seat), ...players.slice(0, seat)];
}

/** Everybody who is here has to agree. Nobody waits for players who are gone */
export function present(players: readonly Player[]): Player[] {
    return players.filter(player => !player.disconnected);
}

/** The first one who is still here starts the round */
export function hostOf(players: readonly Player[]): Player | undefined {
    return present(players)[0];
}

/** Who has something to write right now */
export function isWriting(player: Player): boolean {
    return !player.disconnected && (player.queuedStories > 0 || !player.hasStory);
}

/** Which drawn person everybody is. Players who did not pick one get one that is free, in the order of the seats */
export function looksOf(players: readonly Player[], count: number): Map<string, number> {
    const looks = new Map(players.filter(({ look }) => look >= 0).map(({ id, look }) => [id, look % count]));
    players.forEach((player, seat) => {
        if (!looks.has(player.id)) {
            const used = new Set(looks.values());
            const free = Array.from({ length: count }, (_, look) => look).find(look => !used.has(look));
            looks.set(player.id, free ?? seat % count);
        }
    });
    return looks;
}
