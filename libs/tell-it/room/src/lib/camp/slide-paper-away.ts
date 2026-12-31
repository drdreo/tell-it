import { wantsStillness } from "@tell-it/ui";

/** A copy of the paper slides down while the camera moves back to the fire */
export function slidePaperAway(): void {
    const paper = document.querySelector<HTMLElement>(".sheet:not(.leaving)");
    if (!paper || wantsStillness()) {
        return;
    }
    const { left, top, width, height } = paper.getBoundingClientRect();
    const copy = paper.cloneNode(true) as HTMLElement;
    copy.className = "sheet leaving";
    copy.setAttribute("aria-hidden", "true");
    copy.inert = true;
    copy.style.cssText = `left: ${left}px; top: ${top}px; width: ${width}px; height: ${height}px`;
    copy.querySelectorAll("[id]").forEach(element => element.removeAttribute("id"));
    document.body.append(copy);
    const down = [{ transform: "none" }, { transform: `translateY(${window.innerHeight - top + 40}px)` }];
    copy.animate(down, { duration: 520, easing: "cubic-bezier(.5, 0, .8, .4)" }).onfinish = () => copy.remove();
}
