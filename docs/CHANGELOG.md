# Changelog

All notable changes to the arcade launcher. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Entries from before
the first version are dated and name their pull request.

## [Unreleased]

### Added

- **Cup night.** Two to eight people at one screen, three to five games. The
  placement in each game gives points (10, 7, 5, 4, 3, 2, 1), so very
  different games count in the same cup. The arcade keeps track of whose turn
  it is, takes the score from the game and ends with a podium and a fanfare.
- **Game of the day.** The same game and difficulty for everyone, with an
  empty score table every day. Nineteen games take part; the catalog fields
  are `highScores.submit` and `highScores.difficulties`.
- **Stamp card.** A stamp for each game tried and ten badges, such as one
  from every category. Every player has their own.
- **Surprise me** picks a game you have not played.
- **Swedish in every game.** The twenty-five games that only spoke English
  now speak Swedish too, and every game opens in the arcade's language. The
  catalog field `language` can also name a plain text value (no `field`).
- **Ready-made packages.** `make package` builds one file with the launcher
  and every game. Pushing a version tag builds it for Linux and macOS (Intel/
  AMD and ARM) and publishes a release with checksums.
- **Click the picture to play.** Clicking the selected game's picture, the
  big one in the showcase or the one above the galleries and the table,
  starts the game like the Play button. A ▶ shows on hover.
- **Games.** NoMemory, the memory game, with cover and Swedish catalog
  texts; it opens in the arcade's language. Memory is a new category. The
  arcade now has forty-eight games.
- **Players.** People who share a browser can each have their own settings:
  language, theme, sort order, view, favourites, folders, keys and more.
  With a saved player, the arcade starts with "Who is playing?": choose a
  player, create a new one, or skip. ⇄ in the top bar changes player.
  Players are kept in the browser; the settings from before are still there
  without a player, and new players start with a copy of them. The child
  lock is the same for everyone.
- **Categories.** Every game has one or more of twelve categories, and facts
  such as online play, same screen, co-op, 3D view and level editor. The
  catalog fields `categories` and `features` are checked at start.
- **Search and filters.** A search field (`/`) and a filter (`C`, or a
  trigger on a gamepad) above the games, in every view. They combine, show
  how many games each choice leads to, and are cleared with one button.
  `players:4`, `category:puzzle` and `-word` work in the search.
- **Sorting** by multiplayer, online play and number of players.
- **Sorting by popularity**: the most played games first. The arcade counts
  the plays of everybody from now on, so all games start at zero.
- **Help tab** in English and Swedish: filters, search, sorting, players,
  folders and keys.
- **Games.** Slingshot Salvage, the cave flyer, and RollinRollinRollin, the
  marble racer, with covers and Swedish catalog texts; both open in the
  arcade's language. The arcade now has fifty games.
- **Games.** Donut Dash, the 3D adventure of a shark and a mole, with cover
  and Swedish catalog texts; it opens in the arcade's language. The arcade
  now has fifty-one games.
- **Games.** Robber Barons, the wild-west crime caper, with cover and Swedish
  catalog texts; it opens in the arcade's language. The arcade now has
  fifty-two games.
- **Games.** Putt Luck, the crazy mini golf, and Spare Me!, bowling with
  animals, with covers and Swedish catalog texts; both open in the arcade's
  language. The arcade now has fifty-four games.
- **Games.** Hattori Hanzo, the samurai game in 3D, with cover and Swedish
  catalog texts; it opens in the arcade's language. The arcade now has
  fifty-five games.
- **Games.** Battle of Britain: Skies of 1940, the 3D air combat game, with
  cover and Swedish catalog texts; it opens in the arcade's language. The
  arcade now has fifty-six games.
- **Games.** Warthog, close air support from the cockpit of an A-10, with
  cover and Swedish catalog texts; it opens in the arcade's language. The
  arcade now has fifty-seven games.
- **Games.** Gripen, a 3D flight game from the cockpit of the JAS 39, with
  cover and Swedish catalog texts; it opens in the arcade's language. The
  arcade now has fifty-eight games.
- **Gripen has grown.** Twenty-one campaigns and 108 missions, free flight,
  instant action and a mission editor. The game also speaks Ukrainian; its catalog texts are here
  in Ukrainian, ready for the day the arcade does.

### Changed

- The language flags are in the top right corner everywhere: on the join
  screen, in the top bar and in the games. The arcade's bar in a game leaves
  that corner free.
- Sorting by category uses the new categories instead of the genre text.
- A click on your name in the top bar changes player. It used to open
  Settings, which has a tab of its own.
