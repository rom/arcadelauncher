# Arcade launcher build helpers.
VERSION ?= $(shell git describe --tags --always --dirty 2>/dev/null || echo dev)
BIN     := bin/arcade
GOFLAGS := -trimpath -buildvcs=false
LDFLAGS := -s -w -X github.com/rom/arcadelauncher/internal/server.Version=$(VERSION)

# CGO must be off: the sandbox uses syscall.AllThreadsSyscall, which is only
# available in cgo-free binaries. The result is a fully static executable.
export CGO_ENABLED=0

.PHONY: all build games package test vet run certs install uninstall clean

all: build

build:
	go build $(GOFLAGS) -ldflags '$(LDFLAGS)' -o $(BIN) ./cmd/arcade

# clones and builds every game of configs/arcade.json into ./games
games:
	scripts/build-games.sh -c configs/arcade.json

# a ready-made package for this system, in ./dist
package:
	scripts/package.sh -v '$(VERSION)'

test: vet
	go test ./...

# also vet for macOS, the development platform, so Linux-only code stays
# behind build tags
vet:
	go vet ./...
	GOOS=darwin GOARCH=arm64 go vet ./...

# make run PORT=9000: launcher on 9000, games on 9001-9010
PORT ?= 8080
run: build
	$(BIN) -config configs/arcade.json -static-dir web -log-level debug -port $(PORT)

certs:
	scripts/gen-selfsigned.sh -o tls/arcade

install: build
	sudo scripts/install.sh -b $(BIN) -g games

uninstall:
	sudo scripts/install.sh --uninstall

clean:
	rm -rf bin build
