# Window features

Each class here handles some of the messages that the page in `web/bistro` sends, and adds its part to the state the page gets every second.

1. Create a class that inherits `HomeFeatureBase`. It is found by reflection, there is no list to edit.
2. Handle messages in `HandleMessage` and return `true` when the message was yours. Add the message rule in `src/Cuy.Core/Input/Validation/`.
3. Describe the message in `docs/BRIDGE.md`.
