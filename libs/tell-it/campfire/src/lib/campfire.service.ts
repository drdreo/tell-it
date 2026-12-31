import { Injectable } from "@angular/core";

import { CampFit, CampPicture, CampfireStage, PlaceKey, SeatSide, StageView } from "./stage.types";
import { loadForest } from "./stage/forest-files";
import { seatOf } from "./stage/seats";
import { Stage } from "./stage/stage";

/** What the screens asked for last. A stage that is put on the page later shows it at once */
interface Wishes {
    place?: PlaceKey;
    view?: StageView;
    slot?: { element: HTMLElement; fit: CampFit };
    picture?: CampPicture;
    counts?: Record<string, number>;
    speed?: number;
    progress?: { lines: number; over: boolean };
}

/** The way of the screens to the stage. They may ask for things before it is on the page and after it is gone */
@Injectable({ providedIn: "root" })
export class CampfireService implements CampfireStage {
    private wishes: Wishes = {};
    private stage: Stage | null = null;

    /** Called once by the component that owns the element */
    mount(host: HTMLElement): void {
        this.destroy();
        const stage = new Stage(host, loadForest);
        const { place, view, slot, picture, counts, speed, progress } = this.wishes;
        this.stage = stage;
        if (progress) {
            stage.setProgress(progress.lines, progress.over);
        }
        if (view) {
            stage.setView(view);
        }
        if (speed !== undefined) {
            stage.burn(speed);
        }
        if (slot) {
            stage.setSlot(slot.element, slot.fit);
        }
        if (picture) {
            stage.draw(picture);
        }
        if (counts) {
            stage.drawPlanes(counts);
        }
        if (place) {
            stage.travel(place);
        }
    }

    destroy(): void {
        this.stage?.destroy();
        this.stage = null;
    }

    travel(place: PlaceKey): void {
        this.wishes.place = place;
        this.stage?.travel(place);
    }

    setView(view: StageView): void {
        this.wishes.view = view;
        this.stage?.setView(view);
    }

    setSlot(slot: HTMLElement | null, fit: CampFit): void {
        this.wishes.slot = slot ? { element: slot, fit } : undefined;
        this.stage?.setSlot(slot, fit);
    }

    draw(picture: CampPicture): void {
        this.wishes.picture = picture;
        this.stage?.draw(picture);
    }

    seatSide(index: number, count: number): SeatSide {
        return seatOf(index, count).side;
    }

    drawPlanes(counts: Record<string, number>, bornAt?: string): void {
        this.wishes.counts = counts;
        this.stage?.drawPlanes(counts, bornAt);
    }

    async foldPage(text: string, from: DOMRect): Promise<void> {
        await this.stage?.foldPage(text, from);
    }

    burn(speed: number): void {
        this.wishes.speed = speed;
        this.stage?.burn(speed);
    }

    stir(sparks?: number): void {
        this.stage?.stir(sparks);
    }

    pulse(id: string): void {
        this.stage?.pulse(id);
    }

    setProgress(lines: number, over: boolean): void {
        this.wishes.progress = { lines, over };
        this.stage?.setProgress(lines, over);
    }
}
