import { Players } from "@rbxts/services";
// biome-ignore lint/correctness/noUnusedImports: JSX factory
import Vide, { mount } from "@rbxts/vide";
import { App } from "../ui/App";

export const order = 50;

export function start(): void {
	mount(() => <App />, Players.LocalPlayer.WaitForChild("PlayerGui"));
}
