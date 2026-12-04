import { atom } from "@rbxts/charm";
import type { Data } from "shared/data";

/** This player's saved data, kept in step with the server by charm-sync. */
export const playerData = atom<Data | undefined>(undefined);