- Joining again from the same browser replaces the old session at once.

### Fixed

- `make test` no longer stops in `go vet` with Go 1.27.
- The top bar no longer runs off the screen in Swedish in windows between 900
  and 1150 pixels wide.

## 2026-12-21 ([#24](https://github.com/rom/arcadelauncher/pull/24))

### Added

- **Games.** GeoQuiz, the geography quiz, with cover and Swedish catalog
  texts; it opens in the arcade's language. Quiz is a new category. The
  arcade now has forty-seven games.

### Fixed

- A game whose score list is `null` while it is empty (as Go servers write
  an empty list) no longer counts as a failed hall of fame update.

## 2026-12-20 ([#23](https://github.com/rom/arcadelauncher/pull/23))

### Added

- **Games.** GreatSisters, with cover and Swedish catalog texts; it also
  opens in the arcade's language. The arcade now has forty-six games.

## 2026-12-20 ([#22](https://github.com/rom/arcadelauncher/pull/22))

### Added

- **Games follow the arcade's language.** Games that speak several
  languages open in the arcade's language, even if another one was picked
  inside the game earlier. The catalog's new `language` field says where a
  game saves its choice; eighteen games have it.
- **Text size.** Settings → Look, sound & chat offers Small, Normal, Large,
  Larger and Largest (85 % to 150 %) for the arcade's menus and texts. The
  layout adapts to the enlarged interface, so big text on a small screen
  gets the compact layout.

## 2026-12-20 ([#21](https://github.com/rom/arcadelauncher/pull/21))

### Added

- **Games.** Hnefa!, SuperSudoku, Ordjakt, Kortbordet and BrickBreaker, with
  covers and Swedish catalog texts. Word game and Arcade are new categories.
  The arcade now has forty-five games.

## 2026-12-20 ([#20](https://github.com/rom/arcadelauncher/pull/20))

### Added

- **Favourites.**
  - Mark games with **☆ Favourite**, by dragging a card onto **⭐ Favourites**,
    or with the star in the table.
  - The **⭐ Favourites** view in the folder bar lists them.
  - **Favourites first** (Settings → Game library, on by default) puts
    favourites at the top of every folder and sort order, under their own
    heading.
- **Game list views.**
  - **Showcase**: the big picture and a row of games, as before.
  - **Big gallery**: large pictures in a grid.
  - **Small gallery**: many small pictures at once.
  - **Table**: one row per game with category, players, release date and
    record.
  - Pick a view in Settings → Game library, with the switcher next to the sort
    menu, or with **V**. The gamepad's Select button does the same.
  - In the galleries, ↑ ↓ move a whole row.
- **Language flags.** Language flags in the top bar and on the join screen
  switch the language in one click. Settings → Language still offers
  Automatic.
- **Games.** Bastard Backgammon, Yay, Ruthless Reversi, Super Solitaire,
  Krazy Kalaha and TikTakTok, with Swedish catalog texts. The arcade now has
  forty games.

### Fixed

- On phones, the open players and chat panel covered the button that closes
  it. The panel now has its own ✕.

## 2026-12-19 ([#19](https://github.com/rom/arcadelauncher/pull/19))

### Added

- **Games.** Raccoon Rally and Laser Cats, with Swedish catalog texts. The
  arcade now has thirty-four games.

## 2026-12-19 ([#18](https://github.com/rom/arcadelauncher/pull/18))

### Added

- **Games.** ArrowsnAxes, Master Mahjong, Dominoes Caliente and Grandmaster
  Go, with Swedish catalog texts. The arcade now has thirty-two games.

## 2026-12-19 ([#17](https://github.com/rom/arcadelauncher/pull/17))

### Added

- **Languages.** The menu is available in English and Swedish (svenska).
  It follows the browser's language unless you pick one under
  **Settings → Language** or on the join screen.
  - Game texts can be translated with the catalog's new `translations`
    field, and all 28 games have Swedish texts.
  - Boss mode screens are generated in the chosen language.
  - Chat system lines and server errors are shown in each player's own
    language.
  - A test fails when a visible string has no translation.
- **Chat toggle.** **Settings → Look, sound & chat → Show the chat** hides
  the lobby chat, the in-game chat and the chat sound in this browser.
- **Child lock commands.** These flags change the child lock and exit, and
  a running arcade picks up the change:
  - `-childlock-status`
  - `-childlock-reset-master` and `-childlock-remove-master`
  - `-childlock-reset-game` and `-childlock-remove-game`
  - `-childlock-off`
- **Per-game PINs.** A locked game can have a PIN of its own. The master
  PIN still unlocks it.
