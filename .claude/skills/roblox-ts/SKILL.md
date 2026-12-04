---

name: roblox-ts
description: Write Roblox games in TypeScript with roblox-ts in this template (jecs, Blink, Charm, Vide). Use for roblox-ts code, tsconfig and project files, compile errors, TypeScript-to-Luau differences and @rbxts packages.
---

# roblox-ts

roblox-ts compiles `src/**/*.ts(x)` to Luau in `out/`. `.luau` files in `src/` are copied to `out/` as is, and a `.d.ts` beside one types it for imports. That is how the Blink output is used.

Template stack and layout: see `AGENTS.md`. Commands: `bun run build`, `bun run watch`, `bun run test`.

## Gotchas

- Arrays are 0-based in TS and compile to 1-based Luau. Use `.size()`, not `.length`.
- `undefined`, never `null`. `===` only. No `for...in`, no `typeof x === "object"` checks on Roblox values: use `typeIs` / `classIs`.
- Objects with dynamic keys: use `Map` / `Set`.
- Methods declared with method syntax are called with `:` (self). Functions stored in a table you call with `.` need property syntax: `step?: (dt: number) => void`.
- No decorators, no `export default`; use named exports or `export =`.
- `require(moduleScript)` exists for loading by instance (see `src/shared/loader.ts`).
- Async functions return a Promise (`include/Promise.lua`). Catch rejections.
- JSX is Vide: `import Vide from "@rbxts/vide"` in every `.tsx` file (with the biome-ignore comment), lowercase class names (`<frame>`, `<textlabel>`), and functions for reactive props (`Text={() => ...}`).

## References

- [SETUP.md](SETUP.md): tsconfig and project file options
- [TYPESCRIPT.md](TYPESCRIPT.md): supported TS features and limits
- [ROBLOX_API.md](ROBLOX_API.md): typed Roblox API patterns
- [PACKAGES.md](PACKAGES.md): the packages this template uses
- [BUILD.md](BUILD.md): compiling and output
- [MIGRATION.md](MIGRATION.md): Luau to TS
- [BEST_PRACTICES.md](BEST_PRACTICES.md)
