// Package plays counts how often each game is played, by everybody in the
// arcade together. The launcher sorts by it ("Popularity").
package plays

import (
	"encoding/json"
	"errors"
	"io/fs"
	"log/slog"
	"maps"
	"os"
	"path/filepath"
	"sync"

	"github.com/rom/arcadelauncher/internal/hub"
)

// Plays is safe for concurrent use.
type Plays struct {
	dir string
	log *slog.Logger

	mu     sync.Mutex
	counts map[string]int64 // by game id; games no longer in the catalog stay
}

// New loads the counts saved in dir ("" = memory only).
func New(dir string, log *slog.Logger) *Plays {
	p := &Plays{dir: dir, log: log, counts: map[string]int64{}}
	if dir == "" {
		return p
	}
	b, err := os.ReadFile(p.path())
	if errors.Is(err, fs.ErrNotExist) {
		return p
	}
	var c map[string]int64
	if err == nil {
		err = json.Unmarshal(b, &c)
	}
	if err != nil {
		log.Warn("play counts not loaded", "err", err)
		return p
	}
	for id, n := range c {
		if n > 0 {
			p.counts[id] = n
		}
	}
	return p
}

// Add counts one play of a game.
func (p *Plays) Add(id string) {
	p.mu.Lock()
	defer p.mu.Unlock()
	p.counts[id]++
	if p.dir == "" {
		return
	}
	b, err := json.Marshal(p.counts)
	if err == nil {
		err = hub.WriteFileAtomic(p.path(), b)
	}
	if err != nil {
		p.log.Warn("play counts not saved", "err", err)
	}
}

// Counts returns a copy of the plays by game id.
func (p *Plays) Counts() map[string]int64 {
	p.mu.Lock()
	defer p.mu.Unlock()
	return maps.Clone(p.counts)
}

func (p *Plays) path() string { return filepath.Join(p.dir, "plays.json") }
