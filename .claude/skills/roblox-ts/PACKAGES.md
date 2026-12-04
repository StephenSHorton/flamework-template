# Packages in this template

| Need              | Package                              | Notes                                                       |
| ----------------- | ------------------------------------ | ----------------------------------------------------------- |
| Entities          | `@rbxts/jecs`                        | ECS. Components in `src/shared/ecs/components.ts`.          |
| Networking        | Blink (tool, not npm)                | `net/net.blink` → `src/{server,client}/net.luau` + `.d.ts`. |
| State             | `@rbxts/charm`                       | Atoms for data, UI and player state.                        |
| State sync        | `@rbxts/charm-sync`                  | Server → client patches over the Blink `Sync` event.        |
| UI                | `@rbxts/vide`, `@rbxts/vide-charm`   | JSX via `Vide.jsx`; `useAtom` reads a Charm atom in UI.     |
| Saving            | `@rbxts/lapis`                       | Session-locked DataStore documents.                         |
| Immutable updates | `@rbxts/immut`                       | `produce()` for atom updates.                               |
| Cleanup           | `@rbxts/janitor`                     | Connections, instances, per-player cleanup.                 |
| Validation        | `@rbxts/t`                           | Saved-data shape. Never for network data (Blink checks it). |
| Services          | `@rbxts/services`                    |                                                             |
| Tests             | `@rbxts/jest`, `@rbxts/jest-globals` | Dev only; kept out of the place by `globIgnorePaths`.       |

Not used here: Flamework, Roact, Maid, remo/net, Reflex/Rodux, Squash.

Install with `bun add <pkg>`. A package that ships Luau with a `.d.ts` works as is.
