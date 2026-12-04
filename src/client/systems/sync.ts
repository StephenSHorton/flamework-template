import { client, type SyncPayload } from "@rbxts/charm-sync";
import { Players } from "@rbxts/services";
import { dataSyncKey } from "shared/sync";
import * as Net from "../net";
import { playerData } from "../state";

export const order = 0;

export function init(): void {
	client.addSignals({ [dataSyncKey(Players.LocalPlayer.UserId)]: playerData });
	Net.Sync.On((payloads) => client.patch(payloads as Array<SyncPayload>));
}

export function start(): void {
	Net.SyncReady.Fire();
}
