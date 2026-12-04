import { Janitor } from "@rbxts/janitor";
import { Players } from "@rbxts/services";

type Callback = (player: Player, janitor: Janitor) => void;

export const order = 0;

const added: Callback[] = [];
const removing: ((player: Player) => void)[] = [];
const janitors = new Map<Player, Janitor>();

/**
 * Runs for every player, present and future. The janitor is cleaned when the
 * player leaves. Register from another module's init.
 */
export function onPlayerAdded(callback: Callback): void {
	added.push(callback);
}

/** Register from another module's init. */
export function onPlayerRemoving(callback: (player: Player) => void): void {
	removing.push(callback);
}

function handleAdded(player: Player): void {
	if (janitors.has(player)) return;
	const janitor = new Janitor();
	janitors.set(player, janitor);
	for (const callback of added) task.spawn(callback, player, janitor);
}

function handleRemoving(player: Player): void {
	for (const callback of removing) task.spawn(callback, player);
	janitors.get(player)?.Destroy();
	janitors.delete(player);
}

export function start(): void {
	Players.PlayerAdded.Connect(handleAdded);
	Players.PlayerRemoving.Connect(handleRemoving);
	for (const player of Players.GetPlayers()) handleAdded(player);
}
