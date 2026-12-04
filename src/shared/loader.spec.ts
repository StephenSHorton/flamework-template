import { describe, expect, it } from "@rbxts/jest-globals";
import { loadSources, type Module, type Source } from "./loader";
import { Scheduler } from "./scheduler";

interface Failure {
	readonly name: string;
	readonly phase: string;
}

function setup(modules: Record<string, () => Module>) {
	const failures: Failure[] = [];
	const sources: Source[] = [];
	for (const [name, get] of pairs(modules)) sources.push({ name, get });
	const scheduler = new Scheduler();
	const names = loadSources(sources, scheduler, (name, phase) =>
		failures.push({ name, phase }),
	);
	return { failures, names, scheduler };
}

describe("loader", () => {
	it("runs init in order, then start in order", () => {
		const calls: string[] = [];
		const module =
			(name: string, order: number): (() => Module) =>
			() => ({
				order,
				init: () => calls.push(`init ${name}`),
				start: () => calls.push(`start ${name}`),
			});
		const { names, failures } = setup({
			b: module("b", 10),
			a: module("a", 10),
			first: module("first", 0),
		});
		expect(failures.size()).toBe(0);
		expect(names).toEqual(["first", "a", "b"]);
		expect(calls).toEqual([
			"init first",
			"init a",
			"init b",
			"start first",
			"start a",
			"start b",
		]);
	});

	it("keeps loading when one system throws while being required", () => {
		const { names, failures } = setup({
			broken: () => error("no DataStores"),
			fine: () => ({}),
		});
		expect(names).toEqual(["fine"]);
		expect(failures).toEqual([{ name: "broken", phase: "require" }]);
	});

	it("drops a system whose init throws: no step, no start", () => {
		let started = false;
		const { names, failures, scheduler } = setup({
			broken: () => ({
				init: () => error("init failed"),
				step: () => {},
				start: () => {
					started = true;
				},
			}),
			fine: () => ({ step: () => {} }),
		});
		expect(names).toEqual(["fine"]);
		expect(scheduler.names()).toEqual(["fine"]);
		expect(started).toBe(false);
		expect(failures).toEqual([{ name: "broken", phase: "init" }]);
	});

	it("reports a start that throws and still starts the rest", () => {
		let started = false;
		const { names, failures } = setup({
			a: () => ({ start: () => error("start failed") }),
			b: () => ({
				start: () => {
					started = true;
				},
			}),
		});
		expect(names).toEqual(["a", "b"]);
		expect(started).toBe(true);
		expect(failures).toEqual([{ name: "a", phase: "start" }]);
	});
});
