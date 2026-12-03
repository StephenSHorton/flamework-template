# Flamework Template

👋 Hey! This is a pre-configured template you can use for your projects that use [Flamework](https://fireboltofdeath.dev/docs/flamework/).

For further information on how to use Flamework in your project, please see [here](https://fireboltofdeath.dev/docs/flamework).

## Setup

```bash
bun install
cargo install --git https://github.com/StephenSHorton/gate gate
gate plugin install   # once; restart Studio
```

Put your place id in `default.project.json` (`"servePlaceIds": [123]`). gate won't serve without it.

```bash
bun run serve                   # leave running
bun run build && bun run push   # after each change
```

Edits made in Studio are merged; clashes are refused and listed.
