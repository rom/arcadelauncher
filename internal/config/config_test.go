package config

import (
	"bytes"
	"io"
	"os"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"testing"
)

func noEnv(string) (string, bool) { return "", false }

func load(t *testing.T, args ...string) *Config {
	t.Helper()
	cfg, _, err := Load(args, noEnv, io.Discard)
	if err != nil {
		t.Fatalf("Load(%v): %v", args, err)
	}
	return cfg
}

func TestShippedConfigIsValid(t *testing.T) {
	cfg := load(t, "-config", "../../configs/arcade.json")
	if len(cfg.Games) != 55 {
		t.Fatalf("want 55 games, got %d", len(cfg.Games))
	}
	for _, g := range cfg.Games {
		if g.HighScores == nil || len(g.HighScores.Paths) == 0 {
			t.Errorf("%s: no high score source", g.ID)
		}
		if len(g.Keys) == 0 {
			t.Errorf("%s: no key mapping", g.ID)
		}
		if g.Source == nil || g.Source.Repo == "" {
			t.Errorf("%s: no build source", g.ID)
		}
		if g.Released == "" {
			t.Errorf("%s: no release date (the UI sorts by it)", g.ID)
		}
		// unknown labels fail validation, which load runs
		if len(g.Categories) == 0 || len(g.Features) == 0 {
			t.Errorf("%s: needs categories and features (the UI filters by them)", g.ID)
		}
		if MaxPlayers(g.Players) == 0 {
			t.Errorf("%s: players %q has no number (the UI sorts by it)", g.ID, g.Players)
		}
	}
}

// The hardened systemd unit only lets the launcher bind the port ranges it
// lists. With the shipped configuration every game's public and loopback
// port must fall inside them, or the last games cannot start there.
func TestShippedPortsFitSystemdUnit(t *testing.T) {
	cfg := load(t, "-config", "../../configs/arcade.json")
	unit, err := os.ReadFile("../../deploy/systemd/arcade.service")
	if err != nil {
		t.Fatal(err)
	}
	var ranges [][2]int
	for _, m := range regexp.MustCompile(`(?m)^SocketBindAllow=tcp:(\d+)(?:-(\d+))?$`).FindAllStringSubmatch(string(unit), -1) {
		lo, _ := strconv.Atoi(m[1])
		hi := lo
		if m[2] != "" {
			hi, _ = strconv.Atoi(m[2])
		}
		ranges = append(ranges, [2]int{lo, hi})
	}
	allowed := func(port int) bool {
		for _, r := range ranges {
			if port >= r[0] && port <= r[1] {
				return true
			}
		}
		return false
	}
	base := cfg.Routing.BasePort
	if base == 0 {
		base = cfg.Port + 1
	}
	internal := cfg.Routing.InternalBasePort
	if internal == 0 {
		t.Fatal("no internal base port in the shipped configuration")
	}
	n := len(cfg.Games)
	for _, p := range []int{cfg.Port, base, base + n - 1, internal, internal + n - 1} {
		if !allowed(p) {
			t.Errorf("port %d is not in the SocketBindAllow ranges of arcade.service %v", p, ranges)
		}
	}
}

func TestFlagsOverrideFile(t *testing.T) {
	cfg := load(t, "-config", "../../configs/arcade.json", "-port", "9000", "-base-port", "9001", "-log-level", "debug")
	if cfg.Port != 9000 || cfg.Routing.BasePort != 9001 || cfg.LogLevel != "debug" {
		t.Fatalf("flags not applied: port=%d base=%d level=%s", cfg.Port, cfg.Routing.BasePort, cfg.LogLevel)
	}
	if got := cfg.GamePort(2); got != 9003 {
		t.Fatalf("GamePort(2) = %d, want 9003", got)
	}
}

func TestGamePortsFollowLauncherPort(t *testing.T) {
	cfg := load(t, "-config", "../../configs/arcade.json", "-port", "9000")
	if cfg.Port != 9000 || cfg.GamePort(0) != 9001 || cfg.GamePort(9) != 9010 {
		t.Fatalf("port=%d games %d-%d, want 9000 and 9001-9010", cfg.Port, cfg.GamePort(0), cfg.GamePort(9))
	}
	if err := cfg.Validate(); err != nil {
		t.Fatalf("-port 9000 rejected: %v", err)
	}
	def := load(t, "-config", "../../configs/arcade.json")
	if def.Port != 8080 || def.GamePort(0) != 8081 {
		t.Fatalf("defaults moved: port=%d first game %d", def.Port, def.GamePort(0))
	}
	// an explicit base port is kept, and an overlap is still an error
	clash := load(t, "-config", "../../configs/arcade.json", "-port", "8085", "-base-port", "8081")
	if err := clash.Validate(); err == nil || !strings.Contains(err.Error(), "overlap") {
		t.Fatalf("overlap not reported: %v", err)
	}
	if hi := load(t, "-config", "../../configs/arcade.json", "-port", "65530"); hi.Validate() == nil {
		t.Fatalf("game ports beyond 65535 accepted")
	}
}

