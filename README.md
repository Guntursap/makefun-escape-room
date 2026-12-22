# The Midnight Observatory

![make.fun bounty](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)
![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/Guntursap/makefun-escape-room/rank.svg)
![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/Guntursap/makefun-escape-room/reward.svg)

Entry for the make.fun bounty **"Make the best escape room game"**:
https://make.fun/bounty/best-escape-room-game-20261221-1600

## The game

You are locked in a night observatory until dawn — unless you escape first.
One room, three locks, and a code hidden in plain sight.

- 🖱️ Point-and-click: examine the painting, the stopped clock, the fern,
  the bookshelf vent, the desk drawer, the cedar cabinet, the telescope
  and the exit door — all in a single hand-drawn SVG room.
- 🎒 Inventory bar: brass key, screwdriver, torn note, iron key, crank
  handle, star chart. Select an item and use it where it belongs, or just
  click a lock while carrying its key.
- 🔐 A chain of locks: fern → brass key → desk drawer → screwdriver →
  vent → iron key → cabinet → crank + star chart → telescope → keypad.
- 👀 The final code is hidden in plain sight: the hour and minute the
  wall clock died, and the sisters in the painting.
- ⌨️ Keyboard support: digits type on the keypad, Backspace deletes,
  Esc closes panels. Plus a timer, progressive hints, a message log,
  restart, and a win screen with your escape time.
- 📴 Fully offline: static files only, zero network requests, no external
  fonts, images or libraries. Everything is drawn in code.

## Run it

Open `game/index.html` in any desktop browser. That's it — no server,
no build step, no internet.

Developer checks (Node 22+):

```sh
node main.ts          # check + build: validates game/ and writes out/dossier.json
node main.ts check    # validate only (files present, no external URLs, screenshots)
node main.ts build    # copy game/ to out/game/ and write out/dossier.json
```

## Screenshots

![The observatory room](screenshots/01-room.jpg)
![Exit door keypad](screenshots/02-keypad.jpg)
![Clues and a full inventory](screenshots/03-clues.jpg)
![Escaped](screenshots/04-escaped.jpg)

## License

MIT — see [LICENSE](LICENSE).
