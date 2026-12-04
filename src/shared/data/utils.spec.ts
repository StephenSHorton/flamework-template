import { describe, expect, it } from "@rbxts/jest-globals";
import { DEFAULT_DATA } from "./types";
import { buildDataKey, normalizeData, parseDataUserId } from "./utils";

describe("data utils", () => {
	it("fills missing fields with defaults", () => {
		const data = normalizeData({ profile: { coins: 5 } } as never);
		expect(data.profile.coins).toBe(5);
		expect(data.player.totalPlayTime).toBe(DEFAULT_DATA.player.totalPlayTime);
	});

	it("round-trips a data key", () => {
		expect(parseDataUserId(buildDataKey(42))).toBe(42);
		expect(parseDataUserId("Other:42")).toBeUndefined();
	});
});
