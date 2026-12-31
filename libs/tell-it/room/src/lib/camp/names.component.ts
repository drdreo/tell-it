import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { StageDirector } from "./stage-director.service";

/** The names below the fire, for very large text. There is no room for them next to the people then */
@Component({
    selector: "tell-it-names",
    template: `
        @for (person of picture().people; track person.id) {
            <li>
                <b>{{ person.me ? "You" : person.name }}</b
                >&ngsp;<span>{{ person.text }}</span>
            </li>
        }
    `,
    host: { class: "names", role: "list" },
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class NamesComponent {
    protected readonly picture = inject(StageDirector).picture;
}
