import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { MOST_TAGS } from "@tell-it/campfire";
import { StageDirector } from "./stage-director.service";

/** The names below the fire, for large groups and very large text. There is no room for them next to the people then */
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
    host: { class: "names", role: "list", "[class.many]": "picture().people.length > most" },
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class NamesComponent {
    protected readonly most = MOST_TAGS;
    protected readonly picture = inject(StageDirector).picture;
}
