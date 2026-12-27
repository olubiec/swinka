# Manual test before giving Cuy away

Run on a second Windows account or in Windows Sandbox, from a fresh unzip of `dist/Cuy_v1.zip`.

| # | Step | Expected |
| --- | --- | --- |
| 1 | Run `Cuy.exe`, pass SmartScreen (More info > Run anyway) | A pig comes out at the taskbar, no error box |
| 2 | Start `Cuy.exe` a second time | No second pig, the window comes to the front |
| 3 | Watch the pig, move the taskbar, set display scale 150 % | It walks on the taskbar and on windows and stays reachable |
| 4 | Pet it, drag it, drop it | Hearts, it follows the cursor, it lands |
| 5 | Double-click the pig | The bistro opens, no black areas, text is sharp |
| 6 | Drag the window by the coin plate, close it with the X | It moves, it closes, the pig stays |
| 7 | Plant, harvest, cook, serve a guest | Coins and stars go up |
| 8 | Hire Kuki, then Ned (Shop > Pigs) | Ned cannot be hired before Kuki; James comes after Ned |
| 9 | Shop > Pigs > Ned > Feed and walk > Walk | Ned comes out onto the desktop; at most two pigs walk; switching it off calls Ned back |
| 10 | Fun > Crystal book, fill part of a picture, close, open again | The crystals are still there |
| 11 | Close Cuy from the tray, start again | Coins, team and pictures are kept |
| 12 | Start a fullscreen game or video | The pig hides and comes back afterwards |
| 13 | Tray: sounds off, Start with Windows on and off | Works as named |
| 14 | `Cuy.exe --selftest` | Exit code 0 |
| 15 | Start over a save made by an older version | The pig and its name are kept |

On a phone: open the page, add it to the home screen, play with sound, turn on flight mode and open it again.
