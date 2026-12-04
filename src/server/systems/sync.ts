import { server } from "@rbxts/charm-sync";
import { DataManager } from "shared/data";
import { dataSyncKey } from "shared/sync";
import * as Net from "../net";
import { onPlayerRemoving } from "./players";

export const order = 20;

const ready = new Set<Player>();

/**
 * Sends Charm state to clients as charm-sync patches over the Blink `Sync`
 * event. A client is added when it fires `SyncReady`; its first payload is
 * the full state, later ones only what changed.
 */
export function init(): void {
	server.connect((player, payloads) => Net.Sync.Fire(player, payloads));

	Net.SyncReady.On((player) => {
		if (ready.has(player)) return;
		ready.add(player);
		server.addSignalsToClient(player, {
			[dataSyncKey(player.UserId)]: DataManager.selectDataEntry(player.UserId),
		});
	});

	onPlayerRemoving((player) => {
		ready.delete(player);
		server.removeClient(player);
	});
}
