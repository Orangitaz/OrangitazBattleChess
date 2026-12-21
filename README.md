# OrangitazBattleChess

Chess where every capture is fought out. Each piece attacks in its own way (pawns jab, knights charge, bishops cast, rooks slam, queens whirl, kings smash) and each captured piece dies in its own way. Play the computer at four levels: Easy, Normal, Hard and Insane. Runs in any browser and builds as an Android app, the same way as OrangitazCribbage and OrangitazSpades.

## Play it

Open `battlechess.html` in any browser. It is a single self-contained file with no dependencies: the chess rules and the computer opponent are inside it, so it works offline.

Tap a piece, then tap where it should go. Dots show legal moves, a red ring shows a capture.

## Features

- Full rules: castling, en passant, promotion (with a picker), check, checkmate, stalemate, draw by repetition, the 50-move rule and insufficient material
- **Four opponent levels** (see below), changeable at any time; the change applies from the opponent's next move
- **Hint button**: the engine picks a good move, highlights it on the board and says why in a few words ("develops your knight", "wins the knight", "puts the king in check"). Hints are counted in your stats
- **Mistake marks and "Undo my mistake"**: each of your moves is compared with the engine's best move. A move that costs about 1.5 pawns or more is marked `?`, 3.5 or more `??`, in the move list. "Undo my mistake" takes the game back to just before your latest marked move so you can try again (plain Undo still takes back one turn). Switch the marks off with "Mark my mistakes"
- **Evaluation bar** (off by default; turn it on in the Menu): who the engine thinks is ahead, as a bar above the board and a number ("White +1.3", "Black +0.4", mates as "White +M3")
- **Stats screen**: games, won/lost/drawn (overall and per level), win rate, win streak, pieces taken and lost, fastest win, longest game, hints used and moves taken back. Saved on the device; Reset needs two taps
- **Battles, not just captures**: every capture is a fight. Bigger victims fight longer (a pawn dies in one blow, a queen takes four), the victim hits back in its own way, and both pieces get a health bar, so a pawn that takes a queen walks away with a sliver of health. Same pieces meet with a clash in the middle, and a big upset gets a caption ("Pawn fells the Queen!"). Each attacker still strikes its own way and each victim dies its own way. Effects are drawn with shapes, with sparks, screen shake and synthesized sound. Switch animations and sound off in the Menu
- Play White, Black or random; the board turns to face you
- **Layout**: the board, then under it the move list on the left and, on the right, a Hint tile (Hint, Undo my mistake, Undo) above a Menu tile. The Menu opens a sheet with the opponent level, Play as, the switches (animations, sound, vibration, keep screen on, mark my mistakes, evaluation bar), New game, Stats and the version/update check. On a wide screen the tiles sit in a column beside the board
- **Retro pixel pieces and big fight scenes**: pieces are little 16 x 16 pixel-art characters (a helmeted soldier, a horse, a mitred bishop, a castle tower, a queen and a king in red and blue trim or black and gold). Each capture can cut to a big stage where the two fight at large size, with a finishing move of its own for some pairings: a pawn leaps and fells a queen, a rook stomps, a king kicks a pawn clear off the stage, a bishop calls down lightning, a knight leaps over a queen, queens whirl. Both are in the Menu (Piece style: Retro pixel or Classic; Big fight scenes on or off)
- **A finishing move for every pairing**: all 30 attacker-versus-victim combinations have their own attack (dash, leap, uppercut, smash, stomp, whirl, lightning, orb volley, beam, throw, joust) and their own way of dying (topple, shatter, ash, launch, vanish, sink, explode). Captions appear for big upsets
- **Fight speed and skip**: Fast, Normal or Full in the Menu, and a tap anywhere during a fight skips to the end
- **Sound**: every piece has its own voice when it strikes and when it falls (blade ting, horse whinny, magic zap, stone crash, queen chime, king horn), and there is an optional looping chiptune (Menu, Music; off by default)
- **Two players on one phone**: Menu, Play against, A friend on this phone. The board turns to face whoever is up (switch that off if you prefer it fixed), Undo takes back one move, and the game is saved like any other. Two-player games are not counted in your stats
- **Opening names**: the move list shows the name of the opening as you play it (about 70 openings and variations, from the Ruy Lopez to the London System)
- **Board themes**: Wood, Marble, Night, Forest and Rose
- **Hint options**: Full (the move and why) or Gentle (only the piece to move and the idea behind it), and a limit of Unlimited, 5, 3 or 1 hints per game
- **Daily puzzle**: Menu, Daily puzzle. A new puzzle every day: mate in 1, mate in 2, or find the quiet move that wins material (140 puzzles, each checked by the engine), with a streak and best streak in the Menu and in Stats. A wrong move is taken back and after two misses the answer is shown. Puzzles never touch a game in progress; "Back to my game" returns to it
- **Game review**: when a game ends tap Review (or Menu, Review game). Step through the whole game on a board with the engine's score for every move, with ?/?? marks for both sides, your average loss per move, and jumps to your biggest mistake, the opponent's biggest mistake and the turning point
- **Animated pixel pieces**: on the fight stage the pieces breathe while they wait, every piece has its own strike pose (sword thrust, rearing horse, raised arms with glowing orbs, a punching fist, a wand with a star, a raised sword), and any piece flashes red with shut eyes when it is hit and turns grey when it takes the killing blow. Each piece also has a little trick while it waits (the queen's crown sparkles, the rook flies a flag, the knight blinks, the bishop's jewel glints), and now and then a piece on the board does it too. On the board the pieces take little steps and bob as they walk to their square
- **Copy game**: Menu, Copy game (or Copy on the review screen) puts the whole game on the clipboard in PGN, the standard format that chess sites and programs read, with the result. If the phone won't allow copying, the text is shown in a box to select and copy
- **Classic pieces** (the earlier hand-drawn vector set, still available): every piece is a vector drawing (no font needed), shaded ivory for White and dark wood for Black, so they look the same on every phone and stay sharp at any size, including the captured-piece trays and the promotion picker
- Undo, move list, captured-pieces display, last-move and check highlighting
- **Save and resume**: the game is saved after every move, so if the app is closed or Android stops it, it picks up where you left off
- **Android**: the back button asks before leaving, vibration on captures, and the screen can be kept on while you play (both switchable)
- In-app update check (see Updates)

