import type { World } from "@rbxts/jecs";
import { Angle, Spin } from "./components";

const TAU = 2 * math.pi;

/** Turns every entity with Angle and Spin. Runs on the server and, between snapshots, on the client. */
export function spin(world: World, dt: number): void {
	for (const [entity, angle, speed] of world.query(Angle, Spin))
		world.set(entity, Angle, (angle + speed * dt) % TAU);
}
