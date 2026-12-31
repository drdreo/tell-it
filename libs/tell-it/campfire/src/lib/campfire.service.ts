import { Injectable } from "@angular/core";
import { CampFit, CampPicture, CampfireStage, PlaceKey, SeatSide, StageView } from "./stage.types";

/** Placeholder: the real stage replaces every method and keeps the signatures */
@Injectable({ providedIn: "root" })
export class CampfireService implements CampfireStage {
    /** Called once by the component that owns the element */
    mount(_host: HTMLElement): void {}
    destroy(): void {}
    travel(_place: PlaceKey): void {}
    setView(_view: StageView): void {}
    setSlot(_slot: HTMLElement | null, _fit: CampFit): void {}
    draw(_picture: CampPicture): void {}
    drawPlanes(_counts: Record<string, number>, _bornAt?: string): void {}
    burn(_speed: number): void {}
    stir(_sparks?: number): void {}
    pulse(_id: string): void {}
    setProgress(_lines: number, _over: boolean): void {}

    seatSide(_index: number, _count: number): SeatSide {
        return "F";
    }

    async foldPage(_text: string, _from: DOMRect): Promise<void> {}
}
