import { world as createWorld } from "@rbxts/jecs";
import "./components";

/** This side's world. Server and client each get their own. */
export const world = createWorld();
