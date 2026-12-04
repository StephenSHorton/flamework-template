import { Angle, NetId, Position, Spin, spin, world } from "shared/ecs";
import * as Net from "../net";

// jecs example: the server owns a few spinning entities and sends their state
// to every client over Blink. Clients draw them (client/systems/spinners.ts).

export const order = 30;

const SEND_INTERVAL = 1 / 10;
let sinceSend = 0;

export function init(): void {
	for (const i of $range(0, 2)) {
		const e = world.entity();
		world.set(e, NetId, i + 1);
		world.set(e, Position, new Vector3(i * 12 - 12, 4, -20));
		world.set(e, Angle, 0);
		world.set(e, Spin, (i + 1) * 0.75);
	}
}

export function step(dt: number): void {
	spin(world, dt);

	sinceSend += dt;
	if (sinceSend < SEND_INTERVAL) return;
	sinceSend = 0;

	const snapshot = [];
	for (const [_, id, position, angle, speed] of world.query(
		NetId,
		Position,
		Angle,
		Spin,
	))
		snapshot.push({ Id: id, Position: position, Angle: angle, Speed: speed });
	Net.Spinners.FireAll(snapshot);
}
