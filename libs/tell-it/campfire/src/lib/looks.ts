/** The people one can be. The number of a look is what the server stores for a player. */
export interface Look {
    /** Name for screen readers */
    word: string;
    color: string;
    shade: string;
}

export const LOOKS: readonly Look[] = [
    { color: "#ff7257", shade: "#a83a34", word: "Coral" },
    { color: "#2fc2b0", shade: "#12695f", word: "Teal" },
    { color: "#f7c548", shade: "#a06a0e", word: "Yellow" },
    { color: "#69aefc", shade: "#275690", word: "Blue" },
    { color: "#9ccf63", shade: "#467226", word: "Green" },
    { color: "#ffa3b4", shade: "#9c4459", word: "Pink" },
    { color: "#f1e6d2", shade: "#7d6d55", word: "Cream" },
    { color: "#e39a5a", shade: "#7f471d", word: "Copper" }
];