func TestEnvOverride(t *testing.T) {
	env := func(k string) (string, bool) {
		if k == "ARCADE_PORT" {
			return "7000", true
		}
		return "", false
	}
	cfg, _, err := Load([]string{"-config", "../../configs/arcade.json"}, env, io.Discard)
	if err != nil {
		t.Fatal(err)
	}
	if cfg.Port != 7000 {
		t.Fatalf("ARCADE_PORT ignored: %d", cfg.Port)
	}
}

func validConfig() *Config {
	c := Default()
	c.Games = []Game{
		{ID: "one", Title: "One", Mode: "managed", Command: "one", HealthPath: "/"},
		{ID: "two", Title: "Two", Mode: "external", Upstream: "127.0.0.1:9999", HealthPath: "/"},
	}
	return c
}

func TestValidate(t *testing.T) {
	if err := validConfig().Validate(); err != nil {
		t.Fatalf("valid config rejected: %v", err)
	}
	withLang := validConfig()
	withLang.Games[0].Language = &Language{Storage: "game.settings.v1", Field: "settings.language"}
	if err := withLang.Validate(); err != nil {
		t.Fatalf("language rejected: %v", err)
	}
	withLang.Games[0].Language = &Language{Storage: "game.lang"}
	if err := withLang.Validate(); err != nil {
		t.Fatalf("plain text language rejected: %v", err)
	}
	cases := map[string]func(c *Config){
		"duplicate id":        func(c *Config) { c.Games[1].ID = "one" },
		"bad id":              func(c *Config) { c.Games[0].ID = "../etc" },
		"bad color":           func(c *Config) { c.Games[0].Color = "red" },
		"cover with path":     func(c *Config) { c.Games[0].Cover = "../x.jpg" },
		"overlapping ports":   func(c *Config) { c.Routing.BasePort = c.Port },
		"bad routing":         func(c *Config) { c.Routing.Mode = "magic" },
		"subdomain no domain": func(c *Config) { c.Routing.Mode = "subdomain" },
		"tls without files":   func(c *Config) { c.TLS.Enabled = true },
		"external no port":    func(c *Config) { c.Games[1].Upstream = "localhost" },
		"no command":          func(c *Config) { c.Games[0].Command = "" },
		"command escapes":     func(c *Config) { c.Games[0].Command = "../two/one" },
		"absolute command":    func(c *Config) { c.Games[0].Command = "/bin/sh" },
		"bad address":         func(c *Config) { c.Address = "example.com" },
		"no games":            func(c *Config) { c.Games = nil },
		"bad release date":    func(c *Config) { c.Games[0].Released = "12/11/2026" },
		"language no storage": func(c *Config) { c.Games[0].Language = &Language{Field: "lang"} },
		"language bad field":  func(c *Config) { c.Games[0].Language = &Language{Storage: "k", Field: "a..b"} },
		"unknown category":    func(c *Config) { c.Games[0].Categories = []string{"puzzel"} },
		"category twice":      func(c *Config) { c.Games[0].Categories = []string{"puzzle", "puzzle"} },
		"unknown feature":     func(c *Config) { c.Games[0].Features = []string{"multiplayer"} },
		"nobody can play":     func(c *Config) { c.Games[0].Features = []string{"3d"} },
		"coop alone":          func(c *Config) { c.Games[0].Features = []string{"single", "coop"} },
		"online for one": func(c *Config) {
			c.Games[0].Players, c.Games[0].Features = "1", []string{"single", "online"}
		},
		"four but single":     func(c *Config) { c.Games[0].Players, c.Games[0].Features = "1-4", []string{"single"} },
		"language deep field": func(c *Config) { c.Games[0].Language = &Language{Storage: "k", Field: "a.b.c.d.e"} },
	}
	for name, mutate := range cases {
		c := validConfig()
		mutate(c)
		if err := c.Validate(); err == nil {
			t.Errorf("%s: accepted", name)
		}
	}
}

func TestUnknownFieldsRejected(t *testing.T) {
	_, _, err := Load([]string{"-config", "testdata/unknown.json"}, noEnv, io.Discard)
	if err == nil || !strings.Contains(err.Error(), "unknown field") {
		t.Fatalf("want unknown field error, got %v", err)
	}
}

