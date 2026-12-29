# Arcade launcher

One cabinet for fifty-eight browser games, with a shared menu, a shared hall of
fame, chat, a list of who is online, and one set of keyboard and gamepad
controls for every game. The launcher is a single static Go binary with a
Preact UI. It starts each game's server, keeps it running, shows it in a
frame and takes over again when you leave the game. Each game runs as its
own sandboxed process in its own browser origin. And when someone walks
by, the boss key (F8) pauses the game behind a spreadsheet, a slide deck, a
report or a code wiki. Everyone who shares a browser can be a saved player
with settings, language, theme, sort order and view of their own. Every game
has categories and facts such as online play or co-op, to search, filter and
sort by. Players can mark favourites, pick a showcase,
gallery or table view, sort the games, put them in their own folders, hide
the ones they never play, choose a larger text size, and lock games (and
the settings) behind a parent PIN, which can be reset from the command
line. **Arcade Cup** is for people in the same room: a cup night over three
to five games, a game of the day with a fresh score table, a stamp card with
badges, and a button that picks a game you have not played. The menu speaks
English and Swedish, switched with the flags in the top right corner, and
every game speaks both and opens in the arcade's language.

<p align="center">
  <img src="docs/images/arcade-games.webp" alt="The Arcade launcher: game picker, controls, online list and lobby chat" width="900">
</p>

