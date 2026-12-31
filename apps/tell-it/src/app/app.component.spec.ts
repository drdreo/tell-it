import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { CampfireService } from "@tell-it/campfire";
import { AppComponent } from "./app.component";

describe("AppComponent", () => {
    it("puts the screens and the announcements above the one landscape", async () => {
        const stage = { mount: jest.fn(), destroy: jest.fn() };
        TestBed.configureTestingModule({
            imports: [AppComponent],
            providers: [provideRouter([]), { provide: CampfireService, useValue: stage }]
        });
        const fixture = TestBed.createComponent(AppComponent);
        await fixture.whenStable();
        const page: HTMLElement = fixture.nativeElement;
        expect(page.querySelector("tell-it-campfire + main#app + [role=status]")).toBeTruthy();
        expect(stage.mount).toHaveBeenCalledTimes(1);
    });
});
