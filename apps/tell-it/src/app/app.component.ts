import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { CampfireComponent } from "@tell-it/campfire";
import { Announcer } from "@tell-it/ui";

@Component({
    selector: "tell-it-app-root",
    template: `
        <tell-it-campfire />
        <main id="app"><router-outlet /></main>
        <div class="sr" role="status" aria-live="polite">{{ announcement() }}</div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CampfireComponent, RouterOutlet]
})
export class AppComponent {
    protected readonly announcement = inject(Announcer).text;

    constructor() {
        // Every screen starts at its top
        history.scrollRestoration = "manual";
    }
}
