import { describe, expect, it } from "@rbxts/jest-globals";
// biome-ignore lint/correctness/noUnusedImports: JSX factory
import Vide, { mount, source } from "@rbxts/vide";
import { Coins } from "./Coins";

describe("Coins", () => {
	it("shows the count and follows it", () => {
		const coins = source(5);
		const target = new Instance("Frame");
		const unmount = mount(() => <Coins coins={coins} />, target);
		const label = target.FindFirstChild("Coins") as TextLabel;

		expect(label.Text).toBe("5 coins");
		coins(7);
		expect(label.Text).toBe("7 coins");

		unmount();
		target.Destroy();
	});
});