- **Library.** Game folders, five sort orders (arcade order, A → Z, Z → A,
  category, release date), hiding games, and a `released` date in the
  catalog.
- **Child lock.** A PIN guards chosen games and the Settings tab.
- **Themes.**
  - 60s, 70s and 80s flipper halls.
  - Amusement parks #1–#3.
  - Boy's rooms #1 and #2.
- **Games.** Cat Conflict, PetEmulator and PoolnSnooker.
- **README.** The README's game table now describes each game.

### Changed

- **Child lock on the server.** The child lock is now kept by the server in
  `<dataDir>/childlock.json`, as PBKDF2-SHA256 hashes, instead of in each
  browser. It applies to every browser and device. Wrong PINs are slowed
  down on the server, and changes need the master PIN.

### Removed

- `web/js/sha256.js`: hashing PINs in the browser is no longer needed.

## 2026-12-19 ([#15](https://github.com/rom/arcadelauncher/pull/15), [#16](https://github.com/rom/arcadelauncher/pull/16))

### Added

- Backroom Poker ([#16](https://github.com/rom/arcadelauncher/pull/16)).
- **Boss mode** ([#15](https://github.com/rom/arcadelauncher/pull/15)).
  One key (F8 by default) pauses the game and mutes it behind a
  spreadsheet, a slide deck, a report or a code wiki, each with fresh
  generated content. Pressing the key again brings the game back.

## 2026-12-11

### Added

- Wolf van Doomstein ([#14](https://github.com/rom/arcadelauncher/pull/14)).
- 50 Hz ([#13](https://github.com/rom/arcadelauncher/pull/13)).
- Battlechess and Droid ([#12](https://github.com/rom/arcadelauncher/pull/12)).
- WW2 Air Battle ([#11](https://github.com/rom/arcadelauncher/pull/11)).

### Changed

- The systemd unit and the SELinux policy now allow public ports
  8080–8149, which leaves room for more games
  ([#11](https://github.com/rom/arcadelauncher/pull/11)).

## 2026-12-10

### Added

- Hoodlum Fighter ([#10](https://github.com/rom/arcadelauncher/pull/10)).
- Radium and Undervattensbåt ([#9](https://github.com/rom/arcadelauncher/pull/9)).
- Mad Marbles ([#8](https://github.com/rom/arcadelauncher/pull/8)).
- Patch Tuesday ([#7](https://github.com/rom/arcadelauncher/pull/7)).

## 2026-12-09

### Added

- Noxxaz ([#6](https://github.com/rom/arcadelauncher/pull/6)).
- **Themes** ([#5](https://github.com/rom/arcadelauncher/pull/5),
  [#6](https://github.com/rom/arcadelauncher/pull/6)).
  - Original.
  - 70s, 80s and 90s computer.
  - Two arcade halls.
  - Two steampunk themes.
  - Sci-fi #1–#3.
  - Two cyberpunk themes.
  - Two circuit board themes.
  - The `theme` setting picks the default theme.
- Minimotors and BZT ([#5](https://github.com/rom/arcadelauncher/pull/5)).
- Walle the Worm ([#4](https://github.com/rom/arcadelauncher/pull/4)).

### Changed

- **Layout** ([#6](https://github.com/rom/arcadelauncher/pull/6)). The
  layout now works on every screen size, from phones (upright and
  sideways) to 4K TVs.
- **Way back to the arcade** ([#6](https://github.com/rom/arcadelauncher/pull/6)).
  Every game now shows how to get back to the arcade: an always-visible
  tab, a bar that appears when the mouse reaches the top edge, and the hint
  to hold Esc.

## 2026-12-08

### Added

- **First release.** It includes:
  - the launcher with per-game origins, the gateway and the bridge;
  - shared keyboard and gamepad input;
  - the hall of fame, chat and the online list;
  - the sandbox (Landlock, seccomp, capabilities, systemd, SELinux and
    AppArmor);
  - ten games: Crish Crash, Dashing Boulders, Pax Max, Stars 'n'
    Asteroids, Tetrox, Wizard Pinball, Lords of the Lowlands, Star
    Defender, Star Invaders and Rivets 'n' Ruin.

### Changed

- `-port` now moves the game ports along with the launcher
  ([#3](https://github.com/rom/arcadelauncher/pull/3)).

### Fixed

- Builds on macOS ([#2](https://github.com/rom/arcadelauncher/pull/2)).
- Removed a stray screenshot from `web/` ([#1](https://github.com/rom/arcadelauncher/pull/1)).
