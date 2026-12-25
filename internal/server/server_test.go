package server

import (
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/rom/arcadelauncher/internal/config"
	"github.com/rom/arcadelauncher/internal/daily"
	"github.com/rom/arcadelauncher/internal/gateway"
	"github.com/rom/arcadelauncher/internal/halloffame"
	"github.com/rom/arcadelauncher/internal/hub"
	"github.com/rom/arcadelauncher/internal/plays"
	"github.com/rom/arcadelauncher/internal/supervisor"
	"github.com/rom/arcadelauncher/web"
)

func newServer(t *testing.T, mutate func(*config.Config)) (*Server, http.Handler) {
	t.Helper()
	cfg := config.Default()
	cfg.Games = []config.Game{{ID: "demo", Title: "Demo", Mode: "external", Upstream: "127.0.0.1:1", HealthPath: "/"}}
	if mutate != nil {
		mutate(cfg)
	}
	log := slog.New(slog.NewTextHandler(io.Discard, nil))
	h := hub.New(hub.Options{History: 10, MaxLength: 100, PerMinute: 10, MaxStreams: 5, MaxSessions: 10, SessionTTL: time.Hour, Log: log})
	s, err := New(Options{
		Config: cfg, UI: web.FS(), Hub: h, Supervisor: supervisor.New(cfg, "", nil, log),
		HoF: halloffame.New("", 10, time.Minute, nil, log), Daily: daily.New("", []daily.Game{{ID: "demo"}}, log), Plays: plays.New("", log), Log: log, AdminToken: "s3cret-admin-token",
	})
	if err != nil {
		t.Fatal(err)
	}
	s.SetGateways(make([]*gateway.Handler, len(cfg.Games)))
	return s, s.LauncherHandler()
}

type req struct {
	method, path, body string
	hdr                map[string]string
}

func do(h http.Handler, r req) *httptest.ResponseRecorder {
	hr := httptest.NewRequest(r.method, "http://arcade.lan:8080"+r.path, strings.NewReader(r.body))
	if r.body != "" {
		hr.Header.Set("Content-Type", "application/json")
	}
	for k, v := range r.hdr {
		hr.Header.Set(k, v)
	}
	w := httptest.NewRecorder()
	h.ServeHTTP(w, hr)
	return w
}

func TestJoinNeedsCSRFHeader(t *testing.T) {
	_, h := newServer(t, nil)
	body := `{"name":"Pixel Pilot"}`
	if w := do(h, req{"POST", "/api/session", body, nil}); w.Code != http.StatusForbidden {
		t.Errorf("join without X-Arcade: %d", w.Code)
	}
	if w := do(h, req{"POST", "/api/session", body, map[string]string{"X-Arcade": "1", "Origin": "http://arcade.lan:8081"}}); w.Code != http.StatusForbidden {
		t.Errorf("join from a game origin: %d", w.Code)
	}
	if w := do(h, req{"POST", "/api/session", body, map[string]string{"X-Arcade": "1", "Sec-Fetch-Site": "cross-site"}}); w.Code != http.StatusForbidden {
		t.Errorf("cross-site join: %d", w.Code)
	}
	w := do(h, req{"POST", "/api/session", body, map[string]string{"X-Arcade": "1", "Origin": "http://arcade.lan:8080", "Sec-Fetch-Site": "same-origin"}})
	if w.Code != http.StatusOK {
		t.Fatalf("join: %d %s", w.Code, w.Body)
	}
	c := w.Result().Cookies()
	if len(c) != 1 || c[0].Name != "arcade_sid" || !c[0].HttpOnly || c[0].SameSite != http.SameSiteStrictMode {
		t.Fatalf("session cookie %+v", c)
	}
	// the cookie identifies the player
	me := do(h, req{"GET", "/api/me", "", map[string]string{"Cookie": "arcade_sid=" + c[0].Value}})
	var got struct{ Player struct{ Name string } }
	json.Unmarshal(me.Body.Bytes(), &got)
	if got.Player.Name != "Pixel Pilot" {
		t.Errorf("/api/me = %s", me.Body)
	}
	// player endpoints need the cookie
	if w := do(h, req{"POST", "/api/chat", `{"text":"hi"}`, map[string]string{"X-Arcade": "1"}}); w.Code != http.StatusUnauthorized {
		t.Errorf("chat without session: %d", w.Code)
	}
	if w := do(h, req{"POST", "/api/chat", `{"text":"hi"}`, map[string]string{"X-Arcade": "1", "Cookie": "arcade_sid=" + c[0].Value}}); w.Code != http.StatusOK {
		t.Errorf("chat: %d %s", w.Code, w.Body)
	}
}

