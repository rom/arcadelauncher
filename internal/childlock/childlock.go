// Package childlock keeps the arcade's child lock: a master PIN that guards
// the launcher's settings, and games that ask for a PIN before they start,
// either the master PIN or a PIN of their own.
//
// The state is a small JSON file in the data directory. It is read on every
// call, so changes made from the command line (arcade -childlock-...) apply
// to a running launcher straight away. PINs are stored as salted PBKDF2
// hashes, never in the clear.
package childlock

import (
	"crypto/pbkdf2"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"sync"
	"time"
)

// FileName is the lock file inside the data directory.
const FileName = "childlock.json"

const iterations = 120_000

var (
	// ErrBadPIN means a PIN does not have 4 to 8 digits.
	ErrBadPIN = errors.New("a PIN has 4 to 8 digits")
	// ErrNoMaster means the operation needs a master PIN first.
	ErrNoMaster = errors.New("set a master PIN first")
	// ErrNotLocked means the game has no lock.
	ErrNotLocked = errors.New("that game is not locked")

	pinRe = regexp.MustCompile(`^[0-9]{4,8}$`)
)

// PIN is a salted hash of a PIN.
type PIN struct {
	Salt string `json:"salt"`
	Hash string `json:"hash"`
}

// GameLock is a locked game. PIN is nil when the game uses the master PIN.
type GameLock struct {
	PIN *PIN `json:"pin,omitempty"`
}

// State is the content of the lock file.
type State struct {
	Master *PIN                 `json:"master,omitempty"`
	Games  map[string]*GameLock `json:"games,omitempty"`
}

// GameStatus is what the UI may know about a locked game.
type GameStatus struct {
	OwnPIN bool `json:"ownPin"`
}

// Status is the lock as the UI sees it: no hashes.
type Status struct {
	Master bool                  `json:"master"`
	Games  map[string]GameStatus `json:"games"`
}

// Lock is the child lock stored at a path.
type Lock struct {
	path string
	mu   sync.Mutex

	// wrong PINs: after three misses every try waits longer
	fails int
	until time.Time
	now   func() time.Time
}

// Open returns the lock kept in dataDir.
func Open(dataDir string) *Lock {
	return &Lock{path: filepath.Join(dataDir, FileName), now: time.Now}
}

// Path is the lock file.
func (l *Lock) Path() string { return l.path }

// ValidPIN reports whether pin has 4 to 8 digits.
func ValidPIN(pin string) bool { return pinRe.MatchString(pin) }

func hashPIN(pin string) (*PIN, error) {
	if !ValidPIN(pin) {
		return nil, ErrBadPIN
	}
	salt := make([]byte, 16)
	if _, err := rand.Read(salt); err != nil {
		return nil, err
	}
	key, err := pbkdf2.Key(sha256.New, pin, salt, iterations, 32)
	if err != nil {
		return nil, err
	}
	return &PIN{Salt: hex.EncodeToString(salt), Hash: hex.EncodeToString(key)}, nil
}

func (p *PIN) matches(pin string) bool {
	if p == nil || !ValidPIN(pin) {
		return false
	}
	salt, err := hex.DecodeString(p.Salt)
	if err != nil {
		return false
	}
	want, err := hex.DecodeString(p.Hash)
	if err != nil || len(want) == 0 {
		return false
	}
	key, err := pbkdf2.Key(sha256.New, pin, salt, iterations, len(want))
	return err == nil && subtle.ConstantTimeCompare(key, want) == 1
}

// load reads the file; a missing file is an empty lock. Game locks without
// any PIN behind them (no own PIN and no master) are dropped.
func (l *Lock) load() (*State, error) {
	st := &State{}
	b, err := os.ReadFile(l.path)
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return nil, err
	}
	if len(b) > 0 {
		if err := json.Unmarshal(b, st); err != nil {
			return nil, fmt.Errorf("%s: %w", l.path, err)
		}
	}
	if st.Games == nil {
		st.Games = map[string]*GameLock{}
	}
	for id, g := range st.Games {
		if g == nil {
			g = &GameLock{}
			st.Games[id] = g
		}
		if g.PIN == nil && st.Master == nil {
			delete(st.Games, id)
		}
	}
	return st, nil
}

func (l *Lock) save(st *State) error {
	if st.Master == nil {
		for id, g := range st.Games {
			if g.PIN == nil {
				delete(st.Games, id)
			}
		}
	}
	if st.Master == nil && len(st.Games) == 0 {
		if err := os.Remove(l.path); err != nil && !errors.Is(err, os.ErrNotExist) {
			return err
		}
		return nil
	}
	b, err := json.MarshalIndent(st, "", "  ")
	if err != nil {
		return err
	}
	tmp, err := os.CreateTemp(filepath.Dir(l.path), ".childlock-*")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name())
	if _, err := tmp.Write(append(b, '\n')); err != nil {
		tmp.Close()
		return err
	}
	if err := tmp.Close(); err != nil {
		return err
	}
	if err := os.Chmod(tmp.Name(), 0o600); err != nil {
		return err
	}
	// run as root from the command line: keep the file the launcher's
	matchOwner(tmp.Name(), filepath.Dir(l.path))
	return os.Rename(tmp.Name(), l.path)
}

func (l *Lock) update(fn func(*State) error) error {
	l.mu.Lock()
	defer l.mu.Unlock()
	st, err := l.load()
	if err != nil {
		return err
	}
	if err := fn(st); err != nil {
		return err
	}
	return l.save(st)
}

