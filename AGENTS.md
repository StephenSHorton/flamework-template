# AGENTS.md

Guidance for agents working in this repository.

## Project

A Roblox game template in **roblox-ts** (TypeScript compiled to Luau). Stack: plain modules + a start-up loader, **jecs** for world entities, **Blink** for all networking, **Charm** atoms for state (synced with **charm-sync**), **Vide** for UI, **Lapis** for saving, **Janitor** for cleanup. No framework, no compiler plugin. It mirrors the Luau warehouse prototype's architecture.

## Commands

Bun runs everything (`bunfig.toml` sets `[run] bun = true`, so rbxtsc, eslint and biome run on Bun even where Node is installed).

```bash
bun install
rokit install         # gate, blink (rokit.toml)
bun run build         # build hash + Blink, then rbxtsc
bun run watch         # Blink --watch and rbxtsc -w together; stop with Ctrl+C
bun run net           # Blink only
bun run test          # build, then the specs in a hidden Studio (see Tests)
bun run lint          # eslint --fix, biome --write
```

## Syncing to Studio (gate)

[gate](https://github.com/StephenSHorton/gate) syncs `out/` into Studio. It reads `default.project.json` (Rojo format, which `rbxtsc` also needs).

```bash
gate plugin install   # once; restart Studio
bun run serve         # gate serve, leave running
bun run build && bun run push   # after each change
```

- `servePlaceIds` in `default.project.json` must list the place id, or `gate serve` refuses to start (a push never lands in the wrong place).
- Studio edits to synced scripts are merged, not overwritten. Clashes are refused: `gate push` exits 2 and names them. Use `gate push --dry-run` to preview and `gate status` to check the connection; add `--json` for machine-readable output.
- gate never deletes scripts it didn't write.

## Checks (run locally - no CI)

```bash
bun install --frozen-lockfile
bun run build
bunx biome ci .
bun eslint src/
hearth run -- bun run test       # PC; see Tests
gate push --dry-run --json       # with gate serve running: no .spec paths
```

`bun run lint` auto-fixes; the commands above are the non-writing checks.

## World geometry

**Edit mode first.** Everything that can exist before runtime exists as real instances in the Edit DataModel, built at its fullest, so it can be seen and judged in Studio without pressing Play. Building world, models or UI at server start (visible only in Play) needs an obvious reason, such as an object spawned during a round. Collaborators can only see and review what exists in Edit. Something that must stay hidden until it's needed still exists in Edit, and the game hides it at startup: hide at startup, never build at startup.

- Generated content comes from deterministic builder code in git (same input, same instances; no random ids or timestamps). Run the builder in your copy's Edit DataModel, check it, then keep the result as gate world units (`gate world add`/`gate world pull`, one unit per piece, never a unit for a shared parent folder) and commit it with the code.
- Never hand-place world in the shared place; units reach it through gate.

Tangible world objects are **edit-time**, not spawned from services on Play.

Break things into **small, named pieces** with maximum control:

- Split a station/prop into **several ProceduralModels** (body, frame, attachments) rather than one mega-model.
- Inside a model, keep **body, hardware, and interaction planes** as separate instances.
- Prefer **ProceduralModel** generators (`OnGenerate`) so Size and attributes in Properties regenerate the object.
- Prefer **EditableMesh** on `MeshPart`s for custom topology: recesses, arches, bevels, anything a box/wedge/cylinder can't do cleanly. Build vertices and triangles, then bake (`AssetService:CreateDataModelContentAsync` + `CreateMeshPartAsync`). Call `parameters.Pause()` before those yielding APIs.
- Use primitive `Part`s only for simple collision, sensors, or hardware that already _is_ a ball/cylinder.
- Never fill a volume with a solid slab and overlay decorations — they z-fight. Either cut the shape into the EditableMesh or abut non-overlapping pieces.
- Never set `BasePart.Position` when assembling; always `CFrame` / `PivotTo` (Position depenetrates and refuses overlaps).
- Play-mode instance edits do not persist — generate and author in Edit.

## Architecture

```
net/net.blink            all networking (Blink IDL)
src/
├── server/
│   ├── main.server.ts   loads systems/, runs the scheduler on Heartbeat
│   ├── net.luau/.d.ts   Blink server output (generated, gitignored)
│   └── systems/         players, data (Lapis), sync (charm-sync), spinners (jecs)
├── client/
│   ├── main.client.ts   loads systems/, runs the scheduler on RenderStepped
│   ├── net.luau/.d.ts   Blink client output (generated, gitignored)
│   ├── state.ts         client atoms (playerData)
│   ├── systems/         sync, spinners, ui
│   └── ui/              Vide components
└── shared/
    ├── loader.ts        require a folder, init → start, register steps
    ├── scheduler.ts     per-frame systems in fixed order
    ├── ecs/             jecs components, world, shared systems (spin)
    ├── data/            Data type (t), DEFAULT_DATA, dataAtom, DataManager
    └── core/            Clock
```

### Loader and systems

A module in `server/systems` or `client/systems` is plain exports, all optional:

```ts
export const order = 30; // lower first; ties by name
export function init() {} // every init runs before any start
export function start() {} // own thread, may yield
export function step(dt: number) {} // per frame, in order
```

`load()` requires every ModuleScript in the folder (skipping `.spec`), runs all `init`s, hands every `step` to the `Scheduler`, then spawns every `start`. A system that throws while being required or in `init` is reported as an error with its traceback (`[loader] <name> failed in <phase>: ...`, raised in its own thread so it shows red and reaches the game's error reports) and dropped, with no step and no start; a throwing `start` is reported the same way. The rest keep loading. Modules import each other directly; register hooks (e.g. `onPlayerAdded`) in `init`. Server order: players 0, data 10, sync 20, spinners 30.

### jecs

- Components are preregistered in `shared/ecs/components.ts` (`jecs.component()`), so any world made after that module loads has them, including test worlds.
- `shared/ecs/world.ts` holds this side's world. Server and client each have their own.
- Systems are functions of `(world, dt)` so specs can pass a fresh world. `spin` runs on both sides.
- Example: the server owns three spinner entities and sends `Spinners` (a full snapshot, 10 Hz, unreliable) over Blink. The client mirrors them into its world, makes a Part per entity (`Model`, destroyed by an `OnRemove` hook) and draws them each frame.

### Blink

- Edit `net/net.blink`; `bun run net` (also build and watch) writes `src/server/net.luau` and `src/client/net.luau`, each with a `.d.ts` (`option Typescript = true`). rbxtsc copies them into `out/`.
- Import with `import * as Net from "../net"`. Server: `Net.X.Fire(player, v)` / `FireAll`; client: `Net.X.On(...)`.
- Use typed structs for game data. Validate every client→server value on the server.

### Charm and charm-sync

- State lives in atoms. Update with a new value (`produce()` / `DataManager.updateData`); never mutate what you read. Studio turns on Charm's `frozen` and `strict` flags.
- Don't yield inside `effect()`.
- Sync (`server/systems/sync.ts`, `client/systems/sync.ts`): the client registers its atoms with `client.addSignals` and fires `SyncReady`; the server answers with `server.addSignalsToClient(player, { [dataSyncKey(id)]: selector })`. `server.connect` sends each player's `SyncPayload[]` through the Blink `Sync` event, typed `unknown`: Blink passes `unknown` as a plain remote argument, so charm-sync's default `fixArrays` handling applies. Removed values arrive as `None` (`isNone`).
- Per-player keys must be unique per player (`data-<userId>`).
- New synced state: add an atom, add it on both sides under the same key.

### Vide

- `tsconfig.json` sets `jsx: "react"`, `jsxFactory: "Vide.jsx"`, `jsxFragmentFactory: "Vide.Fragment"`. Every `.tsx` imports `Vide` (with the biome-ignore comment).
- Components run once. Reactive props are functions: ``Text={() => `${coins()} coins`}``.
- Read a Charm atom with `useAtom(atom)` from `@rbxts/vide-charm`.
- Clean up with `cleanup(() => janitor.Destroy())` inside the component.

### Saving

`server/systems/data.ts`: Lapis collection, one document per player. An `effect` writes every `DataManager` change to the document; play time is stamped before close. In Studio a mock store is used (`USE_MOCK_DATA`). In Studio, where DataStores are unavailable (an unpublished place copy, `game.PlaceId == 0`, or `GetDataStore` throws), Lapis gets an in-memory DataStoreService (`server/data/memory-store.ts`, via `setConfig({ dataStoreService })`) and the server warns that nothing is saved. A live server never uses it: there a DataStore failure stays an error rather than silently not saving. Migrations are append-only.

### Janitor

Use `@rbxts/janitor` for connections and instances. `players.ts` gives each player a Janitor that is destroyed when they leave: `onPlayerAdded((player, janitor) => janitor.Add(...))`.

## Tests

Specs sit beside the code (`foo.spec.ts`, `.spec.tsx` for Vide) and import from `@rbxts/jest-globals`. They run inside Roblox with `gate test`: the running `gate serve` makes a fresh test place from gate's blank template, starts a hidden Studio on it, pushes `test.project.json` into it, runs Jest in Run mode and then kills the Studio and deletes the place. It never touches an open Studio, a copy or Team Create.

- `gate serve` must be running (`bun run serve`); without it `gate test` exits 1 "gate test needs a running gate serve".
- PC: `hearth run -- bun run test` (build, then `gate test`). A test Studio takes one of serve's `maxStudios` slots; with none free `gate test` exits 1, or add `--wait`.
- Exit codes: 0 every test passed, 2 a test failed or a spec file failed to load, 1 the tests couldn't run (no serve, no slot, Studio didn't start, timeout).
- `gate test --json` prints one JSON object: `numPassed`, `numFailed`, `numTotal`, `tests`, `failures`, `suiteErrors`, `error`, `exitCode`.
- gate applies the roblox-ts#3011 RuntimeLib patch to the test push only; `include/` and real places are untouched.
- Specs run on the server: no `LocalPlayer`. Pass players, atoms and sources in.

Details: `.claude/skills/tests/SKILL.md`.

## Local Library Development

Link the library into `node_modules/@rbxts/<lib>/` (directory junction), then rebuild it and `bun run push` here. `gate push` re-reads the project from disk each time, so junctions and `$path`s outside the repo are fine.

To make the project file explicit, point `$path` at the library's real `out/`:

```json
"@rbxts": {
	"$path": "node_modules/@rbxts",
	"<lib>": {
		"$className": "Folder",
		"out": { "$path": "../<lib>/out" }
	}
}
```

## Code Style

- **Biome** formats (tabs, double quotes) and lints with `@rbxts/biome-plugin-roblox-ts` (plugin paths in `biome.json`). Biome also formats Markdown: run `bun run format` after editing docs. `scripts/` has the linter off.
- **ESLint** with `eslint-plugin-roblox-ts` for type-aware rules. `tsconfig.json` sets `"types": ["compiler-types", "types"]`.
- Prefix unused variables with `_`.
- One module per file; file name matches what it does. Keep modules small.
