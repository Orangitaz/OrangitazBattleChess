# OrangitazBattleChess

Chess where every capture is fought out. Each piece attacks in its own way (pawns jab, knights charge, bishops cast, rooks slam, queens whirl, kings smash) and each captured piece dies in its own way. Play the computer at four levels: Easy, Normal, Hard and Insane. Runs in any browser and builds as an Android app, the same way as OrangitazCribbage and OrangitazSpades.

## Play it

Open `battlechess.html` in any browser. It is a single self-contained file with no dependencies: the chess rules and the computer opponent are inside it, so it works offline.

Tap a piece, then tap where it should go. Dots show legal moves, a red ring shows a capture.

## Features

- Full rules: castling, en passant, promotion (with a picker), check, checkmate, stalemate, draw by repetition, the 50-move rule and insufficient material
- **Four opponent levels** (see below), changeable at any time; the change applies from the opponent's next move
- **Battle animations** on every capture, with sparks, screen shake and synthesized sound. Switch animations and sound off in the side panel
- Play White, Black or random; the board turns to face you
- Undo, move list, captured-pieces display, last-move and check highlighting
- **Save and resume**: the game is saved after every move, so if the app is closed or Android stops it, it picks up where you left off
- **Android**: the back button asks before leaving, vibration on captures, and the screen can be kept on while you play (both switchable)
- In-app update check (see Updates)

## The opponent

The engine is written from scratch (no libraries): 8x8 array board, legal-move generation, alpha-beta search with a transposition table, quiescence search, null-move pruning, late-move reductions, killer and history move ordering, and an evaluation of material, piece placement and the bishop pair. It runs in a Web Worker so the screen never freezes.

| Level | How it plays |
|---|---|
| Easy | Looks one move ahead, adds random noise to its choices, and plays a random legal move about 1 time in 5 |
| Normal | Looks two moves ahead (plus captures) with a little noise |
| Hard | Searches 4 moves deep (about 2 seconds at most); picks varied moves for the first few moves of the game |
| Insane | Searches up to 12 moves deep with a 5 second limit per move, so it gets stronger the faster your phone is |

Insane is a strong club-level opponent, not Stockfish. The limits are in `CFG` inside `battlechess.html`.

## iPhone and other browsers (web version)

Every push to `main` publishes the game to GitHub Pages (workflow "Publish web version"; needs Settings, Pages, Source = GitHub Actions). On an iPhone, open `https://orangitaz.github.io/OrangitazBattleChess/` in Safari, tap Share, then **Add to Home Screen**. It then opens full-screen like an app and works offline.

## Android

The `app/` folder is a small WebView wrapper (Kotlin, min Android 8.0). At build time `battlechess.html` is copied in as the app's page, so the game has one source of truth. Links that leave the game, such as the update Download link, open in your browser.

### Get an APK from GitHub

- **On demand:** Actions tab, "Build Android APK", "Run workflow". When it finishes, download the `OrangitazBattleChess-<version>-apk` artifact from the run page (it is a zip containing the APK).
- **As a release:** bump the version with `scripts/release.sh` (below) and push. GitHub builds the APK and publishes the release by itself, using your release notes as the description. The APK file name includes the version: `OrangitazBattleChess-1.0.0.apk`.

The workflow runs the tests first and only builds the APK if they pass.

### Signing (do this once before your first real release)

To update an installed app in place, every build has to be signed with the same key. Use the same key as your other apps: in this repo's Settings, Secrets and variables, Actions, add the four secrets

- `KEYSTORE_BASE64`: `base64 -w0 release.jks` of your existing keystore
- `KEYSTORE_PASSWORD`
- `KEY_ALIAS`: the alias of that key in the keystore
- `KEY_PASSWORD`

Keep `release.jks` somewhere safe and never commit it. Without these secrets the APK is signed with a throwaway debug key: it installs, but a later build signed with a different key can't update it in place.

## Updates

The app shows its version at the bottom of the side panel, checks this repo's latest release once a day on launch, and has a "Check for updates" link. When a newer release is published it shows "Update available" with the release notes and a download link. The repo must be public for the check to work; if it can't reach GitHub the app shows "Couldn't check for updates" and keeps working.

### Releasing a new version

```
scripts/release.sh 1.0.1 "What changed, in a sentence"
git push origin main
```

The script sets the version in `battlechess.html` and `version.json` together, writes your notes into `version.json`, runs the tests and commits. After the push, the "Build Android APK" workflow does the rest:

- **Automatically:** it runs on every push to `main` that changes the game or the app, and also checks every 6 hours as a safety net. If the version has no GitHub Release yet, it runs the tests, builds the signed APK and publishes the release, with the APK attached as `OrangitazBattleChess-<version>.apk` and as `OrangitazBattleChess.apk` (a permanent link: `https://github.com/Orangitaz/OrangitazBattleChess/releases/latest/download/OrangitazBattleChess.apk`).
- **Right away:** Actions tab, "Build Android APK", "Run workflow", tick **publish**. Running it without the tick only builds a downloadable APK and publishes nothing.
- **By tag:** pushing a tag like `v1.0.1`, or publishing a release in the browser, also works; the build attaches the APK to it.

A release is never published if the version in `battlechess.html` and `version.json` disagree, or if a tag doesn't match them. GitHub pauses scheduled workflows after 60 days with no activity in the repo; running the workflow once by hand wakes it up again.

## Tests

```
node --test tests/battlechess.test.js
```

Needs Node 18 or newer, nothing to install. It checks move generation against standard perft counts, castling, en passant and promotion, make/unmake and hashing, checkmate, stalemate, repetition and insufficient material, that every level finds a mate in one and always plays legal moves, that Insane searches deeper than Hard within its time limit, and that the version in the page matches `version.json`. It also runs in GitHub Actions before every build.

## Layout of the code

`battlechess.html` holds the page. The chess engine is the `<script id="engine" type="text/plain">` block: the page runs it on the main thread for the rules and, built into a Blob, in a Web Worker for the AI. The tests load that block directly in Node. The rest is the board, the animations and the Android hooks (`window.battlechessBack`, `AndroidBridge`).
