import { component } from "@rbxts/jecs";

// Preregistered ids: valid in every world created after this module loads.
// Import this module before calling jecs.world().

/** Network id of a replicated entity. */
export const NetId = component<number>();
export const Position = component<Vector3>();
/** Yaw in radians. */
export const Angle = component<number>();
/** Yaw speed in radians per second. */
export const Spin = component<number>();
/** Client only: the Part that shows the entity. */
export const Model = component<BasePart>();
