# Arcade: usage

The Arcade puts fifty-eight browser games in one cabinet. You get one menu, one
player name, one chat, one hall of fame and one set of controls for all of
them. The launcher is a single Go binary. It starts every game server,
keeps it running, shows it in a frame and takes over again when you leave
the game.

<p align="center">
  <img src="images/arcade-games.webp" alt="The Arcade: game picker with the Crish Crash hero, controls, online list and lobby chat" width="900">
</p>

See also [DESIGN.md](DESIGN.md) (how it works) and
[SECURITY.md](SECURITY.md) (threat model and hardening).

| Game | Genre | Source |
|------|-------|--------|
| Crish Crash | Match three | [rom/Crishcrash](https://github.com/rom/Crishcrash) |
| Dashing Boulders | Action puzzle | [rom/Dashing-bolders](https://github.com/rom/Dashing-bolders) |
| Pax Max | Maze | [rom/Paxmax](https://github.com/rom/Paxmax) |
| Stars 'n' Asteroids | Shooter | [rom/Stars_n_Asteroids](https://github.com/rom/Stars_n_Asteroids) |
| Tetrox | Falling blocks | [rom/Tetrox](https://github.com/rom/Tetrox) |
| Wizard Pinball | Pinball | [rom/Wizard_Pinball](https://github.com/rom/Wizard_Pinball) |
| Lords of the Lowlands | Strategy | [rom/Lords_of_the_Lowlands](https://github.com/rom/Lords_of_the_Lowlands) |
| Star Defender | Shooter | [rom/Star_Defender](https://github.com/rom/Star_Defender) |
| Star Invaders | Shooter | [rom/Star_invaders](https://github.com/rom/Star_invaders) |
| Rivets 'n' Ruin | Shooter | [rom/rivets_n_ruin](https://github.com/rom/rivets_n_ruin) |
| Walle the Worm | Snake | [rom/walle-the-worm](https://github.com/rom/walle-the-worm) |
| Minimotors | Racing | [rom/minimotors](https://github.com/rom/minimotors) |
| BZT | 3D shooter | [rom/BZT](https://github.com/rom/BZT) |
| Noxxaz | Shooter | [rom/Noxxaz](https://github.com/rom/Noxxaz) |
| Patch Tuesday | Puzzle | [rom/Patch-tuesday](https://github.com/rom/Patch-tuesday) |
| Mad Marbles | Racing | [rom/Mad-marbels](https://github.com/rom/Mad-marbels) |
| Radium | Shoot 'em up | [rom/Radium](https://github.com/rom/Radium) |
| Undervattensbåt | Action | [rom/Uboat](https://github.com/rom/Uboat) |
| Hoodlum Fighter | Fighting | [rom/Hoodlum-fighter](https://github.com/rom/Hoodlum-fighter) |
| WW2 Air Battle | Shoot 'em up | [rom/WW2-airbattle](https://github.com/rom/WW2-airbattle) |
| Battlechess | Strategy | [rom/Battlechess](https://github.com/rom/Battlechess) |
| Droid | Action / Hacking | [rom/Droid](https://github.com/rom/Droid) |
| 50 Hz | Arcade strategy | [rom/50Hz](https://github.com/rom/50Hz) |
| Wolf van Doomstein | FPS | [rom/Wolf-van-doomstein](https://github.com/rom/Wolf-van-doomstein) |
| Backroom Poker | Cards | [rom/BackroomPoker](https://github.com/rom/BackroomPoker) |
| Cat Conflict | Tower defense | [rom/CatConflict](https://github.com/rom/CatConflict) |
| PetEmulator | Action sandbox | [rom/PetEmulator](https://github.com/rom/PetEmulator) |
| PoolnSnooker | Sports | [rom/PoolnSnooker](https://github.com/rom/PoolnSnooker) |
| ArrowsnAxes | Sports | [rom/ArrowsnAxes](https://github.com/rom/ArrowsnAxes) |
| Master Mahjong | Puzzle | [rom/MasterMahjong](https://github.com/rom/MasterMahjong) |
| Dominoes Caliente | Board game | [rom/DominoesCaliente](https://github.com/rom/DominoesCaliente) |
| Grandmaster Go | Strategy | [rom/GrandmasterGo](https://github.com/rom/GrandmasterGo) |
| Raccoon Rally | Platformer | [rom/RaccoonRally](https://github.com/rom/RaccoonRally) |
| Laser Cats | Action / party | [rom/LaserCats](https://github.com/rom/LaserCats) |
| Bastard Backgammon | Board game | [rom/BastardBackgammon](https://github.com/rom/BastardBackgammon) |
| YaY – Yet another Yatzi | Dice game | [rom/Yay](https://github.com/rom/Yay) |
| Ruthless Reversi | Board game | [rom/RuthlessReversi](https://github.com/rom/RuthlessReversi) |
| Super Solitaire | Cards | [rom/SuperSolitaire](https://github.com/rom/SuperSolitaire) |
| Krazy Kalaha | Board game | [rom/KrazyKalaha](https://github.com/rom/KrazyKalaha) |
| TikTakTok | Board game | [rom/TikTakTok](https://github.com/rom/TikTakTok) |
| Hnefa! | Board game | [rom/Hnefa](https://github.com/rom/Hnefa) |
| SuperSudoku | Puzzle | [rom/SuperSudoku](https://github.com/rom/SuperSudoku) |
| Ordjakt | Word game | [rom/Ordjakt](https://github.com/rom/Ordjakt) |
| Kortbordet | Cards | [rom/Kortbordet](https://github.com/rom/Kortbordet) |
| BrickBreaker | Arcade | [rom/BrickBreaker](https://github.com/rom/BrickBreaker) |
| GreatSisters | Platformer | [rom/GreatSisters](https://github.com/rom/GreatSisters) |
| GeoQuiz | Quiz | [rom/GeoQuiz](https://github.com/rom/GeoQuiz) |
| NoMemory | Memory | [rom/NoMemory](https://github.com/rom/NoMemory) |
| Slingshot Salvage | Cave flyer | [rom/SlingshotSalvage](https://github.com/rom/SlingshotSalvage) |
| RollinRollinRollin | Racing | [rom/RollinRollinRollin](https://github.com/rom/RollinRollinRollin) |
| Donut Dash | Action | [rom/DonutDash](https://github.com/rom/DonutDash) |
| Robber Barons | Action | [rom/RobberBarons](https://github.com/rom/RobberBarons) |
| Putt Luck | Sports | [rom/PuttLuck](https://github.com/rom/PuttLuck) |
| Spare Me! | Sports | [rom/SpareMe](https://github.com/rom/SpareMe) |
| Hattori Hanzo | Fighting | [rom/HattoriHanzo](https://github.com/rom/HattoriHanzo) |
| Battle of Britain: Skies of 1940 | Shooter | [rom/BattleofBritain](https://github.com/rom/BattleofBritain) |
| Warthog | Flight action | [rom/Warthog](https://github.com/rom/Warthog) |
| Gripen | Flight action | [rom/Gripen](https://github.com/rom/Gripen) |

---

## 1. Quick start

### Ready-made package

Each [release](https://github.com/rom/arcadelauncher/releases) has a package
for Linux and macOS, each for Intel/AMD (`amd64`) and ARM (`arm64`). It holds
the launcher and all games, already built. Download the file for your system
and its `.sha256`, then:

```bash
shasum -a 256 -c arcade-*.sha256
```

```bash
tar xzf arcade-*.tar.gz
```

```bash
cd arcade-*/ && ./start.sh
```

Open <http://localhost:8080>. Scores and settings are kept in `data/` in the
same folder: to update, unpack the new version and move `data/` over. On
Linux, `sudo scripts/install.sh` in the folder installs it
[as a service](#4-installing-as-a-service) instead. `SOURCES.txt` names the
exact source of everything in the package.

The programs are not signed with an Apple certificate. If macOS refuses to
open them, allow them in **System Settings → Privacy & Security**, or
download with `curl` instead of a browser.

### From source

Requirements: Linux, Go (`GOTOOLCHAIN=auto` fetches the version each game
needs), git, make and, for a few games, Node.js.

Linux is the target platform. macOS works for development: everything
builds and runs, but without the sandbox (Landlock, seccomp and rlimits
are Linux-only, and the launcher logs a warning). Without Linux's
parent-death signal, games killed with the launcher are stopped only on a
clean shutdown. After a `kill -9`, stop them by hand.

```bash
make build
```

```bash
make games
```

```bash
make run
```

- `make build` builds `bin/arcade`.
- `make games` clones and builds the fifty-eight games into `./games`.
- `make run` starts the launcher on <http://127.0.0.1:8080>. Use
  `make run PORT=9000` for another port; the games then use 9001–9010.

Open that address, choose a player name and press **Insert coin**. Leave
**Save as a player** on to find your settings again next time, see
[Players](#players).

`make games` runs `scripts/build-games.sh`. It reads the `source` block of
every game in `configs/arcade.json`, clones the repository into
`build/games-src`, runs the game's build command and installs the result
into `games/<id>/`. Each game is swapped in atomically. Useful options:

```bash
scripts/build-games.sh -u tetrox paxmax
```

Here `-u` fetches updates first, and the trailing IDs limit the build to
those games. Run `scripts/build-games.sh -h` for all options.

## 2. Playing

### The lobby

| Area | What it does |
|------|--------------|
| **Games** | The big hero shows the selected game: description, controls, the arcade record and its state (ready, starting, crashed, unavailable). The rail at the bottom lists the games of the open folder, in the chosen order. The other game list views (see below) show the games as a gallery or a table instead. Click the selected game's picture (or the selected card) to play it, like **Play**. |
| **Arcade Cup** | Cup night, the game of the day and your stamp card, see [Arcade Cup](#arcade-cup). |
| **Hall of Fame** | Best scores of every game and the arcade champions. A gold medal is worth 3 points, silver 2 and bronze 1. |
| **Settings** | Player name, saved players, language, the shared key mapping, gamepad, leaving games, boss mode, child lock, game library, theme, look, sound and chat. |
| **Help** | How filters, search, sorting, players, folders and the keys work. A click on a category or a criterion shows its games. |
| **Your name** (top right) | Change player, or create one. **⇄** does the same, once there is a saved player. |
| **Online** | Who is in the arcade and what they are playing. |
| **Lobby chat** | Chat with everyone. System lines announce new records and who started which game. |

Keyboard and gamepad work everywhere in the menu:

| Input | Action |
|-------|--------|
| ← → (D-pad, stick) | choose a game (↑ ↓ also move a row in the galleries and the table) |
| Enter (A) | play the selected game |
| C (LT / RT) | open or close the filter |
| / | search |
| F (X) | next folder; in the open filter: clear all |
| R (Y) | next sort order |
| V (Select) | next game list view |
| Q / E (LB / RB) | switch tab |
| Esc (B) | back |

### Players

People who share a browser can each be a saved **player**. A player has
their own settings: language, theme, sort order, game list view,
favourites, folders, hidden games, keys, gamepad, sound, text size and the
rest of the Settings tab, except the child lock.

- **Start**: with at least one saved player, the arcade asks **Who is
  playing?** when it opens. Choose a player to start with their settings,
  **New player** to create one, or **Skip** to go straight in without one.
  With no saved player you get the name form, as before.
- **Create**: type a name with **Save as a player** on. A new player starts
  with a copy of the browser's own settings, so nothing you set up earlier
  is lost. **Settings → Player → Save me as a player** does the same later.
- **Change player**: click your name, or **⇄**, at the top right.
- **Rename or delete**: **Settings → Player**. Deleting a player deletes
  their settings.
- **Without a player** (Skip, or **Save as a player** off) you use the
  browser's own settings, the ones from before there were players.

Every change is saved to the player in use. A reload keeps the player. A new
tab, or a restart of the arcade, asks again. If a player's name is already
in use in the arcade, for example on another device, they come in as
"Anna 2".

Players are stored in the browser, not on the server:

- each browser on each device has its own players (at most 24);
- so has each address: `localhost` and `127.0.0.1` count as two;
- clearing the browser's data deletes them, and a private window forgets
  them when it closes;
- a player has no password: anyone at the browser can choose any player;
- what a game saves itself (progress, its own settings) is shared by
  everyone who uses the browser.

The [child lock](#child-lock) is the same for all players and for playing
without one.

### Arcade Cup

**Cup night** is for two to eight people at one screen.

1. Add the players. Saved players are there to choose; anyone else can be
   typed in.
2. Pick three to five games, or let the arcade draw them. Agree on a
   difficulty if you like: the arcade reminds everyone, but each player sets
   it in the game.
3. Everyone plays each game once. The arcade says whose turn it is and which
   game is next. Who goes first changes with every game.
4. When a round ends, choose **To the cup**. Check the score, correct it if it
   is wrong, and save it. A game that did not report a score lets you type it
   in, and **No score** gives no points. The last score can be undone.

The best score in a game gives 10 points, then 7, 5, 4, 3, 2 and 1. Players
with the same score get the same points. So a pinball score in the millions
and a chess score can count in the same cup. The cup ends with a podium and a
fanfare.

Games marked ⏳ keep one score for a whole campaign, so a turn can take long.
They are never drawn, but you can pick them. The cup is kept in this browser
and survives a reload. Its scores do not change the hall of fame, which reads
the games' own lists.

**Game of the day**: everyone gets the same game and the same difficulty. The
score table is empty again at midnight (the server's clock). Choose the
difficulty shown inside the game: scores from other difficulties do not count.
Only each player's best score of the day is kept, and yesterday's winner is
shown.

**Stamp card**: a stamp for each game you have played for half a minute or
finished a round of, and ten badges, such as *One from every category*. Every
[player](#players) has a card of their own.

**🎲 Surprise me**, above the games, picks a game you have not played. It
chooses among the games you see, so a filter or a folder narrows it down.

### Search and filters

The search field and the **Filter** button stand above the game list, in
every view.

**Filter** (C, or LT / RT) opens a panel with two kinds of choices:

- **Category**: action, arcade classics, shooters, platformers, racing,
  fighting, sports, puzzles, board & dice, card games, strategy, words &
  quiz. A game can be in several. Choose more than one and you see games in
  **any** of them.
- **Criteria**: single player, multiplayer, 4 or more players, same screen,
  online play, co-op, against each other, 3D view, level editor, own gamepad
  support. Choose more than one and you see games that fit **all** of them.

Categories, criteria and the search work together: *Card games* + *Online
play* shows the card games you can play online. The number on each choice is
how many games it leads to. What you chose stands above the games, each with
a ✕ that removes it, and **Clear all** removes everything. When nothing
fits, the arcade says so and offers to clear the filter or to look in all
games.

The search looks at title, tagline, description, tags, genre, categories and
criteria, in your language and in English. Accents and capitals do not
matter.

| Search | Finds |
|--------|-------|
| `online cards` | games where all words fit |
| `racing -online` | a minus leaves out games that fit the word |
| `players:4` (`spelare:4`) | games with room for at least four |
| `category:puzzle` (`kategori:pussel`) | looks at the category only |

A filter looks in the open folder; open **All games** to look everywhere.
Hidden games stay hidden. The search and the filter are gone when the arcade
is opened again or the player changes.

### Folders, sorting and hiding games

Above the rail sits the folder bar: **All games**, **⭐ Favourites** (once
you have one), your own folders and, once you have hidden a game,
**Hidden**. Each shows how many games it holds.

- **Favourites**: **☆ Favourite** next to the Play button (or the star in
  the table view, or dragging a card onto **⭐ Favourites**) marks a game;
  favourites get a ★ on their card. With **Favourites first** (on by
  default, in **Settings → Game library**) they come before the other games
  in every sort order, under a ★ Favourites label.

- **New folder**: **＋ Folder**, type a name (up to 24 characters), Enter.
- **Put a game in a folder or take it out**: **📁 Folders** next to the
  Play button lists every folder with a switch; you can also name a new
  folder there, which gets the game straight away. A game can be in several
  folders. With a mouse you can also drag a game's card onto a folder, or,
  while a folder is open, onto **All games** to take it out of that folder.
- **Rename or delete a folder**: open it and use **✎ Rename** (or
  double-click its name) and **🗑 Delete**. Deleting a folder never removes
  games: they stay in **All games**.
- **Hide a game**: **🙈 Hide** takes it out of the game list and every
  folder view. **🙈 Hidden** lists hidden games; **👁 Show again** brings one
  back (or drag its card onto **All games**).
- **Sort**: the menu on the right of the folder bar. **Arcade order** is
  the order of the catalog, then **A → Z**, **Z → A**, **Category** (by the
  game's first category, with a heading for each), **Multiplayer first**,
  **Online first**, **Most players first** (each with headings),
  **Popularity** (most played first) and **Newest first** / **Oldest first**
  by release date (shown on the game while sorting by date). Popularity
  counts the plays of everybody in the arcade. A visit to a game is one play
  after half a minute or a finished round. Games with equally many plays are
  sorted by title.

### Game list views

The buttons left of the sort menu (also **V** or the pad's **Select**, and
**Settings → Game library → Game list view**) switch how the games are
shown:

| View | What it shows |
|------|---------------|
| **Showcase** (default) | the big hero with the selected game and a rail of covers |
| **Big gallery** | large covers in a grid, the selected game in a bar on top |
| **Small gallery** | small covers in a grid, many games at once |
| **Table** | one row per game: small cover, name, category, players, record, release date and favourite star |

**Settings → Game library** lists your favourites (remove), your folders
(rename, delete) and the hidden games (show again). Favourites, folders,
hidden games, the sort order and the view are kept
in this browser for each [player](#players), like the other settings, so
each player and each device can be arranged differently.

### Child lock

A master PIN guards the Settings tab and can lock chosen games. A game can
also get a PIN of its own, for example so an older child can play it while
a younger one cannot.

1. **Settings → Child lock → Set a master PIN and turn on**. Enter a PIN of
   4 to 8 digits twice (on the keyboard or the on-screen keypad).
2. Switch on the games to lock in the list below. A locked game shows 🔒 on
   its card and its Play button. The **🔒 Lock** / **🔓 Remove lock** button
   next to a game does the same after asking for the master PIN.
3. Starting a locked game asks for a PIN first: the game's own PIN if it has
   one, or the master PIN. Cancel and you stay in the lobby.
4. **own PIN…** next to a locked game gives it a PIN of its own; **use the
   master PIN** takes it away again.

While a master PIN is set, **Settings** asks for it each time you open the
tab. Remove a single game's lock by switching it off in the list, remove
all of them with **Unlock all games**, change the PIN with **Change master
PIN**, and switch the whole child lock off with **Turn off completely**
(which also forgets every PIN and game lock). After three wrong PINs each
further try has to wait: 5 s, then 10 s, 20 s and so on up to 5 min.

The lock is kept by the arcade server, in `<dataDir>/childlock.json`
(mode 0600, PINs stored as salted PBKDF2-SHA256 hashes), so it applies to
every browser, device and player. Changing player, creating one or skipping
does not lift it, and Settings asks for the PIN again after a change. It
covers locked games and the Settings tab. Other choices, such as hidden
games or the chat being off, belong to one player, and another player can
have them different. To turn the chat off for everyone, use the
configuration (see [Chat](#chat)). A forgotten PIN is reset on the server's command
line, see [Child lock from the command line](#child-lock-from-the-command-line).
The lock keeps children on a shared screen out of games you chose, but it
is not a security barrier: anyone who opens a game's own address directly
gets past it. To keep a game away from everyone, remove it from the catalog
(or set `"disabled": true`).

### Language

The arcade speaks English and Swedish (svenska). By default it follows the
browser's language; the flags at the top right (also on the join screen)
or **Settings → Language** pick one for the player in use. The flags have the
same place, the top right corner, in the games. Game descriptions, tags and
controls are translated where the catalog has a `translations` entry (see
[Adding or changing a game](#adding-or-changing-a-game)).

Games that speak several languages open in the arcade's language, even
when you picked another one inside the game earlier. You can still switch
inside a game; the next time you start it from the arcade, it follows the
arcade again.

### Chat

**Settings → Look, sound & chat → Show the chat** turns the chat off for the
player in use: the lobby chat, the chat button and menu entry in games, and the
chat sound disappear, while the list of players stays. To turn the chat off
for everyone, set `"chat": {"enabled": false}` in the configuration.

### In a game

The game fills the window. A slim bar at the top holds the way back
(**⏏ Back to the arcade**), the game title, chat and full screen. It shows
for a few seconds when the game starts and comes back whenever the mouse
reaches the top edge of the game, except in the top right corner, where the
games have their language flags. A small **▾ Arcade** tab stays at the
top centre of every game and opens the bar with a click or tap. Every game
can always be left in these ways:

| Input | Action |
|-------|--------|
| **⏏ Back to the arcade** in the top bar (mouse or touch) | back to the arcade |
| **Hold Esc** (0.9 s by default) | back to the arcade. A ring fills while you hold, so a short Esc still reaches the game (pause, close dialog). |
| **Select + Start** on a gamepad (hold) | back to the arcade |
| **F9** or the gamepad **Home** button | arcade menu: resume, chat, full screen, exit |
| **F8** (configurable) | boss mode: a work screen hides the game, which pauses; F8 again brings it back. See [Boss mode](#boss-mode). |
| the round **⏏** button (touch screens, bottom right) | back to the arcade |

<p align="center">
  <img src="images/arcade-menu.webp" alt="The arcade menu over a game: resume, open chat, full screen, exit" width="640">
</p>

When a round ends, the game submits its score to its own server as usual.
The launcher notices this, refreshes the hall of fame for that game and
shows a **round over** panel: your score, the arcade record and buttons to
play again or go back. If you do nothing, it returns to the arcade after 20
seconds. The delay is set in Settings, and 0 turns the countdown off.

### Shared input settings

<p align="center">
  <img src="images/arcade-settings.webp" alt="Settings: player, key mapping with presets, gamepad, leaving a game, look and sound" width="900">
</p>

The arcade has ten virtual buttons: **Up, Down, Left, Right, A, B, X, Y,
Start, Select**. Every game declares which of its keys each button means.
For example, A is Space in Tetrox and B is H (hint) in Crish Crash. You bind
your physical keys to the buttons once, and every game receives the key it
expects:

- **Game defaults**: no remapping. Each game uses its own keys.
- **Arcade layout**: WASD or arrows to move, J/K/L/I for A/B/X/Y, Enter for
  Start, Backspace for Select.
- **Left-handed**: IJKL to move, F/D/S/E for A/B/X/Y, Space for Start, Tab
  for Select.
- **Add key**: bind any key to a button yourself. Keys you do not bind keep
  working as the game defines them.

**Gamepads** work in every game. Pax Max and Wizard Pinball read the gamepad
themselves. For all other games the arcade turns the gamepad into the same
virtual buttons, and so into the game's keys. Settings has a pad tester and
a stick dead zone slider.

Settings are stored in your browser (localStorage of the launcher origin),
one set for each [player](#players) and one for playing without a player.
They follow you into every game without the game knowing about them.

### Themes

**Settings → Theme** changes the look of the arcade: colours, fonts, panels
and the animated backdrop. The games themselves keep their own look.

| Theme | Look |
|-------|------|
| Original | synthwave sunset over a neon grid |
| 70s computer | amber terminal text, wood panels, swooping stripes, mainframes with blinking lamps and tape reels |
| 80s computer | 8-bit home computer: blue screen in a light border, raster bars, pixel stars, square panels |
| 90s computer | grey bevelled windows with blue title bars on a teal desktop with a line screen saver |
| Arcade hall #1 | a row of glowing cabinets over a blacklight carpet |
| Arcade hall #2 | flickering neon signs on a brick wall, rain and a wet street |
| Steampunk #1 | brass and mahogany panels with rivets; turning gears, pipes and gauges |
| Steampunk #2 | verdigris and copper; airships over a smoky city at dusk |
| Sci-fi #1 | holographic HUD rings and a hex grid; chamfered cyan frames |
| Sci-fi #2 | an orbital station window above a ringed planet; orange on gunmetal |
| Sci-fi #3 | a hyperspace jump through a violet star tunnel; frosted glass panels |
| Cyberpunk #1 | a rainy neon megacity with holo ads and flying cars; yellow and hot pink, cut corners |
| Cyberpunk #2 | a wireframe data city in cyberspace; teal and magenta terminal panels in monospace |
| Circuit board #1 | a green board with copper traces, chips and signal pulses; gold pads |
| Circuit board #2 | a matte black board with gold traces and an RGB light strip; panels as chips |
| 60s flipper hall | electromechanical pinball machines with chasing bulbs and clicking score reels, wood panels, atomic wallpaper and a checkered floor; chrome-trimmed panels and italic serif titles |
| 70s flipper & arcade hall | pinball machines next to the first video games (bouncing-ball tennis), orange supergraphic stripes, a mirror ball and shag carpet; rounded, striped panels |
| 80s flipper & arcade hall | pinball machines with scrolling segment displays and colour video games, Memphis shapes and neon tubes; square panels with hard offset shadows |
| Amusement park #1 | a sunny day: a turning Ferris wheel, a roller coaster train, drifting clouds, balloons and bunting; candy-striped panels |
| Amusement park #2 | the park at night: a Ferris wheel and carousel lit by bulbs, string lights and fireworks; panels framed in bulbs |
| Amusement park #3 | a seaside pier at sunset: a helter-skelter, a swing ride, lamp posts and gulls; vintage poster panels in slab serif |
| Boy's room #1 | a sunny bedroom: rocket and dinosaur posters, a toy shelf with a robot, a rug and a toy train going round; toy-block panels |
| Boy's room #2 | the same kind of room at night: a star projector, glow-in-the-dark stars, a lava lamp, a game on the monitor and a robot with blinking eyes |

**Arcade default** follows the operator's choice (`theme` in the
configuration, see below). A choice in Settings is stored in the browser,
per player, and wins over it. With **Animations** off, the backdrop is drawn once and
stays still.

Every theme works on phones (upright or sideways), tablets, desktops and
large screens. On a 4K TV the interface is scaled up to stay readable from
the sofa; the backdrop and the games keep their full resolution.

**Text size** (Settings → Look, sound & chat) makes the arcade's menus,
buttons and texts bigger or smaller: **Small**, **Normal**, **Large**,
**Larger** and **Largest** (85 % to 150 %). It is kept per browser and player, so a TV
across the room can use Largest while a laptop stays on Normal. The layout
adapts as if the screen were smaller: on a laptop, Largest moves the
selected game above the game list and, if needed, tucks the players and
chat into the 👥 button. The games keep their own text sizes.

### Boss mode

Someone coming? Press **F8** and the arcade turns into a work screen. The
game is paused behind it and nothing makes a sound. Press **F8** again and
you are back where you left off. It works in the lobby and inside every
game, and the browser tab's title and icon change along with the screen.

There are four screens, and each one has new content every time:

| Screen | What it shows |
|--------|---------------|
| Spreadsheet | a budget, sales or headcount sheet with random figures, totals and formulas. Click cells or move with the arrow keys; typing edits the selected cell. Each sheet tab has other figures. |
| Presentation | a slide deck in progress: thumbnails, the current slide (figures, a chart, a timeline, risks) and speaker notes. The arrow keys change slides. |
| Report | a report being drafted, with the cursor at the end. Type anything and the report writes itself, a few letters per key. |
| Code wiki | an internal engineering wiki in a browser window, with commented code examples in Go, Python, JavaScript, TypeScript, Rust and SQL. Tabs and the page list switch articles. |

**Settings → Boss mode** picks the screen (one of the four, or **Random**
for a different one each time) and the key. Any key works except Esc, F9,
Tab, Enter and Space, which the arcade or the games need. **Turn off**
disables the key. **Preview it now** shows the screen without a keyboard;
the window's **✕** closes it.

While boss mode is on, the game is frozen: its animation frames are held
back, its sounds are suspended and it is told the page is hidden, so games
with their own pause screen pause too. Esc does nothing then, so a nervous
key press does not end your game. A game whose timing does not depend on
animation frames, page visibility or sound may still run on; the
round-over countdown waits for you either way.

## 3. Configuration

All options can be set in a JSON file (`-config`), as `ARCADE_*`
environment variables or as flags. Flags win over environment variables,
which win over the file. Unknown JSON keys are errors, so a typo never goes
unnoticed.

```bash
bin/arcade -config configs/arcade.json -check-config
```

```bash
bin/arcade -config configs/arcade.json -print-config
```

The first command validates the configuration and the second prints the
effective one.

| Key | Flag / env | Default | Meaning |
|-----|------------|---------|---------|
| `address` | `-address` / `ARCADE_ADDRESS` | `127.0.0.1` | listen address of all public ports. Use `0.0.0.0` or `::` for the LAN. |
| `port` | `-port` / `ARCADE_PORT` | `8080` | launcher port |
| `publicHost` | | | host name players use. When set, other `Host` headers are refused (DNS rebinding protection). |
| `publicPort` | | | port players use, if a proxy or NAT changes it |
| `routing.mode` | `-routing` / `ARCADE_ROUTING` | `port` | `port` or `subdomain` (see below) |
| `routing.basePort` | `-base-port` / `ARCADE_BASE_PORT` | launcher port + 1 | first public game port (port routing) |
| `routing.domain` | `-domain` / `ARCADE_DOMAIN` | | base domain (subdomain routing) |
| `routing.internalBasePort` | | `19100` | loopback ports of the game servers |
| `dataDir` | `-data-dir` / `ARCADE_DATA_DIR` | `data/arcade` | launcher state. Game data lives in `dataDir/games/<id>`. |
| `gamesDir` | `-games-dir` / `ARCADE_GAMES_DIR` | `games` | the built games (`gamesDir/<id>/...`) |
| `tls.*` | `-tls -tls-cert -tls-key` | off | `enabled`, `certFile`, `keyFile`, `minVersion` (1.2 or 1.3), `redirectHttpPort`, `acmeWebroot`, `hsts` |
| `trustProxyHeaders` | | `false` | take the client IP from `X-Forwarded-For` (last entry). Only behind your own reverse proxy. |
| `rateLimit` | | 600/min, burst 120 | per client IP, for the API |
| `access.passphrase` / `access.passphraseFile` | | | require a passphrase to join (LAN party, club night) |
| `access.adminTokenFile` | | | enables the moderation API. The file must not be world readable. |
| `access.sessionTTL` | | `720h` | how long a player name stays reserved without visits |
| `access.reservedNames` | | admin, arcade, ... | names nobody may take |
| `chat.*` | | on | `enabled`, `history`, `maxLength`, `perMinute`, `maxStreams`, `persistToDisk` |
| `scores.pollInterval` | | `60s` | how often the hall of fame reads the games' score tables |
| `scores.keepPerGame` | | `50` | entries kept per game |
| `sandbox.*` | `-no-sandbox` | all on | see [SECURITY.md](SECURITY.md) |
| `theme` | `-theme` / `ARCADE_THEME` | `original` | default look for players who did not pick one: `original`, `retro70`, `retro80`, `retro90`, `arcade1`, `arcade2`, `steampunk1`, `steampunk2`, `scifi1`, `scifi2`, `scifi3`, `cyberpunk1`, `cyberpunk2`, `pcb1`, `pcb2`, `flipper60`, `flipper70`, `flipper80`, `park1`, `park2`, `park3`, `room1` or `room2` |
| `logLevel` / `logFormat` | `-log-level` | `info` / `text` | `json` for log shippers |

### Child lock from the command line

The child lock lives in `<dataDir>/childlock.json`. These flags change it
and exit without starting the arcade; a running arcade picks the change up
at once. Run them as the user the service runs as (or as root: the file is
then handed to the owner of the data directory).

| Flag | What it does |
|------|--------------|
| `-childlock-status` | show the master PIN and the locked games |
| `-childlock-reset-master` | set a new master PIN, read from the terminal (asked twice) or from stdin |
| `-childlock-remove-master` | remove the master PIN: Settings open again, games with their own PIN stay locked |
| `-childlock-reset-game <id>` | give a game a new PIN of its own (locks it if it was not) |
| `-childlock-remove-game <ids>` | remove the lock of these games (comma separated, or `all`) |
| `-childlock-off` | remove every PIN and game lock |

```bash
sudo -u arcade /usr/local/bin/arcade -config /etc/arcade/config.json -childlock-status
```

```bash
sudo -u arcade /usr/local/bin/arcade -config /etc/arcade/config.json -childlock-reset-master
```

```bash
echo 2468 | bin/arcade -config configs/arcade.json -childlock-reset-game tetrox
```

### Routing: one origin per game

Every game runs in its own browser origin, so its storage, cookies and
scripts are isolated from the launcher and from each other.

- **`port` (default):** the launcher is on `:8080`, Crish Crash on `:8081`,
  Dashing Boulders on `:8082`, and so on. This needs no DNS and works on a
  LAN or `localhost`. Open the port range in your firewall.

  The games take the ports right after the launcher's, so one option moves
  everything: `-port 9000` serves the launcher on 9000 and the games on
  9001–9010. To put the games elsewhere, set `-base-port` (or
  `routing.basePort`), for example `-port 80 -base-port 8081`.
- **`subdomain`:** the launcher is on `arcade.example.com`, and the games on
  `crishcrash.arcade.example.com`, `tetrox.arcade.example.com`, and so on.
  Everything goes through one port (443), which is ideal on the internet.
  It needs a wildcard DNS record (`*.arcade.example.com`) and a certificate
  that covers the subdomains (section 5).

### Adding or changing a game

Each entry of `games` describes one game:

```jsonc
{
  "id": "tetrox",                       // [a-z][a-z0-9-]*, also the subdomain
  "title": "Tetrox", "tagline": "...", "description": "...",
  "genre": "Puzzle", "color": "#7c5cff", "cover": "tetrox.jpg",
  "categories": ["puzzle"],             // for filters and sorting, the main one first
  "features": ["single"],               // who can play and how, see below
  "released": "2026-12-08",             // optional, YYYY-MM-DD: sorting by release date
  "command": "tetrox",                  // relative to gamesDir/<id>/
  "args": ["-listen", "{address}", "-port", "{port}", "-data-dir", "{data}"],
  "healthPath": "/healthz",             // any status < 500 counts as up
  "idleStop": "30m",                    // optional: stop when nobody played for 30 min
  "highScores": {
    "paths": ["/api/scores"],           // read over loopback, merged
    "list": "scores",                   // dotted path to the array, "*" flattens objects
    "name": "name", "score": "score", "date": "date", "detail": "level",
    "submitPath": "/api/scores",        // POSTs here mean "round over"
    "submit": { "name": "name", "score": "score", "difficulty": "difficulty" },  // optional, see below
    "difficulties": ["easy", "normal", "hard"],
    "longRun": false                    // optional: one score is a whole campaign
  },
  "keys": { "up": "ArrowUp", "a": "Space", "start": "Enter", "select": "Escape" },
  "nativeGamepad": false,
  "language": { "storage": "tetrox.settings.v1", "field": "lang" },  // optional, see below
  "controls": [{ "keys": "← →", "action": "Move" }],
  "translations": {                     // optional, per language code
    "sv": { "tagline": "...", "description": "...", "genre": "Pussel", "players": "1",
            "tags": ["..."], "controls": [{ "keys": "← →", "action": "Flytta" }] }
  },
  "source": { "repo": "https://github.com/rom/Tetrox", "build": "make build", "install": ["bin/tetrox:tetrox"] }
}
```

The `args` placeholders are `{address}` (always 127.0.0.1), `{port}` (the
game's loopback port), `{data}` (its private data directory), `{dir}` (its
install directory) and `{id}`.

`genre` is free text shown on the game. `categories` and `features` are what
the lobby filters, searches and sorts by, so only these ids are accepted:

- `categories`: `action`, `arcade`, `shooter`, `platformer`, `racing`,
  `fighting`, `sports`, `puzzle`, `board`, `cards`, `strategy`, `words`. The
  first one is the game's heading when sorting by category.
- `features`: `single` (one person can play), `local` (several at one
  screen), `online` (over the network), `coop` (on the same side), `versus`
  (against each other), `3d`, `editor` (level editor).

They must agree with `players`: a game for one has no `local`, `online`,
`coop` or `versus`, and a game for more has `local` or `online`. Both lists
are optional in a catalog of your own; a game without categories stands
under **Other**. `arcade -check-config` reports mistakes.

`highScores.submit` makes a game eligible as the game of the day. It says
where the name, the score and the difficulty are in what the game posts to
`submitPath` (dotted paths). `difficulties` lists the ids the game posts,
easiest first; the two go together, and both are left out for a game without
difficulties. Use it only for games where the scores of one difficulty can be
compared. `longRun` keeps a game out of the draw for a cup.

`translations` holds the visible game texts per language (two lowercase
letters). Every field is optional and falls back to the English one; `tags`
and `controls`, when given, must have as many entries as the English lists.

`language` lets a game that speaks several languages open in the arcade's
language. The launcher opens every game with `?arcade-lang=<code>`; before
the game's own scripts run, the bridge takes that parameter out of the
address again and reports the language as the browser's
(`navigator.language`). Most games fall back to the browser language, but
a choice the player saved inside the game comes first. So `language` says
where the game saves it: the localStorage key (`storage`) of a JSON object
and the field in it (`field`, a dot path such as `lang` or
`settings.language`). Without `field`, the language code itself is what is
saved there, as plain text. The bridge sets that field when the game has saved
settings. With `"create": true` it also creates them with only the
language when nothing is saved yet. That is for games whose server default
language comes before the browser's, and only for games that merge
partial saved settings over their defaults. It never creates them when the
system asks for reduced motion: some games switch animations off for new
players then, which saved settings would hide.

A game that runs elsewhere can be listed with `"mode": "external"` and
`"upstream": "host:port"`. The launcher then only proxies to it and checks
its health.

## 4. Installing as a service

```bash
make build games
```

```bash
sudo scripts/install.sh -b bin/arcade -g games
```

The installer:

- creates the system user `arcade`;
- installs `/usr/local/bin/arcade`, and the games read-only to
  `/usr/local/lib/arcade/games`;
- writes `/etc/arcade/config.json` (state in `/var/lib/arcade`) and a random
  moderation token in `/etc/arcade/admin.token`;
- installs `deploy/systemd/arcade.service` together with a path unit
  that reloads the certificate;
- loads the SELinux module or the AppArmor profiles;
- starts the service.

```bash
systemctl status arcade
```

```bash
journalctl -u arcade -f
```

```bash
sudo systemctl reload arcade
```

```bash
systemd-analyze security arcade.service
```

In order, these commands show the service status, follow the logs, reload
the TLS certificate and print the exposure score.

The unit has no capabilities by default. To listen on 80/443 directly:

- add `CAP_NET_BIND_SERVICE` to `CapabilityBoundingSet=` and
  `AmbientCapabilities=`;
- set `PrivateUsers=no`.

The launcher drops the capability after binding. Alternatively, keep 8080
and put a reverse proxy in front of it.

Uninstall with `sudo scripts/install.sh --uninstall`. Configuration
and data are kept.

## 5. HTTPS

### Self-signed (LAN, testing)

```bash
scripts/gen-selfsigned.sh -o tls/arcade
```

```bash
scripts/gen-selfsigned.sh -o tls/arcade -s arcade.lan
```

```bash
bin/arcade -config configs/arcade.json -tls -tls-cert tls/arcade/fullchain.pem -tls-key tls/arcade/privkey.pem
```

The first command covers localhost, the host name, 127.0.0.1 and ::1. The
second covers subdomain routing: `arcade.lan` and `*.arcade.lan`. The third
starts the launcher with the certificate.

The script creates a private CA (`ca.pem`, valid for 10 years) and a server
certificate (valid for 397 days, the longest browsers accept). Import
`ca.pem` into your browser or OS trust store once. Running the script again
reuses the CA, so renewed certificates are trusted at once. In port routing
one certificate covers every game port, because certificates are not bound
to ports.

### Let's Encrypt

```bash
sudo scripts/letsencrypt.sh -d arcade.example.com -m you@example.com -w /var/lib/arcade/acme
```

```bash
sudo scripts/letsencrypt.sh -d arcade.example.com -g -m you@example.com
```

```bash
sudo scripts/letsencrypt.sh -d arcade.example.com -W -p dns-cloudflare -P /root/.secrets/cloudflare.ini
```

The first command uses port routing (one name, http-01 through the running
launcher). The second uses subdomain routing with one name per game, read
from the configuration. The third uses subdomain routing with a wildcard,
which needs a dns-01 plugin.

The script uses certbot, or acme.sh when certbot is missing. It installs
the certificate into `/etc/arcade/tls`, with the key readable by the group
`arcade` only. It adds a deploy hook that copies renewed certificates
atomically and reloads the arcade. Players are not disconnected, because
SIGHUP only swaps the certificate. With `-w`, set
`"tls": {"redirectHttpPort": 80, "acmeWebroot": "/var/lib/arcade/acme"}`.
The launcher then answers the HTTP challenges itself and redirects
everything else to HTTPS.

## 6. Moderation API

The moderation API is enabled when `access.adminTokenFile` is set (the
installer does this). Send the token as a bearer token. The API is rate
limited per IP whether the token is right or not.

```bash
TOKEN=$(sudo cat /etc/arcade/admin.token)
```

```bash
curl -s -H "Authorization: Bearer $TOKEN" http://127.0.0.1:8080/api/admin/status
```

```bash
curl -s -H "Authorization: Bearer $TOKEN" -d '{"text":"Tournament starts at 8!"}' http://127.0.0.1:8080/api/admin/announce
```

```bash
curl -s -H "Authorization: Bearer $TOKEN" -d '{"name":"Troll","muted":true}' http://127.0.0.1:8080/api/admin/mute
```

```bash
curl -s -H "Authorization: Bearer $TOKEN" -d '{"name":"Troll","minutes":60}' http://127.0.0.1:8080/api/admin/kick
```

```bash
curl -s -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:8080/api/admin/chat/clear
```

```bash
curl -s -H "Authorization: Bearer $TOKEN" http://127.0.0.1:8080/api/admin/games/tetrox/logs
```

```bash
curl -s -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:8080/api/admin/games/tetrox/restart
```

In order, these commands:

- read the token;
- show the status of games, players and streams;
- post an announcement;
- mute a player;
- kick a player, which also blocks the name for 60 minutes;
- clear the chat;
- show the last 300 output lines of a game;
- restart a game.

## 7. Troubleshooting

| Symptom | Check |
|---------|-------|
| A game shows "starting" forever | `curl …/api/admin/games/<id>/logs`. Is the binary in `gamesDir/<id>/`? Run `scripts/build-games.sh <id>`. |
| A game shows "unavailable" | It crashed 5 times in 2 minutes. The launcher retries after 2 minutes. The logs say why. |
| The game frame stays empty | The game port is blocked by a firewall, or `publicHost` differs from the name in the address bar. |
| My players are gone | They are kept per browser and address. Use the same address as before (`localhost` and `127.0.0.1` differ), and check that the browser does not clear site data on exit. |
| "unknown host" (421) | You opened the arcade under a name other than `publicHost`. |
| No scores in the hall of fame | The game's score API must answer on loopback. Check `highScores.paths` with `curl http://127.0.0.1:19104/api/scores`. |
| log says `landlock not supported or disabled by the kernel` | The kernel is older than 5.13 or Landlock is not in the `lsm=` list. The launcher continues without it unless `sandbox.strict` is set. |