| Game | Type | Players | What it is | Repository |
|------|------|---------|------------|------------|
| Crish Crash | Puzzle | 1 | Match-three with gems, boosters, ice and time bombs; 12 levels | [rom/Crishcrash](https://github.com/rom/Crishcrash) |
| Dashing Boulders | Action puzzle | 1 | Dig through caves, dodge falling boulders and monsters, collect gems; 12 caves | [rom/Dashing-bolders](https://github.com/rom/Dashing-bolders) |
| Pax Max | Maze | 1 | Eat every dot in neon mazes while four ghosts chase you | [rom/Paxmax](https://github.com/rom/Paxmax) |
| Stars 'n' Asteroids | Shooter | 1 | Thrust-and-rotate space shooter against rocks, saucers and bosses; 35 levels | [rom/Stars_n_Asteroids](https://github.com/rom/Stars_n_Asteroids) |
| Tetrox | Puzzle | 1 | Falling-block puzzle with hold, ghost piece and T-spins; 30 levels | [rom/Tetrox](https://github.com/rom/Tetrox) |
| Wizard Pinball | Pinball | 1-4 | Physics pinball, 2D or 3D, ten tables, table editor, online multiplayer | [rom/Wizard_Pinball](https://github.com/rom/Wizard_Pinball) |
| Lords of the Lowlands | Strategy | 1-8 online | Isometric real-time strategy from the Dawn Age to the stars, vs AI or online | [rom/Lords_of_the_Lowlands](https://github.com/rom/Lords_of_the_Lowlands) |
| Star Defender | Shooter | 1 | Side-scrolling shooter: save your colonists from abduction; 30 waves | [rom/Star_Defender](https://github.com/rom/Star_Defender) |
| Star Invaders | Shooter | 1 | Fixed shooter against descending alien fleets, bosses and power-ups; 25 levels | [rom/Star_invaders](https://github.com/rom/Star_invaders) |
| Rivets 'n' Ruin | Shooter | 1-2 | Fly low over enemy capital ships and wreck their guns; upgrades, bosses, co-op | [rom/rivets_n_ruin](https://github.com/rom/rivets_n_ruin) |
| Walle the Worm | Snake | 1 | Snake game: grow a hungry worm through 30 levels in six worlds | [rom/walle-the-worm](https://github.com/rom/walle-the-worm) |
| Minimotors | Racing | 1-4 | Top-down mini-car racing on 12 tracks, vs AI or up to four friends | [rom/minimotors](https://github.com/rom/minimotors) |
| BZT | 3D shooter | 1 | First-person wireframe tank battle across 12 sectors | [rom/BZT](https://github.com/rom/BZT) |
| Noxxaz | Shooter | 1 | Isometric flying shooter: steer altitude through fortress walls; 24 levels | [rom/Noxxaz](https://github.com/rom/Noxxaz) |
| Patch Tuesday | Puzzle | 1 | Falling-block puzzle about patching servers before the maintenance window closes | [rom/Patch-tuesday](https://github.com/rom/Patch-tuesday) |
| Mad Marbles | Racing | 1 | Roll a marble down isometric obstacle courses against the clock | [rom/Mad-marbels](https://github.com/rom/Mad-marbels) |
| Radium | Shoot 'em up | 1 | Shoot-em-up over giant dreadnoughts, then land to blow the reactor; 12 ships | [rom/Radium](https://github.com/rom/Radium) |
| Undervattensbåt | Action | 1 | Submarine action: periscope, torpedoes and depth-charge dodging; 24 levels | [rom/Uboat](https://github.com/rom/Uboat) |
| Hoodlum Fighter | Fighting | 1-2 | 2D street fighter with specials, combos and supers; 20 fighters, 40 levels | [rom/Hoodlum-fighter](https://github.com/rom/Hoodlum-fighter) |
| WW2 Air Battle | Shoot 'em up | 1 | Vertical-scrolling WW2 air shooter, four planes, 40 missions per campaign | [rom/WW2-airbattle](https://github.com/rom/WW2-airbattle) |
| Battlechess | Strategy | 1 | Chess where every capture is decided by a real-time duel; 40 armies | [rom/Battlechess](https://github.com/rom/Battlechess) |
| Droid | Action / Hacking | 1 | Top-down shooter: hack enemy robots and take over their bodies; 40 decks | [rom/Droid](https://github.com/rom/Droid) |
| 50 Hz | Arcade strategy | 1 | Real-time power-grid balancing: keep the frequency at 50 Hz; 40 levels | [rom/50Hz](https://github.com/rom/50Hz) |
| Wolf van Doomstein | FPS | 1 | Retro first-person shooter: 40 floors of demons, secrets and bosses | [rom/Wolf-van-doomstein](https://github.com/rom/Wolf-van-doomstein) |
| Backroom Poker | Cards | 1 | Poker (Hold'em, Omaha, Stud and more) against computer players with personalities | [rom/BackroomPoker](https://github.com/rom/BackroomPoker) |
| Cat Conflict | Tower defense | 1 | Tower defense with cat clans against big-cat bosses; 40 levels | [rom/CatConflict](https://github.com/rom/CatConflict) |
| PetEmulator | Action sandbox | 1 | Silly 3D pet sandbox: play a goat, cat, dog or frog through 40 levels of mischief | [rom/PetEmulator](https://github.com/rom/PetEmulator) |
| PoolnSnooker | Sports | 1 | Pool and snooker with real ball physics against 16 computer opponents | [rom/PoolnSnooker](https://github.com/rom/PoolnSnooker) |
| ArrowsnAxes | Sports | 1 | Throw darts, axes, knives and arrows through 40 levels and four bosses | [rom/ArrowsnAxes](https://github.com/rom/ArrowsnAxes) |
| Master Mahjong | Puzzle | 1-4 | Mahjong solitaire on dozens of layouts plus the four-seat table game, in 2D or 3D | [rom/MasterMahjong](https://github.com/rom/MasterMahjong) |
| Dominoes Caliente | Board game | 1 | Six dominoes variants across a 40-level campaign with bosses, in 2D or 3D | [rom/DominoesCaliente](https://github.com/rom/DominoesCaliente) |
| Grandmaster Go | Strategy | 1-2 | Go on 9×9, 13×13 or 19×19 against six masters, with eight rule sets | [rom/GrandmasterGo](https://github.com/rom/GrandmasterGo) |
| Raccoon Rally | Platformer | 1 | Raccoon snack heists, gang fights, races and first-person joyrides; 40 levels | [rom/RaccoonRally](https://github.com/rom/RaccoonRally) |
| Laser Cats | Action / party | 1 | Cat comedy: chase laser dots, knock things off tables, round up kittens; 40 levels | [rom/LaserCats](https://github.com/rom/LaserCats) |
| Bastard Backgammon | Board game | 1-2 | Backgammon, Nackgammon and Hypergammon with the doubling cube and dirty tricks; 40 levels | [rom/BastardBackgammon](https://github.com/rom/BastardBackgammon) |
| YaY – Yet another Yatzi | Dice game | 1-4 | Yatzy, Yahtzee and four more rule sets against animated opponents; 40 levels | [rom/Yay](https://github.com/rom/Yay) |
| Ruthless Reversi | Board game | 1-2 | Othello in eight variants against twenty gloating rivals, in 2D or 3D; 40 levels | [rom/RuthlessReversi](https://github.com/rom/RuthlessReversi) |
| Super Solitaire | Cards | 1 | 23 solitaire games, from Klondike and FreeCell to Spider and Pyramid; 40 levels | [rom/SuperSolitaire](https://github.com/rom/SuperSolitaire) |
| Krazy Kalaha | Board game | 1 | Mancala in seven rule sets, with star, bomb and swirl pits; 40 levels | [rom/KrazyKalaha](https://github.com/rom/KrazyKalaha) |
| TikTakTok | Board game | 1-2 | Tic-tac-toe and its family (connect four, gomoku, 3D qubic, ultimate) in nine variants; 40 levels | [rom/TikTakTok](https://github.com/rom/TikTakTok) |
| Hnefa! | Board game | 1-2 | Hnefatafl, the Viking king's table, in eight rule sets from 7×7 to 19×19; 40 levels | [rom/Hnefa](https://github.com/rom/Hnefa) |
| SuperSudoku | Puzzle | 1 | Sudoku in grids from 4×4 to 16×16 and many variants (killer, jigsaw, windoku…); 40 levels through a year in Japan | [rom/SuperSudoku](https://github.com/rom/SuperSudoku) |
| Ordjakt | Word game | 1 | Seven word games (crossword board, hangman, word search…) in English, Swedish, German or Italian; 40 levels | [rom/Ordjakt](https://github.com/rom/Ordjakt) |
| Kortbordet | Cards | 1-8 online | Fifteen classic card games (Hearts, Whist, Gin Rummy, Kasino…) against the computer or friends online; 40 levels | [rom/Kortbordet](https://github.com/rom/Kortbordet) |
| BrickBreaker | Arcade | 1 | Brick breaking in eight variants with bosses, capsules and lasers, in 2D or 3D; 40 levels | [rom/BrickBreaker](https://github.com/rom/BrickBreaker) |
| GreatSisters | Platformer | 1-2 | Two sisters in a dream world, alone or together on one screen; eight worlds with a boss each, 40 levels | [rom/GreatSisters](https://github.com/rom/GreatSisters) |
| GeoQuiz | Quiz | 1-12 | Geography quiz on a 3D globe: twelve rulesets, a 100-level World Tour, parties and online rooms | [rom/GeoQuiz](https://github.com/rom/GeoQuiz) |
| NoMemory | Memory | 1-6 | Find the pairs before a goldfish, a gnome or an elephant does: 216 cards, nine rulesets, in 2D or 3D; 35 levels | [rom/NoMemory](https://github.com/rom/NoMemory) |
| Slingshot Salvage | Cave flyer | 1-2 | Tow a swinging core out of caves under gravity, alone or two ships on one core; cave editor, 40 levels | [rom/SlingshotSalvage](https://github.com/rom/SlingshotSalvage) |
| RollinRollinRollin | Racing | 1-4 | Roll a monkey in a glass ball through tilting 3D levels, or race, bowl and brawl with friends; 60 levels | [rom/RollinRollinRollin](https://github.com/rom/RollinRollinRollin) |
| Donut Dash | Action | 1-8 | A shark and a mole win back stolen lunches in 3D: eat, fight, race and build robots; two on one screen or 2-8 online, 40 levels | [rom/DonutDash](https://github.com/rom/DonutDash) |
| Robber Barons | Action | 1 | Rob trains, banks and stagecoaches with a gang of lovable villains in a wild-west shoot-out, in 2D or 3D; 40 levels | [rom/RobberBarons](https://github.com/rom/RobberBarons) |
| Putt Luck | Sports | 1-8 | Crazy mini golf on 48 silly holes in eight worlds, with eight rule sets and a course editor, in 2D or 3D | [rom/PuttLuck](https://github.com/rom/PuttLuck) |
| Spare Me! | Sports | 1-4 | Bowling with animals: nine rule sets, eight silly alleys and pins that run away, in 2D or 3D; 40 levels | [rom/SpareMe](https://github.com/rom/SpareMe) |
| Hattori Hanzo | Fighting | 1 | Samurai duels in 3D: ninjas, armies, oni and dragons, from a bamboo sword to an eight-headed serpent; 40 chapters | [rom/HattoriHanzo](https://github.com/rom/HattoriHanzo) |
| Battle of Britain: Skies of 1940 | Shooter | 1-4 | 3D air combat over the Channel for both sides, from the cockpit, the gun turret and the bomb sight; 30 historical missions, two on one screen or 2-4 online | [rom/BattleofBritain](https://github.com/rom/BattleofBritain) |
| Warthog | Flight action | 1 | Close air support in 3D from the cockpit of an A-10: guns, missiles and night vision; five campaigns, 42 missions | [rom/Warthog](https://github.com/rom/Warthog) |
| Gripen | Flight action | 1 | Fly the JAS 39 for Sweden, Ukraine or NATO in 3D: dogfights, ground attack, datalink, air refuelling and road landings; 21 campaigns, 108 missions, free flight and a mission editor | [rom/Gripen](https://github.com/rom/Gripen) |

## Quick start

**Ready-made package.** The [releases](https://github.com/rom/arcadelauncher/releases)
have one file per system (Linux and macOS, Intel/AMD and ARM) with the
launcher and every game. Nothing else is needed. Unpack it and run
`./start.sh`, see [docs/USAGE.md](docs/USAGE.md#ready-made-package).

**From source.** Requirements: Linux or macOS, Go, git, make and, for a few
games, Node.js.

```bash
make build
```

```bash
make games
```

```bash
make run
```

The first command builds `bin/arcade`. The second clones and builds the fifty-eight
games into `./games`. The third starts the launcher. Open
<http://localhost:8080/>, choose a player name and press **Insert coin**.
The **Help** tab explains searching, filtering, sorting and players.

## Documentation

- [docs/USAGE.md](docs/USAGE.md): playing, shared controls, configuration,
  installing as a service, HTTPS (self-signed and Let's Encrypt),
  moderation, troubleshooting.
- [docs/DESIGN.md](docs/DESIGN.md): architecture, per-game origins,
  gateway, bridge protocol, input layer, chat, hall of fame, UI.
- [docs/SECURITY.md](docs/SECURITY.md): threat model and the hardening
  layers: browser isolation, Landlock, seccomp, capabilities, systemd,
  SELinux and AppArmor.
- [docs/CHANGELOG.md](docs/CHANGELOG.md): what changed in each release.

## Layout

| Path | Contents |
|------|----------|
| `cmd/arcade` | the launcher binary |
| `internal/` | the engine layer: `config`, `supervisor`, `spawn`, `gateway`, `hub`, `halloffame`, `daily`, `childlock`, `server`, `sandbox` |
| `web/` | the launcher UI and the bridge script (embedded); translations in `web/i18n/` |
| `configs/arcade.json` | the game catalog |
| `deploy/` | systemd units, SELinux module, AppArmor profile |
| `scripts/` | building the games, packaging, installing, certificates |
| `.github/workflows/` | building and publishing a release when a version is tagged |

## Tests

```bash
make test
```

## Licence

GPL-3.0, see [LICENSE](LICENSE). The bundled Preact and htm (MIT) and the
Orbitron and Inter fonts (OFL) keep their own licences, in `web/vendor/`
and `web/fonts/`.