func TestOversizedBodyRefused(t *testing.T) {
	_, h := newServer(t, nil)
	big := `{"name":"` + strings.Repeat("a", 20<<10) + `"}`
	if w := do(h, req{"POST", "/api/session", big, map[string]string{"X-Arcade": "1"}}); w.Code < 400 {
		t.Errorf("20 KiB body accepted: %d", w.Code)
	}
}

func TestSecurityHeaders(t *testing.T) {
	_, h := newServer(t, nil)
	w := do(h, req{"GET", "/", "", nil})
	if w.Code != 200 {
		t.Fatalf("index: %d", w.Code)
	}
	csp := w.Header().Get("Content-Security-Policy")
	for _, want := range []string{"default-src 'none'", "script-src 'self'", "frame-src http://arcade.lan:8081", "frame-ancestors 'none'"} {
		if !strings.Contains(csp, want) {
			t.Errorf("CSP misses %q: %s", want, csp)
		}
	}
	for k, v := range map[string]string{"X-Frame-Options": "DENY", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer"} {
		if w.Header().Get(k) != v {
			t.Errorf("%s = %q", k, w.Header().Get(k))
		}
	}
	// the bridge source is not served from the launcher origin
	if w := do(h, req{"GET", "/bridge/bridge.js", "", nil}); w.Code != http.StatusNotFound {
		t.Errorf("bridge source served by the launcher: %d", w.Code)
	}
}

func TestHostCheck(t *testing.T) {
	_, h := newServer(t, func(c *config.Config) { c.PublicHost = "arcade.lan" })
	hr := httptest.NewRequest("GET", "http://rebind.attacker.example:8080/api/me", nil)
	w := httptest.NewRecorder()
	h.ServeHTTP(w, hr)
	if w.Code != http.StatusMisdirectedRequest {
		t.Errorf("foreign Host accepted: %d", w.Code)
	}
}

func TestAdminAuthAndThrottle(t *testing.T) {
	_, h := newServer(t, nil)
	if w := do(h, req{"GET", "/api/admin/status", "", nil}); w.Code != http.StatusUnauthorized {
		t.Errorf("no token: %d", w.Code)
	}
	if w := do(h, req{"GET", "/api/admin/status", "", map[string]string{"Authorization": "Bearer s3cret-admin-token"}}); w.Code != http.StatusOK {
		t.Errorf("valid token: %d %s", w.Code, w.Body)
	}
	limited := false
	for i := 0; i < 40; i++ {
		w := do(h, req{"GET", "/api/admin/status", "", map[string]string{"Authorization": "Bearer guess"}})
		if w.Code == http.StatusTooManyRequests {
			limited = true
			break
		}
	}
	if !limited {
		t.Fatal("token guessing is not throttled")
	}
	// once throttled, even the right token waits: guessing cannot continue
	if w := do(h, req{"GET", "/api/admin/status", "", map[string]string{"Authorization": "Bearer s3cret-admin-token"}}); w.Code != http.StatusTooManyRequests {
		t.Errorf("throttle bypassed: %d", w.Code)
	}
}

func TestClientIPUsesLastForwardedEntry(t *testing.T) {
	r := httptest.NewRequest("GET", "/", nil)
	r.RemoteAddr = "127.0.0.1:5000"
	r.Header.Set("X-Forwarded-For", "6.6.6.6, 203.0.113.7")
	if got := clientIP(r, true); got != "203.0.113.7" {
		t.Errorf("trusted proxy: %s", got)
	}
	if got := clientIP(r, false); got != "127.0.0.1" {
		t.Errorf("untrusted: %s", got)
	}
}

