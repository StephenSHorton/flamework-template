export type System = (dt: number) => void;

interface Entry {
	readonly name: string;
	readonly order: number;
	readonly run: System;
}

/** Runs systems once per frame, lowest order first. */
export class Scheduler {
	private readonly systems = [] as Entry[];

	public add(name: string, run: System, order = 0): void {
		this.systems.push({ name, order, run });
		this.systems.sort((a, b) =>
			a.order === b.order ? a.name < b.name : a.order < b.order,
		);
	}

	public names(): Array<string> {
		return this.systems.map((entry) => entry.name);
	}

	public step(dt: number): void {
		for (const entry of this.systems) {
			debug.profilebegin(entry.name);
			const [ok, err] = pcall(entry.run, dt);
			debug.profileend();
			if (!ok) warn(`[scheduler] ${entry.name}: ${tostring(err)}`);
		}
	}

	public run(
		signal: RBXScriptSignal<(dt: number) => void>,
	): RBXScriptConnection {
		return signal.Connect((dt) => this.step(dt));
	}
}
