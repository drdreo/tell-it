/** copied: it is in the clipboard. readout: tell your friends yourself. Empty: the phone took care of it */
export type InviteResult = "" | "copied" | "readout";

/** Phones have a list of friends and apps for this. The share windows of computers are less useful than a copied link */
function hasShareSheet(): boolean {
    return "share" in navigator && window.matchMedia("(pointer: coarse)").matches;
}

export async function invite(room: string, link: string): Promise<InviteResult> {
    const text = `Join my fire in TellIt. It is called ${room}.`;
    if (hasShareSheet()) {
        try {
            await navigator.share({ title: "TellIt", text, url: link });
            return "";
        } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") {
                return "";
            }
        }
    }
    try {
        await navigator.clipboard.writeText(`${text} ${link}`);
        return "copied";
    } catch {
        return "readout";
    }
}