func TestChildLockAPI(t *testing.T) {
	dir := t.TempDir()
	_, h := newServer(t, func(c *config.Config) { c.DataDir = dir })
	hdr := map[string]string{"X-Arcade": "1", "Sec-Fetch-Site": "same-origin"}
	w := do(h, req{"POST", "/api/session", `{"name":"Parent"}`, hdr})
	if w.Code != http.StatusOK {
		t.Fatalf("join: %d", w.Code)
	}
	hdr["Cookie"] = "arcade_sid=" + w.Result().Cookies()[0].Value
	call := func(path, body string) (int, map[string]any) {
		m := "POST"
		if body == "" {
			m = "GET"
		}
		w := do(h, req{m, path, body, hdr})
		var out map[string]any
		json.Unmarshal(w.Body.Bytes(), &out)
		return w.Code, out
	}

	// no master yet: the settings are open
	code, out := call("/api/childlock", `{"op":"setMaster","pin":"2468"}`)
	if code != http.StatusOK || out["token"] == "" {
		t.Fatalf("set master: %d %v", code, out)
	}
	tok := out["token"].(string)
	// with a master, changes need the token
	if code, _ := call("/api/childlock", `{"op":"lockGame","game":"demo","on":true}`); code != http.StatusUnauthorized {
		t.Fatalf("change without token: %d", code)
	}
	if code, out := call("/api/childlock", `{"op":"lockGame","game":"demo","on":true,"token":"`+tok+`"}`); code != http.StatusOK {
		t.Fatalf("lock game: %d %v", code, out)
	}
	if code, _ := call("/api/childlock", `{"op":"lockGame","game":"nope","on":true,"token":"`+tok+`"}`); code != http.StatusNotFound {
		t.Fatalf("unknown game: %d", code)
	}
	code, out = call("/api/childlock", "")
	if code != http.StatusOK || out["master"] != true || out["games"].(map[string]any)["demo"] == nil {
		t.Fatalf("status: %d %v", code, out)
	}
	// the hashes never leave the server
	if strings.Contains(do(h, req{"GET", "/api/childlock", "", hdr}).Body.String(), "hash") {
		t.Fatal("status leaks hashes")
	}
	if code, _ := call("/api/childlock/check", `{"game":"demo","pin":"1111"}`); code != http.StatusForbidden {
		t.Fatalf("wrong game PIN: %d", code)
	}
	if code, _ := call("/api/childlock/check", `{"game":"demo","pin":"2468"}`); code != http.StatusOK {
		t.Fatalf("game PIN: %d", code)
	}
	code, out = call("/api/childlock/check", `{"pin":"2468"}`)
	if code != http.StatusOK || out["token"] == nil {
		t.Fatalf("settings PIN: %d %v", code, out)
	}
	// three wrong PINs make the next try wait
	for i := 0; i < 3; i++ {
		call("/api/childlock/check", `{"pin":"0000"}`)
	}
	if code, out := call("/api/childlock/check", `{"pin":"2468"}`); code != http.StatusTooManyRequests || out["wait"] == nil {
		t.Fatalf("after three misses: %d %v", code, out)
	}
	if code, _ := call("/api/childlock", `{"op":"off","token":"`+tok+`"}`); code != http.StatusOK {
		t.Fatalf("off: %d", code)
	}
	if code, out := call("/api/childlock", ""); code != http.StatusOK || out["master"] != false {
		t.Fatalf("after off: %v", out)
	}
}

