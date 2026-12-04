import { isNone, patch } from "@rbxts/charm-sync";
import { describe, expect, it } from "@rbxts/jest-globals";
import { type Data, DEFAULT_DATA, normalizeData } from "./data";

// What the client does with a charm-sync patch, without the network.
// charm-sync 0.4.1 declares `patch.applyImmutable`, but its Luau module exports it as `patch.apply`.
const apply = (patch as unknown as { apply: typeof patch.applyImmutable })
	.apply;

describe("charm-sync patches", () => {
	it("carry only what changed and apply back to the same data", () => {
		const before = normalizeData(DEFAULT_DATA);
		const after: Data = {
			...before,
			profile: { coins: before.profile.coins + 10 },
		};

		const diff = patch.diff<Data>(before, after);
		expect(diff.player).toBeUndefined();

		const applied = apply<Data>(before, diff);
		expect(applied.profile.coins).toBe(after.profile.coins);
		expect(applied.player.lastLogin).toBe(before.player.lastLogin);
	});

	it("mark a removed value as None", () => {
		const diff = patch.diff<Data | undefined>(DEFAULT_DATA, undefined);
		expect(isNone(diff)).toBe(true);
	});
});
