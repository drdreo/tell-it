/** "Anna, Ben and Cleo" */
export function listNames(names: readonly string[]): string {
    if (names.length < 2) {
        return names.join("");
    }
    return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** "1 story", "3 stories" */
export function countOf(amount: number, one: string, many: string): string {
    return `${amount} ${amount === 1 ? one : many}`;
}

export function possessive(name: string): string {
    return `${name}\u2019s`;
}

/** The letter on the shirt */
export function firstLetter(name: string): string {
    return ([...name.trim()][0] ?? "?").toUpperCase();
}