func TestOriginsPortRouting(t *testing.T) {
	c := validConfig()
	if got := c.LauncherOrigin("arcade.lan:8080"); got != "http://arcade.lan:8080" {
		t.Errorf("launcher origin %q", got)
	}
	if got := c.GameOrigin(1, "arcade.lan:8080"); got != "http://arcade.lan:8082" {
		t.Errorf("game origin %q", got)
	}
	if !c.HostAllowed("anything.example:8080") {
		t.Errorf("port routing without publicHost must accept any host")
	}
	c.PublicHost = "arcade.example.com"
	if c.HostAllowed("evil.example:8080") {
		t.Errorf("foreign host accepted with publicHost set")
	}
	for _, h := range []string{"arcade.example.com", "ARCADE.example.com:8080", "localhost:8080", "127.0.0.1", "[::1]:8080"} {
		if !c.HostAllowed(h) {
			t.Errorf("%s refused", h)
		}
	}
	if c.HostAllowed("") {
		t.Errorf("empty host accepted")
	}
}

func TestOriginsSubdomainRouting(t *testing.T) {
	c := validConfig()
	c.Routing.Mode = "subdomain"
	c.Routing.Domain = "arcade.example.com"
	c.TLS.Enabled = true
	c.Port = 443
	if got := c.GameOrigin(0, "x"); got != "https://one.arcade.example.com" {
		t.Errorf("game origin %q", got)
	}
	if got := c.LauncherOrigin("x"); got != "https://arcade.example.com" {
		t.Errorf("launcher origin %q", got)
	}
	if i := c.GameForHost("two.arcade.example.com:443"); i != 1 {
		t.Errorf("GameForHost = %d, want 1", i)
	}
	if i := c.GameForHost("arcade.example.com"); i != -1 {
		t.Errorf("launcher host mapped to game %d", i)
	}
	if i := c.GameForHost("one.evil.com"); i != -1 {
		t.Errorf("foreign host mapped to game %d", i)
	}
	if c.HostAllowed("arcade.example.com.evil.com") {
		t.Errorf("suffix trick accepted")
	}
}

func TestTheme(t *testing.T) {
	if cfg := load(t, "-config", "../../configs/arcade.json"); cfg.Theme != "original" {
		t.Fatalf("default theme %q, want original", cfg.Theme)
	}
	if cfg := load(t, "-config", "../../configs/arcade.json", "-theme", "steampunk2"); cfg.Theme != "steampunk2" || cfg.Validate() != nil {
		t.Fatalf("-theme steampunk2: theme %q, err %v", cfg.Theme, cfg.Validate())
	}
	if cfg := load(t, "-config", "../../configs/arcade.json", "-theme", "neon"); cfg.Validate() == nil {
		t.Fatal("unknown theme accepted")
	}
}

// Every theme the server accepts must exist in the UI, and the other way round.
func TestThemesMatchUI(t *testing.T) {
	js, err := os.ReadFile("../../web/js/themes.js")
	if err != nil {
		t.Fatal(err)
	}
	css, err := os.ReadFile("../../web/css/themes.css")
	if err != nil {
		t.Fatal(err)
	}
	ids := regexp.MustCompile(`(?m)^\s*\{ id: '([a-z0-9]+)'`).FindAllSubmatch(js, -1)
	var ui []string
	for _, m := range ids {
		ui = append(ui, string(m[1]))
	}
	if !slices.Equal(ui, Themes) {
		t.Fatalf("themes.js lists %v, config.Themes is %v", ui, Themes)
	}
	for _, id := range Themes[1:] { // "original" is the base stylesheet
		if !bytes.Contains(css, []byte(`[data-theme="`+id+`"]`)) {
			t.Errorf("themes.css has no rules for %s", id)
		}
	}
}

func TestMaxPlayers(t *testing.T) {
	for in, want := range map[string]int{"1": 1, "1-4": 4, "1-8 online": 8, "2–12": 12, "": 0, "many": 0} {
		if got := MaxPlayers(in); got != want {
			t.Errorf("MaxPlayers(%q) = %d, want %d", in, got, want)
		}
	}
}

// The UI names every category and feature the server accepts, and only those.
func TestLabelsMatchUI(t *testing.T) {
	js, err := os.ReadFile("../../web/js/criteria.js")
	if err != nil {
		t.Fatal(err)
	}
	for name, want := range map[string][]string{"CATEGORIES": Categories, "FEATURES": Features} {
		block := regexp.MustCompile(`(?s)export const ` + name + ` = \[\n(.*?)\n\];`).FindSubmatch(js)
		if block == nil {
			t.Fatalf("criteria.js has no %s", name)
		}
		var ui []string
		for _, m := range regexp.MustCompile(`(?m)^\s*\{ id: '([a-z0-9]+)'`).FindAllSubmatch(block[1], -1) {
			ui = append(ui, string(m[1]))
		}
		if !slices.Equal(ui, want) {
			t.Errorf("criteria.js %s lists %v, config has %v", name, ui, want)
		}
	}
}
