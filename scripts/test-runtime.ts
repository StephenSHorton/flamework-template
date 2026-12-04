// Prepares a test run: copies <place>/include to <place>/.jest-roblox/include for the test place and
// patches RuntimeLib there so Jest can run several spec files. Jest loads each spec in its own sandbox,
// and every sandbox runs RuntimeLib afresh and registers the same packages again, which RuntimeLib's
// "multiple TS runtimes" check rejects (roblox-ts/roblox-ts#3011, open). Everything in the test place
// comes from this one build, so the test copy drops the check. The game's own include/ is never changed.
// Also clears jest-roblox's built place: it reuses it when only include/ changed.
// Usage: bun scripts/test-runtime.ts [place dir, default .]
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const place = process.argv[2] ?? ".";
const work = join(place, ".jest-roblox");
for (const stale of ["include", "studio-cli", "cache"])
	rmSync(join(work, stale), { recursive: true, force: true });
cpSync(join(place, "include"), join(work, "include"), { recursive: true });

const file = join(work, "include", "RuntimeLib.lua");
const check = "\t\tif _G[module] then\n";
const text = readFileSync(file, "utf8").replaceAll("\r\n", "\n");
if (!text.includes(check))
	throw new Error(`${file}: RuntimeLib changed; re-check roblox-ts#3011`);
writeFileSync(
	file,
	text.replace(
		check,
		"\t\tif false then -- roblox-ts#3011: Jest sandboxes re-register\n",
	),
);
