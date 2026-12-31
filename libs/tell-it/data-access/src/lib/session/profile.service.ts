import { Injectable, signal } from "@angular/core";
import { deviceStore } from "./browser-store";

const NAME = "tell-it-name";
const LOOK = "tell-it-look";

/** Who I am, remembered for the next evening */
@Injectable({ providedIn: "root" })
export class Profile {
    readonly name = signal(deviceStore.read<string>(NAME) ?? "");
    /** null: never picked one */
    readonly look = signal(deviceStore.read<number>(LOOK));

    rename(name: string): void {
        this.name.set(name);
        deviceStore.write(NAME, name);
    }

    pick(look: number): void {
        this.look.set(look);
        deviceStore.write(LOOK, look);
    }
}
