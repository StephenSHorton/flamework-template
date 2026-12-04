// Watch mode: Blink regenerates src/*/net.luau when net/net.blink changes,
// rbxtsc recompiles src/ (including those files) into out/.
import { spawnSync } from "bun";

const run = (cmd: string[]) =>
	spawnSync(cmd, { stdout: "inherit", stderr: "inherit" }).exitCode === 0 ||
	process.exit(1);

run(["bun", "scripts/generate-build-hash.ts"]);
run(["blink", "net/net.blink", "--yes", "--quiet"]);

const children = [
	Bun.spawn(["blink", "net/net.blink", "--watch", "--yes", "--quiet"], {
		stdout: "inherit",
		stderr: "inherit",
	}),
	Bun.spawn(["rbxtsc", "-w"], { stdout: "inherit", stderr: "inherit" }),
];

const stop = () => {
	for (const child of children) child.kill();
	process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

await Promise.race(children.map((child) => child.exited));
stop();