## The opponent

The engine is written from scratch (no libraries): 8x8 array board, legal-move generation, alpha-beta search with a transposition table, quiescence search, null-move pruning, late-move reductions, killer and history move ordering, and an evaluation of material, piece placement and the bishop pair. It runs in a Web Worker so the screen never freezes.

| Level | How it plays |
|---|---|
| Easy | No lookahead: judges the position straight after its own move (it still notices a move that mates), a little noise, and a random legal move about 35% of the time |
| Normal | Looks 1 half-move ahead (its own move, then the captures that follow), a little noise, and a random move about 15% of the time |
| Hard | Looks 3 half-moves ahead (its move, your reply, its follow-up; 2 seconds at most), a random move about 5% of the time, varied openings |
| Insane | Looks up to 8 half-moves ahead with a 5 second limit per move, so it gets stronger the faster your phone is; no random moves, varied openings |

A half-move is one move by one side (White's move, or Black's reply). 

Insane is a strong club-level opponent, not Stockfish. The settings are in `CFG` inside `battlechess.html`: `depth` (half-moves ahead), `noise` (up to that many hundredths of a pawn added to each move's score) and `rand` (the chance of a random move). The hint, the evaluation bar and the mistake marks use a separate search that runs in its own worker (about 0.35 s per position for the bar and marks, 1.5 s for a hint) and only while the opponent is not thinking, so they never take time from the opponent.

### How strong are the levels?

`node tests/calibrate.js <levelA> <levelB> [games]` plays the levels against each other (colours alternate, random 4-ply openings, win = 1, draw = 1/2) and prints the score. Measured on a server CPU (Insane gets less depth on a slow phone; its full limit is 5 seconds, the matches below used less so they finished):

| Match | Result |
|---|---|
| Normal vs Easy | 78 wins, 2 losses in 80 games (97.5%) |
| Hard vs Normal | 79 wins, 1 loss in 80 games (98.8%) |
| Insane vs Hard | 28 wins in 28 games |

In rating terms each step is at least 600 points (a 90% score is about 380 points, 95% about 510, 97.5% about 630), so the four levels run from "a beginner can win" to "a strong club player would have to be careful", with big steps between them. These are gaps between the levels, not ratings against humans: nothing here was measured against people. The reference player (`ref`, a 2-half-move searcher with some noise and a random move 1 time in 10) beats Easy 60–0 and Normal about 85%, if you want a fixed yardstick. To try your own setting, pass it in full instead of a name, for example `node tests/calibrate.js n:2:60:0.05 normal 40` (fixed depth, noise, chance of a random move) or `i:4:1000 hard 40` (search depth, milliseconds). `INSANE_MS=800` shortens Insane's time limit so a match finishes sooner.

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

The app shows its version at the bottom of the Menu, checks this repo's latest release once a day on launch, and has a "Check for updates" link. When a newer release is published it shows "Update available" with the release notes and a download link, and a pulsing red dot appears on the Menu tile so you notice it. The dot is remembered between launches and disappears once you install the update. The repo must be public for the check to work; if it can't reach GitHub the app shows "Couldn't check for updates" and keeps working.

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

Needs Node 18 or newer, nothing to install. It checks move generation against standard perft counts, castling, en passant and promotion, make/unmake and hashing, checkmate, stalemate, repetition and insufficient material, that every level finds a mate in one and always plays legal moves, that Insane searches deeper than Hard within its time limit, the analysis behind the hint, evaluation bar and mistake marks (mate scores, mistake thresholds, the reason given for a move), the saved statistics (totals, streaks, repairing bad saved data), and that the version in the page matches `version.json`. It also runs in GitHub Actions before every build.

## Layout of the code

`battlechess.html` holds the page. The chess engine, the analysis helpers (hint reasons, evaluation text, mistake marks) and the statistics code are the `<script id="engine" type="text/plain">` block: the page runs it on the main thread for the rules and, built into a Blob, in two Web Workers (one plays the opponent, one does hints and analysis). The tests load that block directly in Node. The rest is the board, the animations and the Android hooks (`window.battlechessBack`, `AndroidBridge`).