// The passphrase is asked for once per browser: switching players with a
// valid session does not need it, a forged session does not help.
func TestSwitchPlayerKeepsPassphrase(t *testing.T) {
	s, h := newServer(t, nil)
	s.passphrase = []byte("opensesame")
	join := func(body, sid string) *httptest.ResponseRecorder {
		hdr := map[string]string{"X-Arcade": "1"}
		if sid != "" {
			hdr["Cookie"] = "arcade_sid=" + sid
		}
		return do(h, req{"POST", "/api/session", body, hdr})
	}
	if w := join(`{"name":"Anna"}`, "forged"); w.Code != http.StatusForbidden {
		t.Fatalf("join without the passphrase: %d %s", w.Code, w.Body)
	}
	w := join(`{"name":"Anna","passphrase":"opensesame"}`, "")
	if w.Code != http.StatusOK {
		t.Fatalf("join: %d %s", w.Code, w.Body)
	}
	sid := w.Result().Cookies()[0].Value
	// more switches than the join limiter lets a stranger make
	for i := range 8 {
		w = join([]string{`{"name":"Bo"}`, `{"name":"Anna"}`}[i%2], sid)
		if w.Code != http.StatusOK {
			t.Fatalf("switch %d: %d %s", i, w.Code, w.Body)
		}
		next := w.Result().Cookies()[0].Value
		if next == sid {
			t.Fatal("the session token did not change")
		}
		sid = next
	}
}

// A settings token of the child lock ends with the player who got it.
func TestSwitchPlayerDropsSettingsToken(t *testing.T) {
	s, _ := newServer(t, nil)
	tok := s.lockTokens.issue("session-of-anna")
	if !s.lockTokens.valid(tok, "session-of-anna") || s.lockTokens.valid(tok, "session-of-bo") {
		t.Fatal("settings token not bound to the session")
	}
}

func TestDaily(t *testing.T) {
	s, h := newServer(t, nil)
	s.daily.Submit("demo", "Anna", 120, "")
	w := do(h, req{"GET", "/api/daily", "", nil})
	var v daily.View
	if err := json.Unmarshal(w.Body.Bytes(), &v); err != nil || w.Code != http.StatusOK {
		t.Fatalf("%d %s", w.Code, w.Body)
	}
	if v.Today == nil || v.Today.Game != "demo" || len(v.Today.Entries) != 1 || v.Today.Entries[0].Score != 120 || !v.Next.After(time.Now()) {
		t.Errorf("game of the day %s", w.Body)
	}
}

// A visit to a game is one play, however often the launcher reports it.
func TestPlaysCountVisits(t *testing.T) {
	s, h := newServer(t, nil)
	tok, _, err := s.hub.Join("Anna")
	if err != nil {
		t.Fatal(err)
	}
	hdr := map[string]string{"X-Arcade": "1", "Cookie": s.cookieName + "=" + tok}
	post := func(path, body string, want int) {
		t.Helper()
		if w := do(h, req{"POST", path, body, hdr}); w.Code != want {
			t.Fatalf("%s: %d %s", path, w.Code, w.Body)
		}
	}
	plays := func() int64 {
		t.Helper()
		var v struct{ Games []GameInfo }
		if err := json.Unmarshal(do(h, req{"GET", "/api/games", "", nil}).Body.Bytes(), &v); err != nil || len(v.Games) != 1 {
			t.Fatalf("games: %v %+v", err, v)
		}
		return v.Games[0].Plays
	}
	post("/api/games/demo/tried", "{}", http.StatusOK)
	if n := plays(); n != 0 {
		t.Errorf("counted without being in the game: %d", n)
	}
	for range 2 {
		post("/api/presence", `{"game":"demo"}`, http.StatusOK)
		post("/api/games/demo/tried", "{}", http.StatusOK)
		post("/api/games/demo/tried", "{}", http.StatusOK)
		post("/api/presence", `{"game":""}`, http.StatusOK)
	}
	if n := plays(); n != 2 {
		t.Errorf("two visits: %d plays", n)
	}
	post("/api/games/nope/tried", "{}", http.StatusNotFound)
	if w := do(h, req{"POST", "/api/games/demo/tried", "{}", map[string]string{"X-Arcade": "1"}}); w.Code != http.StatusUnauthorized {
		t.Errorf("without a session: %d", w.Code)
	}
}
