# 0019 – toolbox-format: the new addresses after the move to Fresing-nl

**Who:** worker · **Status:** done – pull request waiting for the owner · **Lane:** Format
**Repository it changes:** `Fresing-nl/toolbox-format` · **Branch:** `task/0019-new-addresses`
**Started by:** (chat / date) · **Model:** Sonnet · Low (texts and addresses) · **Merge:** lead review before merge – a pull request the owner merges

## Goal

The format repository's pages and texts point to where things are now, so nobody lands on an old address or
gives the trial page an old one.

## Background

On 1 Dec 2026 the owner moved `ToolBox`, `toolbox-format`, `CAD-render-animation` and `house-scene-format` from
`smholte` to the organization `Fresing-nl`. GitHub forwards old git, web, release and API addresses; GitHub Pages it
does not. The owner's own site `smholte.github.io` has a `404.html` that sends old Pages links on to
`fresing-nl.github.io` (Fresing Render lead, 1 Dec), but the trial page's own idea of its address (`URL_HERE`) is
still the old one. Not moved: `smholte/house-planner` and its page `https://smholte.github.io/house-planner/`,
`smholte/Fresing`, `smholte/lead-post`.

This changes **no rule**, so no neighbour review and no new version or tag. What belongs to the format's contract –
the schemas' `$id`, the sample tools' `homepage`/`url` (`tools/make_samples.py`, `samples/`) and the example in
`FORMAT.md` – waits for format 0.3 (the 0.3 wish list in `TASKS.md`).

## The work

1. Check that `https://fresing-nl.github.io/toolbox-format/trial/` answers with the trial page (it should; Pages
   moved with the repository). If it does not, stop with "WAITING FOR YOU:" – the owner may have to turn Pages on.
2. `trial/index.html`: `URL_HERE` → `'https://fresing-nl.github.io/toolbox-format/trial/'`.
3. `index.html`: the GitHub link → `https://github.com/Fresing-nl/toolbox-format`.
4. `README.md`: the trial address (step 1 of "Try it on your PC"), the Windows-checks link
   (`https://github.com/Fresing-nl/toolbox-format/blob/main/tools/windows-checks.ps1`) and the `house-scene-format`
   link (`https://github.com/Fresing-nl/house-scene-format`). Add one line under "Try it on your PC": the page moved
   on 1 Dec 2026, so a browser that used the old address asks for the folder once more.
5. `CLAUDE.md` of the format: the home address (`github.com/Fresing-nl/ToolBox`), Fresing Render
   (`Fresing-nl/CAD-render-animation`), `Fresing-nl/house-scene-format`; in "Things learned" the line about Chrome's
   folder permission: the site is now `https://fresing-nl.github.io`, and a move of the Pages address loses it.
6. Leave the history as it is: `CHANGELOG.md`, `FORMAT.md` (including section 14's title), comments in `tests/`,
   `tbf/names.py`, `tools/windows-checks.ps1`.
7. Run the tests (that repository's `CLAUDE.md`), push the branch, open a pull request through the GitHub REST API,
   wait for its checks to be green.
8. Fill in the report below; `TASKS.md`: 0019 to "done – pull request #N waiting for the owner". Push both to `main`
   of `Fresing-nl/ToolBox`. End with one line "WAITING FOR YOU:" and the owner's merge steps (below).

## Done when

- [ ] The new trial address answers (checked in step 1)
- [ ] The five files above changed, nothing else in the format
- [ ] Tests pass locally and on GitHub (the pull request's checks)
- [ ] Pull request open, owner's steps given
- [ ] Report below filled in

## The owner's steps (to give in the report and in the last line)

1. Open the pull request's address (the worker gives it).
2. Click **Merge pull request**, then **Confirm merge**. *You should see:* "Pull request successfully merged and
   closed".
3. A minute later open `https://fresing-nl.github.io/toolbox-format/trial/`. *You should see:* the trial page. It
   asks for the `Toolbox` folder once more (the browser's permission belonged to the old address).

## Not in this task

Schemas' `$id`, samples, `tools/make_samples.py`, `FORMAT.md` (format 0.3). Any file in `Fresing-nl/ToolBox` other
than `TASKS.md` and this task file. Never `smholte/house-planner-dev`.

---

## Report (filled in by the chat that did the task)

**Chat / date:** worker chat, Claude Code on the web, 1 Dec 2026

**What changed:** pull request https://github.com/Fresing-nl/toolbox-format/pull/3 (branch `task/0019-new-addresses`): `trial/index.html` (`URL_HERE`), `index.html` (GitHub link), `README.md` (trial address, Windows-checks link, `house-scene-format` link, one line that the page moved), `CLAUDE.md` (home, Fresing Render, `house-scene-format`, the Chrome permission line). Nothing else.

**Tested and measured:** locally on Linux: samples check OK, `check.py` OK, pytest 301 passed, 2 skipped. On GitHub (the pull request): all checks green (Linux, Windows Python 3.11 and 3.13, Windows checks script).

**Open points / follow-up tasks:** step 1 NOT done: the trial address could not be checked from this container (the proxy refused it, 403), so it is unverified. The owner opens it after merging; if it is not the trial page, Pages may need turning on.
