import { provideHttpClient } from "@angular/common/http";
import { provideZonelessChangeDetection } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { provideRouter, withComponentInputBinding } from "@angular/router";
import { API_URL_TOKEN } from "@tell-it/domain/tokens";
import { AppComponent } from "./app/app.component";
import { routes } from "./app/app.routes";
import { environment } from "./environments/environment";

bootstrapApplication(AppComponent, {
    providers: [
        provideZonelessChangeDetection(),
        { provide: API_URL_TOKEN, useValue: environment.api.url },
        provideHttpClient(),
        provideRouter(routes, withComponentInputBinding())
    ]
}).catch(error => console.error(error));
