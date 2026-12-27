# Rules for working on Cuy

Code, texts in the game, logs and commits are in **English**. Overview: `README.md`, `ARCHITECTURE.md`.

## Commands

| What | Command |
| --- | --- |
| Rules of the bistro | `node tools/qa/bistro-test.js`, rooms: `node tools/qa/rooms-test.js` |
| Bistro in a browser | `node tools/qa/web-smoke.js [screenshot folder]` (first `npm --prefix tools/qa ci`) |
| Bistro inside the Windows app (simulated) | `node tools/qa/paths-test.js` |
| Core tests | `dotnet test tests/Cuy.Core.Tests/Cuy.Core.Tests.csproj -c Release` (.NET 9 SDK) |
| Windows app compiles (also on Linux) | `dotnet build src/Cuy/Cuy.csproj -c Release -p:EnableWindowsTargeting=true` |

The Windows app cannot run on Linux; a person tests it with `TESTING.md`.

## Rules

- Run the tests that belong to your change before finishing. Never weaken a test to make it pass.
- No new NuGet or npm packages, no frameworks, no build step for the page. No ads, payments, tracking.
- Numbers of the bistro live in `web/bistro/data.js`, numbers of the desktop pig in `assets/data/*.json` or `Balance`, not in the logic.
- Never delete or rename a saved field: `GameState` in C#, `cuy-bistro-1` in the page. Old saves must load.
- The pig never dies.
- The order of the pigs is fixed: Kuki, Ned, James, Glen, Racuch.
- Rules stay apart from drawing (`core.js` runs without a screen), so tests can call them.
- Keep the encoding and line endings of a file (some C# files have a BOM and CRLF).
- Art and sound from others: only CC0 or CC-BY, with a file in `assets/LICENSES/`.
- Do not commit secrets. Do not edit `.github/workflows/` without being asked; it calls `web-smoke.js`, `paths-test.js`, `audio-edge-test.js`, `econ-gate.js` and `lib/layout.selftest.js` by name.

## C# conventions

- `GameState`, `Pet` and `Balance` are partial classes, one file per topic. Time comes from `IClock`, chance from an injected `Random`.
- Log with `BrainController.Log("[Area] text")`. Forms only on the UI thread.
- Messages between page and app: `docs/BRIDGE.md`.
