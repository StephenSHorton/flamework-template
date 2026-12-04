# roblox-ts-template

A Roblox game template in roblox-ts: [jecs](https://github.com/Ukendio/jecs) entities, [Blink](https://github.com/1Axen/blink) networking, [Charm](https://github.com/littensy/charm) state with charm-sync, [Vide](https://github.com/centau/vide) UI, [Lapis](https://github.com/nezuo/lapis) saving. No framework. Runs on [Bun](https://bun.sh). For several places see roblox-ts-multiplace-template.

## Setup

```bash
bun install
rokit install          # gate, blink, jest-roblox (rokit.toml)
gate plugin install    # once; restart Studio
```

Put your place id in `default.project.json` (`"servePlaceIds": [123]`). gate won't serve without it.

```bash
bun run serve                   # leave running
bun run build && bun run push   # after each change
```

Edits made in Studio are merged; clashes are refused and listed.

## Layout

- `net/net.blink`: every network event. Generated into `src/server/net.luau` and `src/client/net.luau` on build.
- `src/{server,client}/systems/`: modules loaded at start (`order`, `init`, `start`, `step`).
- `src/shared/ecs/`: jecs components, world and shared systems.
- `src/shared/data/`: saved data shape and atoms.
- `*.spec.ts`: tests, run with `bun run test`.

See `AGENTS.md` for how it fits together.
