# The window's profile file

The look and the tool set of the Fresing ToolBox window come from **one profile file**, not from code, so the window
can grow later into one Fresing gives a customer (owner, 29 Nov 2026). Today there is one profile: Fresing's own,
[`app/window/profiles/fresing/profile.json`](../../../app/window/profiles/fresing/profile.json), with the files it
names beside it. The rules: [`app/window/profiles/profile.schema.json`](../../../app/window/profiles/profile.schema.json)
(JSON Schema 2020-12). Both moved into the app with task 0014 (2 Dec 2026); this page stays as the design study's
description.

It is the **window's own file**, not part of the toolbox format: no other tool reads it. A tool of the profile is
matched with its manifest in the Toolbox folder by its id (`nl.fresing.render`), so the profile never repeats what a
manifest says (the program's path, the types it takes).

| Field | Meaning |
| --- | --- |
| `format`, `version` | `fresing-toolbox-profile`, `1`. A new field is a new version; the app reads only versions it knows |
| `id`, `name` | who the profile is for (`nl.fresing`, "Fresing") |
| `window_title` | the name in the bar ("Fresing ToolBox") |
| `look.mark`, `look.logo` | the app mark in the bar (Ft) and the logo for a dark ground – files beside the profile |
| `look.colours` | bar, ground, cards, text, second text, line, accent, accent as text – `#RRGGBB` |
| `look.fonts` | IBM Plex Sans / Mono (shipped with the app) or the system font |
| `tools` | the tool set, **in order**: `id`, `name`, `line`, `kind` (`web` or `program`), `icon`; a web tool its `url` (https) and `toolbox_folder` (the window hands it the Toolbox folder, trial 1.1); a program where to `download` it; `state` `coming` for a tool not made yet |
| `own_routes` | whether the user may add programs and websites of their own (on; off is for a customer's fixed set later) |

Since task 0014 (A1) the file sits inside the app (`app/window/profiles/fresing/`) and is checked at every test run:
`tests/profile.test.js` checks it with the app's own check (`app/window/profile.js`) and with Python's jsonschema on
the schema, and that both refuse the broken copies the design study's `check.py` listed (and more). Nothing for other
profiles is built now.
