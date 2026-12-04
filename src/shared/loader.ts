import type { Scheduler } from "./scheduler";

/**
 * What a module in a loaded folder may export. All optional:
 * - `order`: lower runs first (init, start and step). Default 0.
 * - `init`: set up state and hooks. Every init runs before any start.
 * - `start`: begin work. Runs in its own thread, so it may yield.
 * - `step`: a per-frame system, run by the scheduler in `order`.
 */
export interface Module {
	readonly order?: number;
	readonly init?: () => void;
	readonly start?: () => void;
	readonly step?: (dt: number) => void;
}

interface Loaded {
	readonly name: string;
	readonly order: number;
	readonly module: Module;
}

/** Requires every ModuleScript in `folder` (specs excluded), then runs init, step registration and start in order. */
export function load(folder: Instance, scheduler: Scheduler): Array<string> {
	const loaded: Loaded[] = [];
	for (const child of folder.GetChildren()) {
		if (
			!child.IsA("ModuleScript") ||
			child.Name.match("%.spec$")[0] !== undefined
		)
			continue;
		// eslint-disable-next-line @typescript-eslint/no-require-imports -- loading a folder by instance
		const module = require(child) as Module;
		loaded.push({ name: child.Name, order: module.order ?? 0, module });
	}
	loaded.sort((a, b) =>
		a.order === b.order ? a.name < b.name : a.order < b.order,
	);

	for (const { module } of loaded) module.init?.();
	for (const { name, order, module } of loaded)
		if (module.step) scheduler.add(name, module.step, order);
	for (const { module } of loaded) if (module.start) task.spawn(module.start);

	return loaded.map((entry) => entry.name);
}
