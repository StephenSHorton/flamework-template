/* eslint-disable roblox-ts/no-user-defined-lua-tuple -- DataStore methods return several values; Lapis reads them as a tuple */
// biome-ignore-all lint/plugin: DataStore methods return several values; Lapis reads them as a tuple
import { describe, expect, it } from "@rbxts/jest-globals";
import {
	dataStoresAvailable,
	MemoryDataStoreService,
	type MemoryKeyInfo,
} from "./memory-store";

/** Fails the test when a write returned no key info. */
function written(keyInfo: MemoryKeyInfo | undefined): MemoryKeyInfo {
	if (keyInfo === undefined) error("expected key info after a write");
	return keyInfo;
}

describe("MemoryDataStoreService", () => {
	it("returns the same store for a name and has budget", () => {
		const service = new MemoryDataStoreService();
		expect(service.GetDataStore("a")).toBe(service.GetDataStore("a"));
		expect(service.GetDataStore("a")).never.toBe(service.GetDataStore("b"));
		expect(
			service.GetRequestBudgetForRequestType(
				Enum.DataStoreRequestType.UpdateAsync,
			) > 0,
		).toBe(true);
	});
});

describe("MemoryDataStore", () => {
	it("reads nothing for a new key", () => {
		const store = new MemoryDataStoreService().GetDataStore("data");
		const [value, keyInfo] = store.GetAsync("key");
		expect(value).toBeUndefined();
		expect(keyInfo).toBeUndefined();
	});

	it("updates with key info, user ids and metadata, as Lapis does", () => {
		const store = new MemoryDataStoreService().GetDataStore("data");
		let seen: MemoryKeyInfo | undefined;
		const [value, firstInfo] = store.UpdateAsync("key", (old, info) => {
			expect(old).toBeUndefined();
			seen = info;
			return $tuple({ coins: 1 }, [42], { foo: "bar" });
		});
		expect(seen).toBeUndefined();
		const keyInfo = written(firstInfo);
		expect(value).toEqual({ coins: 1 });
		expect(keyInfo.Version).toBe("0");
		expect(keyInfo.GetUserIds()).toEqual([42]);
		expect(keyInfo.GetMetadata()).toEqual({ foo: "bar" });
		expect(
			DateTime.now().UnixTimestampMillis - keyInfo.UpdatedTime < 60_000,
		).toBe(true);

		const [, secondInfo] = store.UpdateAsync("key", (old, info) => {
			expect(old).toEqual({ coins: 1 });
			expect(info).toBe(keyInfo);
			return $tuple({ coins: 2 }, [42], { foo: "bar" });
		});
		const second = written(secondInfo);
		expect(second.Version).toBe("1");
		expect(second.CreatedTime).toBe(keyInfo.CreatedTime);
		expect(store.GetAsync("key")[0]).toEqual({ coins: 2 });
	});

	it("writes nothing when the transform returns nil", () => {
		const store = new MemoryDataStoreService().GetDataStore("data");
		store.SetAsync("key", { coins: 5 });
		store.UpdateAsync("key", () => $tuple(undefined));
		expect(store.GetAsync("key")[0]).toEqual({ coins: 5 });
	});

	it("copies values in and out", () => {
		const store = new MemoryDataStoreService().GetDataStore("data");
		const data = { coins: 1 };
		store.SetAsync("key", data);
		data.coins = 99;
		const read = store.GetAsync("key")[0] as { coins: number };
		read.coins = 50;
		expect(store.GetAsync("key")[0]).toEqual({ coins: 1 });
	});

	it("removes a key", () => {
		const store = new MemoryDataStoreService().GetDataStore("data");
		store.SetAsync("key", 1);
		store.RemoveAsync("key");
		expect(store.GetAsync("key")[0]).toBeUndefined();
	});
});

describe("dataStoresAvailable", () => {
	it("is false in an unpublished place", () => {
		expect(dataStoresAvailable(0, () => true, true)).toBe(false);
	});

	it("is false when GetDataStore throws", () => {
		expect(
			dataStoresAvailable(
				123,
				() =>
					error("You must publish this place to the web to access DataStore."),
				true,
			),
		).toBe(false);
	});

	it("is true when the probe works in a published place", () => {
		expect(dataStoresAvailable(123, () => true, true)).toBe(true);
	});

	it("is always true on a live server, even when GetDataStore throws", () => {
		expect(dataStoresAvailable(123, () => error("throttled"), false)).toBe(
			true,
		);
		expect(dataStoresAvailable(0, () => true, false)).toBe(true);
	});
});
