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

/** A system to load: its name and how to get its module (a require, or a table in tests). */
export interface Source {
	readonly name: string;
	readonly get: () => Module;
}

/** Called when a system fails, with the error and its traceback; the default raises an error. */
export type Report = (name: string, phase: string, err: unknown) => void;

/**
 * Raises the failure as an error in its own thread: red in the output and counted in the
 * game's error reports (a warning isn't), while the loader carries on.
 */
const errorReport: Report = (name, phase, err) =>
	task.spawn(error, `[loader] ${name} failed in ${phase}: ${tostring(err)}`, 0);

/** The error with the stack where it was thrown (pcall alone keeps only the message). */
const withTrace = (err: unknown): string => debug.traceback(tostring(err), 2);

interface Loaded {
	readonly name: string;
	readonly order: number;
	readonly module: Module;
}

/**
 * Gets each module, then runs init, step registration and start in order. A system that throws
 * is reported and dropped (one that fails init gets no step and no start); the rest keep going.
 * Returns the names of the systems that loaded and initialised, in run order.
 */
export function loadSources(
	sources: ReadonlyArray<Source>,
	scheduler: Scheduler,
	report: Report = errorReport,
): Array<string> {
	const loaded: Loaded[] = [];
	for (const { name, get } of sources) {
		const [ok, result] = xpcall(get, withTrace);
		if (!ok) {
			report(name, "require", result);
			continue;
		}
		const module = (result ?? {}) as Module;
		loaded.push({ name, order: module.order ?? 0, module });
	}
	loaded.sort((a, b) =>
		a.order === b.order ? a.name < b.name : a.order < b.order,
	);

	const ready = loaded.filter(({ name, module }) => {
		if (!module.init) return true;
		const [ok, err] = xpcall(module.init, withTrace);
		if (!ok) report(name, "init", err);
		return ok;
	});
	for (const { name, order, module } of ready)
		if (module.step) scheduler.add(name, module.step, order);
	for (const { name, module } of ready) {
		const start = module.start;
		if (start)
			task.spawn(() => {
				const [ok, err] = xpcall(start, withTrace);
				if (!ok) report(name, "start", err);
			});
	}

	return ready.map((entry) => entry.name);
}

/** Requires every ModuleScript in `folder` (specs excluded) and loads them with `loadSources`. */
export function load(folder: Instance, scheduler: Scheduler): Array<string> {
	const sources: Source[] = [];
	for (const child of folder.GetChildren()) {
		if (
			!child.IsA("ModuleScript") ||
			child.Name.match("%.spec$")[0] !== undefined
		)
			continue;
		sources.push({
			name: child.Name,
			// eslint-disable-next-line @typescript-eslint/no-require-imports -- loading a folder by instance
			get: () => require(child) as Module,
		});
	}
	return loadSources(sources, scheduler);
}
