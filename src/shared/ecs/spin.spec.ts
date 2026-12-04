import { world } from "@rbxts/jecs";
import { describe, expect, it } from "@rbxts/jest-globals";
import { Angle, Spin } from "./components";
import { spin } from "./spin";

describe("spin", () => {
	it("turns entities by speed * dt", () => {
		const w = world();
		const e = w.entity();
		w.set(e, Angle, 0);
		w.set(e, Spin, math.pi);

		spin(w, 0.5);

		expect(w.get(e, Angle)).toBeCloseTo(math.pi / 2);
	});

	it("leaves entities without Spin alone", () => {
		const w = world();
		const e = w.entity();
		w.set(e, Angle, 1);

		spin(w, 1);

		expect(w.get(e, Angle)).toBe(1);
	});
});
