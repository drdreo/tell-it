import { inject } from "@angular/core";
import { CanMatchFn, Routes } from "@angular/router";
import { GameSession } from "@tell-it/data-access";

const hasSeat: CanMatchFn = (_route, segments) => inject(GameSession).hasSeatAt(segments[1]?.path ?? "");

const loadHome = () => import("@tell-it/home").then(m => m.HomeComponent);

export const routes: Routes = [
    { path: "", pathMatch: "full", loadComponent: loadHome },
    {
        path: "room/:roomName",
        canMatch: [hasSeat],
        loadComponent: () => import("@tell-it/room").then(m => m.RoomComponent)
    },
    // The link of an invitation
    { path: "room/:roomName", loadComponent: loadHome },
    { path: "**", redirectTo: "" }
];
