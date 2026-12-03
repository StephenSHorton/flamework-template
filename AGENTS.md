# AGENTS.md

This file provides guidance to agents working in this repository.

## Project Overview

This is a Roblox game project using **roblox-ts** (TypeScript for Roblox) and **Flamework** (a TypeScript framework for Roblox game architecture).

## Commands

```bash
# Install dependencies
bun install

# Build (compile TypeScript to Luau)
bun run build

# Watch mode (hot reload during development)
bun run watch

# Lint and format
bun run lint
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

There is no CI on PRs or pushes (saves GitHub Actions minutes). Before opening or merging a PR, or pushing to main, run these locally and make sure they all pass:

```bash
bun install --frozen-lockfile
bunx biome ci .
bun eslint src/
bun run build
```

`bun run lint` auto-fixes; the commands above are the non-writing checks.

## World geometry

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

### Directory Structure

```
src/
├── client/           # Client-side code (StarterPlayerScripts)
│   ├── components/   # Client Flamework components
│   ├── controllers/  # Flamework controllers (singletons)
│   └── runtime.client.ts
├── server/           # Server-side code (ServerScriptService)
│   ├── components/   # Server Flamework components
│   ├── services/     # Flamework services (singletons)
│   └── runtime.server.ts
└── shared/           # Shared code (ReplicatedStorage)
    ├── components/   # Shared Flamework components
    └── network.ts    # Flamework networking definitions
```

### Flamework Pattern

- **Services** (`@Service`) - Server-side singletons for **generic, reusable capabilities**
- **Controllers** (`@Controller`) - Client-side singletons for input/UI
- **Components** (`@Component`) - Tag-based behavior attached to instances, **self-contained orchestrators**
- **Networking** - Type-safe RemoteEvents/Functions, **scoped per feature/component**

## Composable Architecture (Core Principle)

This project follows a **composable architecture** pattern. This is the guiding principle for all system design.

### The Pattern

**Components are self-contained orchestrators:**

- A component owns ALL logic for its feature (state management, rules, events, etc.)
- Components reach out to generic services only for capabilities they don't own
- Components should NOT delegate feature logic to feature-specific services

**Services are generic, reusable capabilities:**

- Services should be domain-agnostic (e.g., `TeleportService`, not `LobbyService`)
- A service shouldn't know about specific features that use it
- Services provide "verbs" that any system can use

### Two-Tier Module Design

| Layer    | Location           | Purpose                                                                                |
| -------- | ------------------ | -------------------------------------------------------------------------------------- |
| **Core** | `src/shared/core/` | Game-agnostic reusable modules (Health, Inventory, Damageable, ResourceProducer, etc.) |
| **Game** | `src/shared/game/` | Project-specific modules that compose Core modules                                     |

Core modules should never reference Game modules. Game modules compose and extend Core modules for project-specific behavior.

### Example

**❌ Wrong (tightly coupled):**

```
LobbyComponent → LobbyService (lobby-specific)
ShopComponent → ShopService (shop-specific)
QuestComponent → QuestService (quest-specific)
```

**✅ Correct (composable):**

```
LobbyComponent (self-contained)
├── Player tracking, countdown, rules
└── When ready → TeleportService.teleportGroup(players, destination)

ShopComponent (self-contained)
├── UI state, item display, purchase validation
└── When purchasing → CurrencyService.deduct(player, amount)

QuestComponent (self-contained)
├── Progress tracking, completion checks
└── When complete → RewardService.grant(player, rewards)
```

### Benefits

1. **Components are drop-in** - Add the component, it works
2. **Services are reusable** - `TeleportService` works for lobbies, parties, dungeons, etc.
3. **Easier to test** - Mock generic services, test component logic in isolation
4. **Clearer ownership** - "Lobby does lobby things, teleport service teleports"

### Event-Based Communication

Components communicate through events/signals, not direct method calls on each other:

**1. Direct Callbacks (local, same context)**
Use callback functions or signal instances when modules share a context or have a natural parent-child relationship.

**2. Global Event Bus (cross-system, decoupled)**
Use for communication across unrelated systems (e.g., "player died" → UI death screen, scoring system, respawn timer all react independently).

**Rule of thumb:** If you'd need to hunt for a reference just to talk to something, use the event bus instead.

### No Direct State Mutation

Modules expose public methods or raise signals. No module should reach into another module and set its fields directly. This keeps ownership clear and makes networked state easier to reason about.

### Networking Scope

Each feature/component owns its networking:

```typescript
// src/shared/network/lobby.ts - Lobby-specific events
export const LobbyEvents = Networking.createEvent<
  { leave: () => void },
  { playerJoined: (), playerLeft: (), countdown: (seconds: number) => void }
