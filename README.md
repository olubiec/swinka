# Cuy's Veggie Bistro

A cosy pixel game about guinea pigs who run a vegetable restaurant. You grow vegetables, cook, serve guests, decorate and fill in crystal pictures.
It runs on a phone, in a browser and as a small Windows app where the pigs also walk around on the desktop. A gift, without ads, payments or tracking.

## Play

| Where | How |
| --- | --- |
| Phone or browser | Put the folder `web/bistro` on any web server and open it. On a phone choose "Add to Home Screen". |
| Windows | Download `Cuy_v1.zip` or the installer from [Releases](https://github.com/olubiec/swinka/releases), run `Cuy.exe`, double-click the pig. |

The game on the phone and the game on Windows have separate saves. Settings > "Move the game to another phone" makes a code that carries the bistro over.

## The pigs

They join one after another: **Kuki** (garden), then **Ned**, Kuki's best friend (kitchen), then **James** (till), **Glen** (tables) and **Racuch**.
Everybody in the team can go for a walk on the screen: tap to pet, drag to carry. On Windows they walk on the taskbar and on windows.

## What is where

| Folder | What |
| --- | --- |
| `web/bistro/` | The whole game: plain JavaScript, no build step. Start with its `README.md` |
| `src/Cuy/` | The Windows app: the walking pig, the tray icon and the window that shows the bistro (C#, .NET Framework 4.8) |
| `src/Cuy.Core/` | Rules of the desktop pig: needs, age, saves (C#, .NET Standard 2.0) |
| `tests/Cuy.Core.Tests/` | Tests of `Cuy.Core` |
| `assets/` | Pixel art, sounds, music, fonts, numbers (`assets/data`) and licences |
| `tools/` | `build.ps1`, `package.ps1`, art generators (`art/`), browser tests (`qa/`) |
| `docs/` | Concept, messages between page and app, breeds, animations, photos of the real pigs |
| `installer/` | Windows installer |

More detail: [ARCHITECTURE.md](ARCHITECTURE.md). The old game (rooms, farm, market, minigames) and its plans were removed on 27.12.2026; they are in the git history at commit `bb58af7`.

## Build and test

```
powershell -ExecutionPolicy Bypass -File tools/build.ps1      # Windows app + Core tests
node tools/qa/bistro-test.js                                  # rules, a simulated 90-minute game
node tools/qa/rooms-test.js                                   # rooms: furniture, physics, pigs
npm --prefix tools/qa ci && node tools/qa/web-smoke.js        # plays the game in a phone-sized browser
node tools/qa/paths-test.js                                   # the page inside the Windows app
```

Before a release go through [TESTING.md](TESTING.md).

## Windows warns me when I start Cuy (SmartScreen, Smart App Control)

Cuy is a free gift project and the program is not signed with a code-signing certificate (a certificate for a private person in Poland is not available
through Azure Artifact Signing (formerly Trusted Signing), which accepts individuals only in the US and Canada). Because of that Windows may show a warning:

- **SmartScreen:** "Windows protected your PC". Click "More info" and then "Run anyway".
- **Smart App Control (Windows 11) switched on:** the file may be blocked completely, without a "Run anyway" button. Unblocking the file does not help. Either
  turn Smart App Control off in Windows Security, or wait until Microsoft recognises the file. The exact menu path and whether it can be switched back
  depend on your Windows build (not verified).
- **Antivirus false positives:** if an antivirus blocks Cuy, report the file as a false positive at https://www.microsoft.com/en-us/wdsi/filesubmission.
  Cuy uses no packer or obfuscator.

## WebView2 runtime

The bistro window runs in Microsoft Edge WebView2. Windows 11 includes the runtime and most Windows 10 PCs have it. If it is missing, Cuy tells you and the
download page is https://developer.microsoft.com/microsoft-edge/webview2/ (choose "Evergreen").