// State returns a copy of the stored state.
func (l *Lock) State() (*State, error) {
	l.mu.Lock()
	defer l.mu.Unlock()
	return l.load()
}

// Status returns what the UI may see.
func (l *Lock) Status() (Status, error) {
	st, err := l.State()
	if err != nil {
		return Status{}, err
	}
	s := Status{Master: st.Master != nil, Games: map[string]GameStatus{}}
	for id, g := range st.Games {
		s.Games[id] = GameStatus{OwnPIN: g.PIN != nil}
	}
	return s, nil
}

// Locked reports whether a game asks for a PIN.
func (l *Lock) Locked(game string) bool {
	st, err := l.State()
	if err != nil {
		return true // fail closed
	}
	_, ok := st.Games[game]
	return ok
}

// Wait is how long the next PIN check has to wait after wrong PINs.
func (l *Lock) Wait() time.Duration {
	l.mu.Lock()
	defer l.mu.Unlock()
	if d := l.until.Sub(l.now()); d > 0 {
		return d
	}
	return 0
}

// verdict records the outcome of a check.
func (l *Lock) verdict(ok bool) {
	if ok {
		l.fails, l.until = 0, time.Time{}
		return
	}
	l.fails++
	if l.fails >= 3 {
		d := 5 * time.Second << min(l.fails-3, 6)
		l.until = l.now().Add(min(d, 5*time.Minute))
	}
}

// CheckMaster checks the master PIN. It returns the remaining wait instead
// when too many wrong PINs were tried.
func (l *Lock) CheckMaster(pin string) (bool, time.Duration) {
	return l.check(func(st *State) bool { return st.Master.matches(pin) })
}

// CheckGame checks a PIN for starting a game: its own PIN or the master PIN.
// A game without a lock passes.
func (l *Lock) CheckGame(game, pin string) (bool, time.Duration) {
	return l.check(func(st *State) bool {
		g, ok := st.Games[game]
		if !ok {
			return true
		}
		return (g.PIN != nil && g.PIN.matches(pin)) || st.Master.matches(pin)
	})
}

func (l *Lock) check(fn func(*State) bool) (bool, time.Duration) {
	l.mu.Lock()
	defer l.mu.Unlock()
	if d := l.until.Sub(l.now()); d > 0 {
		return false, d
	}
	st, err := l.load()
	ok := err == nil && fn(st)
	l.verdict(ok)
	return ok, 0
}

// SetMaster sets or changes the master PIN.
func (l *Lock) SetMaster(pin string) error {
	p, err := hashPIN(pin)
	if err != nil {
		return err
	}
	return l.update(func(st *State) error { st.Master = p; return nil })
}

// RemoveMaster removes the master PIN: the settings open freely and games
// locked with the master PIN are unlocked. Games with a PIN of their own
// stay locked.
func (l *Lock) RemoveMaster() error {
	return l.update(func(st *State) error { st.Master = nil; return nil })
}

// LockGame locks or unlocks a game. Locking needs a master PIN (the game
// asks for it); unlocking also forgets the game's own PIN.
func (l *Lock) LockGame(game string, on bool) error {
	return l.update(func(st *State) error {
		if !on {
			delete(st.Games, game)
			return nil
		}
		if st.Master == nil {
			return ErrNoMaster
		}
		if _, ok := st.Games[game]; !ok {
			st.Games[game] = &GameLock{}
		}
		return nil
	})
}

// SetGamePIN gives a game a PIN of its own (and locks it).
func (l *Lock) SetGamePIN(game, pin string) error {
	p, err := hashPIN(pin)
	if err != nil {
		return err
	}
	return l.update(func(st *State) error { st.Games[game] = &GameLock{PIN: p}; return nil })
}

// RemoveGamePIN removes a game's own PIN. With a master PIN the game stays
// locked behind it; without one it is unlocked.
func (l *Lock) RemoveGamePIN(game string) error {
	return l.update(func(st *State) error {
		g, ok := st.Games[game]
		if !ok {
			return ErrNotLocked
		}
		g.PIN = nil
		return nil
	})
}

// UnlockAll removes every game lock; the master PIN stays.
func (l *Lock) UnlockAll() error {
	return l.update(func(st *State) error { st.Games = map[string]*GameLock{}; return nil })
}

// Off turns the child lock off completely.
func (l *Lock) Off() error {
	return l.update(func(st *State) error { st.Master = nil; st.Games = map[string]*GameLock{}; return nil })
}

// Describe is a human readable summary for the command line.
func (l *Lock) Describe() (string, error) {
	st, err := l.State()
	if err != nil {
		return "", err
	}
	out := "child lock: "
	if st.Master == nil && len(st.Games) == 0 {
		return out + "off\n", nil
	}
	if st.Master != nil {
		out += "master PIN set (guards the settings)\n"
	} else {
		out += "no master PIN (the settings are open)\n"
	}
	ids := make([]string, 0, len(st.Games))
	for id := range st.Games {
		ids = append(ids, id)
	}
	sort.Strings(ids)
	if len(ids) == 0 {
		out += "no locked games\n"
	}
	for _, id := range ids {
		if st.Games[id].PIN != nil {
			out += fmt.Sprintf("  %-24s locked, own PIN\n", id)
		} else {
			out += fmt.Sprintf("  %-24s locked, master PIN\n", id)
		}
	}
	return out, nil
}
