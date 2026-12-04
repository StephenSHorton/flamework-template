import { effect } from "@rbxts/charm";
import {
	createCollection,
	type Document,
	type LapisConfig,
	setConfig,
} from "@rbxts/lapis";
import { RunService } from "@rbxts/services";
import {
	type Data,
	DataManager,
	DEFAULT_DATA,
	IS_DATA,
	normalizeData,
} from "shared/data";
import {
	dataStoresAvailable,
	MemoryDataStoreService,
} from "../data/memory-store";
import { onPlayerAdded, onPlayerRemoving } from "./players";

export const order = 10;

// In Studio, skip the real DataStore so reloads don't fight over session locks.
// Set to false to test real persistence in Studio.
const USE_MOCK_DATA = RunService.IsStudio();
const COLLECTION_NAME = USE_MOCK_DATA ? "MockData" : "PlayerData";
const DOCUMENT_PREFIX = USE_MOCK_DATA ? "Mock:" : "Player:";

const docs = new Map<number, Document<Data>>();
const sessionStarts = new Map<number, number>();

// A place copy (PlaceId 0) has no DataStores, and createCollection would throw.
// Give Lapis a store in memory there instead; published places are unchanged.
if (!dataStoresAvailable()) {
	setConfig({
		dataStoreService:
			new MemoryDataStoreService() as unknown as LapisConfig["dataStoreService"],
	});
	warn(
		"[data] player data is in memory (no DataStores in this place); nothing is saved",
	);
}

const collection = createCollection(COLLECTION_NAME, {
	defaultData: DEFAULT_DATA,
	validate: IS_DATA,
	// Append-only: one entry per schema version, the last returns Data.
	// normalizeData fills missing fields, so it covers "added a field".
	// Put renames or transforms in their own entry before it.
	migrations: [(data): Data => normalizeData(data as Partial<Data>)],
});

async function loadPlayer(player: Player): Promise<void> {
	const id = player.UserId;

	if (USE_MOCK_DATA) {
		DataManager.setData(id, DEFAULT_DATA);
		DataManager.updateData(id, (data) => {
			data.player.lastLogin = os.time();
		});
		sessionStarts.set(id, os.time());
		return;
	}

	try {
		const doc = await collection.load(`${DOCUMENT_PREFIX}${id}`, [id]);

		// The player may have left while we waited.
		if (player.Parent === undefined) {
			await doc
				.close()
				.catch((e) =>
					warn(`[data] close on early exit failed for ${id}: ${e}`),
				);
			return;
		}

		const initial = doc.read();
		if (initial.player.lastLogin === 0)
			print(`[data] ${player.Name} is a new player`); // starter pack, tutorial, ...

		DataManager.setData(id, initial);
		DataManager.updateData(id, (data) => {
			data.player.lastLogin = os.time();
		});
		sessionStarts.set(id, os.time());
		docs.set(id, doc);

		// Every change goes to the Lapis buffer. Must stay sync: no yields in effect().
		const stop = effect(() => doc.write(DataManager.getData(id)));
		doc.beforeClose(() => stop());
	} catch (err) {
		warn(`[data] failed to load ${player.Name} (${id}): ${err}`);
		DataManager.setData(id, DEFAULT_DATA);
	}
}

async function unloadPlayer(player: Player): Promise<void> {
	const id = player.UserId;

	// Stamp play time first; the effect writes it to the doc synchronously.
	const sessionStart = sessionStarts.get(id);
	sessionStarts.delete(id);
	if (sessionStart !== undefined)
		DataManager.updateData(id, (data) => {
			data.player.totalPlayTime += os.time() - sessionStart;
		});

	const doc = docs.get(id);
	docs.delete(id);
	if (doc)
		await doc.close().catch((e) => warn(`[data] close failed for ${id}: ${e}`));
	DataManager.deleteData(id);
}

export function init(): void {
	onPlayerAdded((player) => loadPlayer(player));
	onPlayerRemoving((player) => unloadPlayer(player));
}
