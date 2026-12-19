# Arcade launcher

One cabinet for twenty-eight browser games, with a shared menu, a shared hall of
fame, chat, a list of who is online, and one set of keyboard and gamepad
controls for every game. The launcher is a single static Go binary with a
Preact UI. It starts each game's server, keeps it running, shows it in a
frame and takes over again when you leave the game. Each game runs as its
own sandboxed process in its own browser origin. And when someone walks
by, the boss key (F8) pauses the game behind a spreadsheet, a slide deck, a
report or a code wiki.

<p align="center">
  <img src="docs/images/arcade-games.webp" alt="The Arcade launcher: game picker, controls, online list and lobby chat" width="900">
</p>

| Game | Repository |
|------|------------|
| Crish Crash | [rom/Crishcrash](https://github.com/rom/Crishcrash) |
| Dashing Boulders | [rom/Dashing-bolders](https://github.com/rom/Dashing-bolders) |
| Pax Max | [rom/Paxmax](https://github.com/rom/Paxmax) |
| Stars 'n' Asteroids | [rom/Stars_n_Asteroids](https://github.com/rom/Stars_n_Asteroids) |
| Tetrox | [rom/Tetrox](https://github.com/rom/Tetrox) |
| Wizard Pinball | [rom/Wizard_Pinball](https://github.com/rom/Wizard_Pinball) |
| Lords of the Lowlands | [rom/Lords_of_the_Lowlands](https://github.com/rom/Lords_of_the_Lowlands) |
| Star Defender | [rom/Star_Defender](https://github.com/rom/Star_Defender) |
| Star Invaders | [rom/Star_invaders](https://github.com/rom/Star_invaders) |
| Rivets 'n' Ruin | [rom/rivets_n_ruin](https://github.com/rom/rivets_n_ruin) |
| Walle the Worm | [rom/walle-the-worm](https://github.com/rom/walle-the-worm) |
| Minimotors | [rom/minimotors](https://github.com/rom/minimotors) |
| BZT | [rom/BZT](https://github.com/rom/BZT) |
| Noxxaz | [rom/Noxxaz](https://github.com/rom/Noxxaz) |
| Patch Tuesday | [rom/Patch-tuesday](https://github.com/rom/Patch-tuesday) |
| Mad Marbles | [rom/Mad-marbels](https://github.com/rom/Mad-marbels) |
| Radium | [rom/Radium](https://github.com/rom/Radium) |
| Undervattensbåt | [rom/Uboat](https://github.com/rom/Uboat) |
| Hoodlum Fighter | [rom/Hoodlum-fighter](https://github.com/rom/Hoodlum-fighter) |
| WW2 Air Battle | [rom/WW2-airbattle](https://github.com/rom/WW2-airbattle) |
| Battlechess | [rom/Battlechess](https://github.com/rom/Battlechess) |
| Droid | [rom/Droid](https://github.com/rom/Droid) |
| 50 Hz | [rom/50Hz](https://github.com/rom/50Hz) |
| Wolf van Doomstein | [rom/Wolf-van-doomstein](https://github.com/rom/Wolf-van-doomstein) |
| Backroom Poker | [rom/BackroomPoker](https://github.com/rom/BackroomPoker) |
| Cat Conflict | [rom/CatConflict](https://github.com/rom/CatConflict) |
| PetEmulator | [rom/PetEmulator](https://github.com/rom/PetEmulator) |
| PoolnSnooker | [rom/PoolnSnooker](https://github.com/rom/PoolnSnooker) |

## Quick start

Requirements: Linux, Go, git and make.

```bash
make build
```

```bash
make games
```

```bash
make run
```

The first command builds `bin/arcade`. The second clones and builds the twenty-eight
games into `./games`. The third starts the launcher. Open
<http://localhost:8080/>, choose a player name and press **Insert coin**.

## Documentation

- [docs/USAGE.md](docs/USAGE.md): playing, shared controls, configuration,
  installing as a service, HTTPS (self-signed and Let's Encrypt),
  moderation, troubleshooting.
- [docs/DESIGN.md](docs/DESIGN.md): architecture, per-game origins,
  gateway, bridge protocol, input layer, chat, hall of fame, UI.
- [docs/SECURITY.md](docs/SECURITY.md): threat model and the hardening
  layers: browser isolation, Landlock, seccomp, capabilities, systemd,
  SELinux and AppArmor.

## Layout

| Path | Contents |
|------|----------|
| `cmd/arcade` | the launcher binary |
| `internal/` | the engine layer: `config`, `supervisor`, `spawn`, `gateway`, `hub`, `halloffame`, `server`, `sandbox` |
| `web/` | the launcher UI and the bridge script (embedded) |
| `configs/arcade.json` | the game catalog |
| `deploy/` | systemd units, SELinux module, AppArmor profile |
| `scripts/` | building the games, installing, certificates |

## Tests

```bash
make test
```

## Licence

GPL-3.0, see [LICENSE](LICENSE). The bundled Preact and htm (MIT) and the
Orbitron and Inter fonts (OFL) keep their own licences, in `web/vendor/`
and `web/fonts/`.
