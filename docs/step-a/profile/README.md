# The window's profile file

The look and the tool set of the Fresing ToolBox window come from **one profile file**, not from code, so the window
can grow later into one Fresing gives a customer (owner, 29 Nov 2026). Today there is one profile: Fresing's own,
[`fresing/profile.json`](fresing/profile.json), with the files it names beside it. The rules:
[`profile.schema.json`](profile.schema.json) (JSON Schema 2020-12).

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

In the first build (task A1 of `../plan.md`) the file sits inside the app (`app/window/profiles/fresing/`) and is
checked at every test run. Nothing for other profiles is built now.

Check the example and that broken copies are refused (Python 3.11+, `pip install jsonschema`):

```bash
python3 docs/step-a/profile/check.py
```
