/* eslint-disable roblox-ts/no-user-defined-lua-tuple -- DataStore methods return several values; Lapis reads them as a tuple */
// biome-ignore-all lint/plugin: DataStore methods return several values; Lapis reads them as a tuple
import { DataStoreService, RunService } from "@rbxts/services";
import { deepClone } from "shared/utils/copy";

/** What `DataStoreKeyInfo` gives Lapis: times in Unix milliseconds, a version, user ids and metadata. */
export class MemoryKeyInfo {
	public constructor(
		public readonly Version: string,
		public readonly CreatedTime: number,
		public readonly UpdatedTime: number,
		private readonly userIds: Array<number>,
		private readonly metadata: object,
	) {}

	public GetUserIds(): Array<number> {
		return [...this.userIds];
	}

	public GetMetadata(): object {
		return deepClone(this.metadata);
	}
}

interface Entry {
	value: unknown;
	keyInfo: MemoryKeyInfo;
}

type Transform = (
	value: unknown,
	keyInfo: MemoryKeyInfo | undefined,
) => LuaTuple<[unknown, Array<number>?, object?]>;

/**
 * A DataStore that lives in this server's memory. Values are copied in and out, as a real store
 * serializes them. Methods are called with `:` by Lapis, so they stay class methods.
 */
export class MemoryDataStore {
	private readonly entries = new Map<string, Entry>();

	public GetAsync(key: string): LuaTuple<[unknown, MemoryKeyInfo | undefined]> {
		const entry = this.entries.get(key);
		if (entry === undefined) return $tuple(undefined, undefined);
		return $tuple(deepClone(entry.value), entry.keyInfo);
	}

	public SetAsync(
		key: string,
		value: unknown,
		userIds?: Array<number>,
		metadata?: object,
	): string {
		return this.write(key, value, userIds, metadata).Version;
	}

	public UpdateAsync(
		key: string,
		transform: Transform,
	): LuaTuple<[unknown, MemoryKeyInfo | undefined]> {
		const entry = this.entries.get(key);
		const [value, userIds, metadata] = transform(
			entry === undefined ? undefined : deepClone(entry.value),
			entry?.keyInfo,
		);
		// A nil result cancels the update: nothing is written.
		if (value === undefined)
			return $tuple(
				entry === undefined ? undefined : deepClone(entry.value),
				entry?.keyInfo,
			);
		const keyInfo = this.write(key, value, userIds, metadata);
		return $tuple(deepClone(value), keyInfo);
	}

	public RemoveAsync(
		key: string,
	): LuaTuple<[unknown, MemoryKeyInfo | undefined]> {
		const entry = this.entries.get(key);
		this.entries.delete(key);
		if (entry === undefined) return $tuple(undefined, undefined);
		return $tuple(entry.value, entry.keyInfo);
	}

	private write(
		key: string,
		value: unknown,
		userIds?: Array<number>,
		metadata?: object,
	): MemoryKeyInfo {
		const previous = this.entries.get(key)?.keyInfo;
		const now = DateTime.now().UnixTimestampMillis;
		const version =
			previous === undefined ? 0 : (tonumber(previous.Version) ?? 0) + 1;
		const keyInfo = new MemoryKeyInfo(
			tostring(version),
			previous?.CreatedTime ?? now,
			now,
			[...(userIds ?? [])],
			deepClone(metadata ?? {}),
		);
		this.entries.set(key, { value: deepClone(value), keyInfo });
		return keyInfo;
	}
}

/** The two DataStoreService methods Lapis calls, backed by memory. */
export class MemoryDataStoreService {
	private readonly stores = new Map<string, MemoryDataStore>();

	public GetDataStore(name: string, scope = "global"): MemoryDataStore {
		const id = `${name}/${scope}`;
		let store = this.stores.get(id);
		if (store === undefined) {
			store = new MemoryDataStore();
			this.stores.set(id, store);
		}
		return store;
	}

	public GetRequestBudgetForRequestType(_: Enum.DataStoreRequestType): number {
		return math.huge;
	}
}

/**
 * False in a Studio that can't reach DataStores: an unpublished copy (PlaceId 0), or a place where
 * `GetDataStore` throws (no API access). Always true outside Studio, so a live server never falls
 * back to memory (and silently stops saving); there a DataStore failure stays an error.
 * Makes no requests.
 */
export function dataStoresAvailable(
	placeId = game.PlaceId,
	probe: () => unknown = () => DataStoreService.GetDataStore("PlayerData"),
	isStudio = RunService.IsStudio(),
): boolean {
	if (!isStudio) return true;
	if (placeId === 0) return false;
	const [ok] = pcall(probe);
	return ok;
}
