# Cuy – instructions for Claude Code

Read `AGENTS.md` once per session: the rules are there. `README.md` says what is where.

- The game is `web/bistro` (see its README). The Windows app only shows it and lets the pigs walk on the desktop.
- Find code with grep first, then read only the needed lines. Do not read `*.Designer.cs`, `src/Cuy/Resources/animations.xml` or `web/bistro/crystals-data.js` (huge).
- Do what was asked. No extra refactors, no compatibility shims.
- Visual work: render, then look at the picture before saying it is good.
- Final report: at most 15 lines.

Commands on Windows: `powershell -ExecutionPolicy Bypass -File tools/build.ps1` (`-Config Release`, `-NoTests`). Log: `%LocalAppData%\Cuy\logs\cuy.log`, save: `%AppData%\Cuy\save.json`.
