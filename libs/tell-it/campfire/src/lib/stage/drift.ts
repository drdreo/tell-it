import { Lifetime } from "./lifetime";

/** The landscape follows the finger a little */
export class Drift {
    private position = 0;
    private goal = 0;
    private isMoving = false;

    constructor(
        private readonly world: HTMLElement,
        private readonly lifetime: Lifetime,
        mayMove: () => boolean
    ) {
        lifetime.listen(window, "pointermove", event => {
            if (mayMove()) {
                this.goal = (event as PointerEvent).clientX / innerWidth - 0.5;
                this.move();
            }
        });
    }

    private move(): void {
        if (this.isMoving) {
            return;
        }
        this.isMoving = true;
        this.lifetime.animate(() => {
            this.position += (this.goal - this.position) * 0.07;
            this.world.style.setProperty("--px", this.position.toFixed(3));
            this.isMoving = Math.abs(this.goal - this.position) > 0.002;
            return this.isMoving;
        });
    }
}
