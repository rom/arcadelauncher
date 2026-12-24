#!/usr/bin/env bash
# Builds a ready-made package for this computer's system: the launcher and
# every game, to unpack and start without git, Go or Node.
#
# Usage: scripts/package.sh [-v VERSION] [-o OUT_DIR] [-w WORK_DIR] [GAME_ID...]
#   -v VERSION   name of the version             (default: git describe)
#   -o DIR       where the package is written    (default: ./dist)
#   -w DIR       where the games are built       (default: ./build/package-src)
#   GAME_ID...   only these games, to try the script out
#
# Result: DIR/arcade-VERSION-OS-ARCH.tar.gz and its .sha256. The release
# workflow (.github/workflows/release.yml) runs this on every system.
set -euo pipefail
here=$(cd "$(dirname "$0")/.." && pwd)
cd "$here"
version=$(git describe --tags --always --dirty) out=$here/dist work=$here/build/package-src
while getopts "v:o:w:h" o; do
  case "$o" in
    v) version=$OPTARG ;;
    o) out=$OPTARG ;;
    w) work=$OPTARG ;;
    *) sed -n '2,14p' "$0"; exit 1 ;;
  esac
done
shift $((OPTIND - 1))
case "$version" in ''|*[!A-Za-z0-9._-]*) echo "bad version $version" >&2; exit 1 ;; esac

name=arcade-$version-$(go env GOOS)-$(go env GOARCH)
mkdir -p "$out" "$work"
out=$(cd "$out" && pwd) work=$(cd "$work" && pwd)
stage=$(mktemp -d "$out/.package.XXXXXX")
trap 'rm -rf "$stage"' EXIT
dir=$stage/$name
mkdir -p "$dir/bin" "$dir/configs" "$dir/licenses"

make build VERSION="$version" BIN="$dir/bin/arcade"
scripts/build-games.sh -u -o "$dir/games" -w "$work" "$@"

cp configs/arcade.json "$dir/configs/"
cp -R deploy docs README.md LICENSE "$dir/"
mkdir "$dir/scripts"
cp scripts/install.sh scripts/gen-selfsigned.sh scripts/letsencrypt.sh "$dir/scripts/"
cat > "$dir/start.sh" <<'START'
#!/bin/sh
# Starts the arcade at http://localhost:8080. Options: bin/arcade -h
cd "$(dirname "$0")" && exec bin/arcade -config configs/arcade.json "$@"
START
chmod 755 "$dir/start.sh"

# what is inside: the exact source of the launcher and of every game
{
  echo "Arcade $version, built for $(go env GOOS)/$(go env GOARCH)."
  echo "The source code of everything in this package:"
  echo
  echo "arcade https://github.com/rom/arcadelauncher $(git rev-parse HEAD)"
  for g in "$dir"/games/*/; do
    id=$(basename "$g") src=$work/$(basename "$g")
    echo "$id $(git -C "$src" remote get-url origin) $(git -C "$src" rev-parse HEAD)"
    if [ -f "$src/LICENSE" ]; then cp "$src/LICENSE" "$dir/licenses/$id.txt"; fi
  done
} > "$dir/SOURCES.txt"

"$dir/bin/arcade" -config "$dir/configs/arcade.json" -check-config
export COPYFILE_DISABLE=1 # no macOS extras in the archive
tar -C "$stage" -czf "$out/$name.tar.gz" "$name"
(cd "$out" && shasum -a 256 "$name.tar.gz" > "$name.tar.gz.sha256")
echo "$out/$name.tar.gz"
