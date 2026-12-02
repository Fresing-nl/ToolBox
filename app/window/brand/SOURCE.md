# Where the window's brand files come from (task 0014)

Copied **unchanged**; never edited here. Brand rules: `smholte/Fresing` `brand/Fresing-Brand-Specification.md` §2–5.

| File | From | SHA-256 |
| --- | --- | --- |
| `fresing-logo_compact_reversed.svg` | the Fresing logo for a dark ground, as task 0013 copied it into `docs/step-a/profile/fresing/` (commit `8d4820d`, 29 Nov 2026) from Fresing Render's public landing page (`site/brand/` of `Fresing-nl/CAD-render-animation`) | `995bff03c0ddb89b00483e1efe1d9384337059170df64267b4cf4553f0c378f7` |
| `fonts/IBMPlexSans-Regular-Latin1.woff2` | IBM Plex Sans 400, Latin-1 part, as task 0013 copied it into `docs/step-a/screens/fonts/` (commit `8d4820d`) from the same landing page | `b5ad7bd39f996144915f0ad9849a90183b27d8c28ad97ed98af5b1bebc51f6b1` |
| `fonts/IBMPlexSans-SemiBold-Latin1.woff2` | IBM Plex Sans 600, the same way | `fff0ab3a88b0b4aa0b693e4f0201359a15183b08e3fa5696d1918d8f0ade8ad5` |
| `fonts/IBMPlexSans-Bold-Latin1.woff2` | IBM Plex Sans 700, the same way | `914f1400f363e636b6f9cc7965aa807ff01e93586e1437617525cba0a62aa78d` |
| `fonts/IBMPlexMono-Medium-Latin1.woff2` | IBM Plex Mono 500, the same way | `41201b658a328b9d00368215c2f1102770f80b15952ab82631e4006255e6365d` |
| `fonts/OFL-IBM-Plex.txt` | the fonts' licence (SIL Open Font License 1.1), the same way | `7e6b2818edbd8f6a01ae80641cc8f16a51080d08fb4e532be3a0b6f74adb07da` |

The profile `../profiles/fresing/` holds the same logo (`tests/profile.test.js` checks they are the same bytes) and
the Ft mark, which is this repository's own (`brand/ft-app-icon.svg`).

**Not yet checked against the brand master.** The task asks for these files from `smholte/Fresing` `brand/logo/`.
The worker of task 0014 (2 Dec 2026) could not read that repository: attaching it to the session was refused, as it
was for tasks 0004 and 0013. The files above are the ones the earlier tasks took from Fresing's public landing page.
To check: compare `fresing-logo_compact_reversed.svg` with `smholte/Fresing` `brand/logo/` (SHA-256 above); if the
master differs, copy the master over both copies (here and in the profile) and write its commit here.
