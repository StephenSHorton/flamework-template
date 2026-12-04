import type { Entity } from "@rbxts/jecs";
import { OnRemove } from "@rbxts/jecs";
import { Workspace } from "@rbxts/services";
import { Angle, Model, NetId, Position, Spin, spin, world } from "shared/ecs";
import * as Net from "../net";

// Draws the server's spinners. Each snapshot sets the state; between
// snapshots the shared spin system keeps them turning.

export const order = 30;

const byId = new Map<number, Entity>();
let folder: Folder | undefined;

function makePart(): Part {
	const part = new Instance("Part");
	part.Name = "Spinner";
	part.Anchored = true;
	part.CanCollide = false;
	part.Size = new Vector3(8, 1, 1);
	part.Material = Enum.Material.SmoothPlastic;
	part.Color = Color3.fromRGB(90, 160, 230);
	part.SetAttribute("IntentionalFloat", true);
	part.Parent = folder;
	return part;
}

export function init(): void {
	folder = new Instance("Folder");
	folder.Name = "Spinners";
	folder.Parent = Workspace;

	world.set(Model, OnRemove, (e) => world.get(e, Model)?.Destroy());

	Net.Spinners.On((snapshot) => {
		const seen = new Set<number>();
		for (const state of snapshot) {
			seen.add(state.Id);
			let e = byId.get(state.Id);
			if (e === undefined) {
				e = world.entity();
				world.set(e, NetId, state.Id);
				world.set(e, Model, makePart());
				byId.set(state.Id, e);
			}
			world.set(e, Position, state.Position);
			world.set(e, Angle, state.Angle);
			world.set(e, Spin, state.Speed);
		}
		for (const [id, e] of byId) {
			if (seen.has(id)) continue;
			byId.delete(id);
			world.delete(e);
		}
	});
}

export function step(dt: number): void {
	spin(world, dt);
	for (const [_, part, position, angle] of world.query(Model, Position, Angle))
		part.CFrame = new CFrame(position).mul(CFrame.Angles(0, angle, 0));
}
