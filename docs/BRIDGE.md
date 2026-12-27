# Messages between the bistro page and the Windows app

Page side: `web/bistro/desktop.js`. App side: `src/Cuy/dotNet/HomeWindow.cs` and `src/Cuy/dotNet/Features/`. In a browser or on a phone none of this runs.

## Page to app

| Message | Meaning |
| --- | --- |
| `bistro.join {pigId}` | A pig (`kuki`, `ned`, `james`, `glen`, `racuch`) joined the team. The app adds it to the family, free of charge |
| `bistro.snack {item}`, then `feed {item}` | A vegetable from the pantry for the pig on the desktop |
| `pigs.desktopPet {pigId, on}` | Send the pig for a walk on the desktop or call it back. `pigId` is the `id` from `roster`. Two pigs at most |
| `pet`, `clean` | Pet the pig, clean up the droppings |
| `setname {name}` | Name of the first pig, sent once when `needsNaming` is true |
| `settings {action}` | `drag_start`, `drag_move` (move the window), `close` |
| `apply_update` | Download the new version and restart |

## App to page

| Message | Meaning |
| --- | --- |
| `state`, every second | The page reads `needs`, `poops`, `needsNaming`, `roster[{id, namedId}]`, `desktopPigIds`, `update{available, version}` |
| `toast {text}` | A short note to show |

A new message needs a rule in `src/Cuy.Core/Input/Validation/` (see `BistroMessages.cs`) and a step in `tools/qa/paths-test.js`.
