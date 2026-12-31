/** Why somebody is back on the home screen */
export const NOTICES = {
    replaced: "You opened the game in another window. It goes on there.",
    full: (room: string) => `All seats at ${room} are taken. Try again later, or light a new fire.`,
    fireOut: (room: string) => `The fire at ${room} went out while you were away.`,
    sentHome: (room: string) => `The others at ${room} voted you out.`,
    seatGone: (room: string) => `Your seat at ${room} is gone. You can sit down again.`
};

export function joinRefused(error: string): string {
    return /too many/i.test(error)
        ? "There are too many fires tonight. Please try again in a few minutes."
        : "That did not work. Please try again.";
}
