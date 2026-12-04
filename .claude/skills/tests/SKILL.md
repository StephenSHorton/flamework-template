---

name: tests
description: Write and run Jest specs (@rbxts/jest) for this roblox-ts template with jest-roblox-cli. Use when adding, running or debugging *.spec.ts / *.spec.tsx tests.
---

# Tests

Specs sit beside the code: `foo.ts` → `foo.spec.ts` (`.spec.tsx` for Vide). They compile with everything else and run inside Roblox, in Run mode, in a throwaway place built from `test.project.json`.

```ts
import { describe, expect, it } from "@rbxts/jest-globals";
```

Always import the globals. Specs run on the server: no `LocalPlayer`. Pass players, atoms and sources in as arguments (see `src/client/ui/Coins.spec.tsx`). jecs: make a fresh `world()` per test. Vide: `mount(() => <Comp />, new Instance("Frame"))`, assert on the instances, call the returned unmount.

## Running

[jest-roblox-cli](https://github.com/christopher-buss/jest-roblox-cli) 0.4.12, pinned in `rokit.toml`. Config: `jest.config.json`.

| Task            | Command                                                 |
| --------------- | ------------------------------------------------------- |
| All (PC)        | `hearth run -- bun run test`                            |
| One file        | `jest-roblox src/shared/ecs/spin.spec.ts`               |
| By name         | `jest-roblox -t "turns entities"`                       |
| Changed only    | `jest-roblox --changed main`                            |
| Mac / no Studio | `jest-roblox --backend open-cloud` (scratch place only) |

- `studio-cli` boots a hidden Studio of its own on a separate desktop. It never touches an open Studio or Team Create. Never use `--backend studio`.
- One run at a time per machine; each run is a full Studio. Queue them.
- Build first (`bun run test` does). Read the exit code: 0 pass, 1 test failed, 2 config or backend error, 3 Roblox failed. Read `.jest-roblox/last-run.log` instead of re-running.
- Open Cloud needs `ROBLOX_OPEN_CLOUD_API_KEY`, `ROBLOX_UNIVERSE_ID`, `ROBLOX_PLACE_ID` for a scratch universe, never the real game. It is rate limited account-wide: serialize.

Specs and the jest packages never reach the live place: `default.project.json` `globIgnorePaths` drops them. Check with `gate push --dry-run --json` (no `.spec` paths).

Upstream skill and references: `skills/jest-roblox-cli` in the jest-roblox-cli repo.

- The test place uses a patched copy of the roblox-ts runtime (`scripts/test-runtime.ts`, roblox-ts#3011): without it every spec file after the first fails with "Invalid module access". The game's own runtime is untouched.
