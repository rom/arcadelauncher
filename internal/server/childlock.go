package server

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"math"
	"net/http"
	"strconv"
	"sync"
	"time"

	"github.com/rom/arcadelauncher/internal/childlock"
	"github.com/rom/arcadelauncher/internal/hub"
)

// The child lock API. The master PIN opens the settings for a while: the
// browser gets a token that the changes below require. Without a master
// PIN the settings are open and no token is needed.

const settingsTokenTTL = 30 * time.Minute

type lockTokens struct {
	mu sync.Mutex
	m  map[string]lockToken
}

type lockToken struct {
	session string // the player's session it belongs to
	expires time.Time
}

func (t *lockTokens) issue(session string) string {
	b := make([]byte, 24)
	_, _ = rand.Read(b)
	tok := hex.EncodeToString(b)
	t.mu.Lock()
	defer t.mu.Unlock()
	if t.m == nil {
		t.m = map[string]lockToken{}
	}
	now := time.Now()
	for k, v := range t.m {
		if now.After(v.expires) {
			delete(t.m, k)
		}
	}
	t.m[tok] = lockToken{session: session, expires: now.Add(settingsTokenTTL)}
	return tok
}

func (t *lockTokens) valid(tok, session string) bool {
	t.mu.Lock()
	defer t.mu.Unlock()
	v, ok := t.m[tok]
	return ok && tok != "" && v.session == session && time.Now().Before(v.expires)
}

func (t *lockTokens) clear() {
	t.mu.Lock()
	t.m = nil
	t.mu.Unlock()
}

func (s *Server) lockStatus(w http.ResponseWriter) (childlock.Status, bool) {
	st, err := s.lock.Status()
	if err != nil {
		s.log.Error("child lock", "err", err)
		writeError(w, http.StatusInternalServerError, "the child lock file cannot be read")
		return st, false
	}
	return st, true
}

func (s *Server) handleLockStatus(w http.ResponseWriter, r *http.Request) {
	if st, ok := s.lockStatus(w); ok {
		writeJSON(w, http.StatusOK, st)
	}
}

func writeWait(w http.ResponseWriter, d time.Duration) {
	secs := int(math.Ceil(d.Seconds()))
	w.Header().Set("Retry-After", strconv.Itoa(secs))
	writeJSON(w, http.StatusTooManyRequests, map[string]any{"error": "too many wrong PINs", "wait": secs})
}

// handleLockCheck checks a PIN: for a game (its own PIN or the master PIN),
// or the master PIN for the settings, which returns a settings token.
func (s *Server) handleLockCheck(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Game string `json:"game"`
		PIN  string `json:"pin"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	var ok bool
	var wait time.Duration
	if req.Game != "" {
		ok, wait = s.lock.CheckGame(req.Game, req.PIN)
	} else {
		ok, wait = s.lock.CheckMaster(req.PIN)
	}
	switch {
	case wait > 0:
		writeWait(w, wait)
	case !ok:
		writeError(w, http.StatusForbidden, "wrong PIN")
	case req.Game != "":
		writeJSON(w, http.StatusOK, map[string]any{"ok": true})
	default:
		writeJSON(w, http.StatusOK, map[string]any{"ok": true, "token": s.lockTokens.issue(tokenOf(r))})
	}
}

// handleLockChange changes the lock from the settings.
func (s *Server) handleLockChange(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Token string `json:"token"`
		Op    string `json:"op"`
		Game  string `json:"game"`
		PIN   string `json:"pin"`
		On    bool   `json:"on"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	st, ok := s.lockStatus(w)
	if !ok {
		return
	}
	if st.Master && !s.lockTokens.valid(req.Token, tokenOf(r)) {
		writeError(w, http.StatusUnauthorized, "enter the master PIN first")
		return
	}
	if req.Game != "" {
		if _, known := s.sup.Game(req.Game); !known {
			writeError(w, http.StatusNotFound, "no such game")
			return
		}
	}
	var err error
	resp := map[string]any{"ok": true}
	switch req.Op {
	case "setMaster":
		if err = s.lock.SetMaster(req.PIN); err == nil {
			// a new or changed master PIN: old settings tokens end, this one
			// carries on
			s.lockTokens.clear()
			resp["token"] = s.lockTokens.issue(tokenOf(r))
		}
	case "lockGame":
		err = s.lock.LockGame(req.Game, req.On)
	case "setGamePin":
		err = s.lock.SetGamePIN(req.Game, req.PIN)
	case "removeGamePin":
		err = s.lock.RemoveGamePIN(req.Game)
	case "unlockAll":
		err = s.lock.UnlockAll()
	case "off":
		err = s.lock.Off()
		s.lockTokens.clear()
	default:
		writeError(w, http.StatusBadRequest, "unknown change")
		return
	}
	if err != nil {
		code := http.StatusInternalServerError
		if errors.Is(err, childlock.ErrBadPIN) || errors.Is(err, childlock.ErrNoMaster) || errors.Is(err, childlock.ErrNotLocked) {
			code = http.StatusBadRequest
		} else {
			s.log.Error("child lock", "err", err)
		}
		writeError(w, code, err.Error())
		return
	}
	s.log.Info("child lock changed", "op", req.Op, "game", req.Game)
	s.hub.Publish(hub.Event{Type: "childlock", Data: nil})
	writeJSON(w, http.StatusOK, resp)
}