>();
```

NOT a monolithic `network.ts` with all events mixed together.

### Decision Guide

When designing a new system, ask:

| Question                                      | If Yes →                      |
| --------------------------------------------- | ----------------------------- |
| Is this logic specific to one feature?        | Put it in the component       |
| Could multiple features use this?             | Make it a generic service     |
| Does the service name include a feature name? | Rename to be generic          |
| Does the component delegate its core logic?   | Refactor to be self-contained |

### Runtime Initialization

Both `runtime.client.ts` and `runtime.server.ts` use `Flamework.addPaths()` to register components/services/controllers, then call `Flamework.ignite()` to start.

### Networking Setup

Network events and functions are defined in `src/shared/network.ts` using `Networking.createEvent<>()` and `Networking.createFunction<>()`. Client and server import from `src/client/network.ts` and `src/server/network.ts` respectively to get typed event handlers.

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

- Uses **Biome** for formatting (tabs, double quotes) plus `@rbxts/biome-plugin-roblox-ts` for roblox-ts Grit rules. Plugin paths are listed in `biome.json` (as of Biome 2.5.9, `extends` plugin paths resolved relative to the project, not the package). Biome also formats Markdown, so run `bun run format` after editing docs. Node helper scripts under `scripts/` have the linter disabled so those Grit rules do not rewrite `child_process.spawn`.
- Uses **ESLint** with `eslint-plugin-roblox-ts` for the type-aware rules Biome plugins cannot express. `tsconfig.json` sets `"types": ["compiler-types", "types"]` so `@rbxts/biome-plugin-roblox-ts` is not picked up as a type package.
- Unused variables should be prefixed with `_`
- JSX uses Roact syntax (`Roact.createElement`)
- **One module per file.** File name matches the primary export.
- **Keep modules small.** If a module is doing two distinct things, split it.

## Charm 0.11

Studio enables `flags.frozen` and `flags.strict` automatically.

- Never mutate a value you just read from an atom. Update through `produce()` / `DataManager.updateData` so the setter receives a new table.
- Do not yield inside `effect()`. `doc.write` is an in-memory Lapis buffer write and must stay sync.
- `peek()` was renamed to `untracked()`.

## Cleanup with Maid

Use `@rbxts/maid` for managing connection cleanup. Never manually track `RBXScriptConnection` objects.

### Pattern for Components/Services

```typescript
import Maid from "@rbxts/maid";

@Component({ tag: "Example" })
export class ExampleComponent extends BaseComponent<Attrs, Model> {
    private readonly maid = new Maid();

    onStart() {
        // Add connections to maid
        this.maid.GiveTask(
            someEvent.Connect(() => { ... })
        );
    }

    destroy() {
        this.maid.DoCleaning();
        super.destroy();
    }
}
```

### Per-Entity Cleanup (e.g., per-player)

When tracking connections for dynamic entities (players, NPCs, etc.), use a Map of Maids:

```typescript
private readonly maid = new Maid();              // Component lifetime
private readonly playerMaids = new Map<Player, Maid>();  // Per-player

private onPlayerJoin(player: Player) {
    const playerMaid = new Maid();
    this.playerMaids.set(player, playerMaid);

    playerMaid.GiveTask(
        player.CharacterRemoving.Connect(() => { ... })
    );
}

private onPlayerLeave(player: Player) {
    const playerMaid = this.playerMaids.get(player);
    if (playerMaid) {
        playerMaid.DoCleaning();
        this.playerMaids.delete(player);
    }
}

destroy() {
    for (const [_, playerMaid] of this.playerMaids) {
        playerMaid.DoCleaning();
    }
    this.maid.DoCleaning();
    super.destroy();
}
```

### In Roact Components

```typescript
useEffect(() => {
    const maid = new Maid();

    maid.GiveTask(Events.something.connect(() => { ... }));

    return () => maid.DoCleaning();
}, []);
```
