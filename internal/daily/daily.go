// Package daily runs the game of the day: every day one game and one
// difficulty for everybody, and a score table that starts empty.
//
// The pick follows from the date and the catalog alone, so arcades with the
// same games have the same game of the day. The scores come from the gateway,
// which sees what a game's own server accepted; a game's top list would leave
// out everybody who did not make it into the top ten of all time.
package daily

import (
	"crypto/sha256"
	"encoding/binary"
	"encoding/json"
	"log/slog"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/rom/arcadelauncher/internal/hub"
)

// keep is how many players the table of a day holds.
const keep = 100

// Game is a game that can be picked. Difficulties are its ids, easiest first
// (none: the game has no choice).
type Game struct {
	ID           string
	Difficulties []string
	LowWins      bool
}

// Entry is a player's best score of the day.
type Entry struct {
	Name  string    `json:"name"`
	Score int64     `json:"score"`
	Time  time.Time `json:"time"`
}

// Day is one day's game and scores.
type Day struct {
	Date       string  `json:"date"` // local date of the server, 2006-01-02
	Game       string  `json:"game"`
	Difficulty string  `json:"difficulty,omitempty"`
	Entries    []Entry `json:"entries"`
}

// View is what the launcher shows.
type View struct {
	Today     *Day      `json:"today"` // nil: no game can be picked
	Yesterday *Day      `json:"yesterday,omitempty"`
	Next      time.Time `json:"next"` // when the next day begins
}

// Daily is safe for concurrent use.
type Daily struct {
	dir      string
	games    []Game
	log      *slog.Logger
	now      func() time.Time
	onUpdate func()

	mu               sync.Mutex
	today, yesterday *Day
}

// New loads the days saved in dir ("" = memory only).
func New(dir string, games []Game, log *slog.Logger) *Daily {
	d := &Daily{dir: dir, games: append([]Game(nil), games...), log: log, now: time.Now}
	sort.Slice(d.games, func(i, j int) bool { return d.games[i].ID < d.games[j].ID })
	d.load()
	return d
}

// OnUpdate is called when a score got into the table.
func (d *Daily) OnUpdate(f func()) { d.onUpdate = f }

// roll moves on to the current date. d.mu is held.
func (d *Daily) roll() {
	now := d.now()
	date := now.Format(time.DateOnly)
	if d.today != nil && d.today.Date == date && d.game(d.today.Game) != nil {
		return
	}
	if d.today != nil && d.today.Date < date {
		d.yesterday = nil
		if y, m, day := now.Date(); d.today.Date == time.Date(y, m, day-1, 12, 0, 0, 0, now.Location()).Format(time.DateOnly) {
			d.yesterday = d.today
		}
	}
	d.today = nil
	if g, diff, ok := Pick(date, d.games); ok {
		d.today = &Day{Date: date, Game: g.ID, Difficulty: diff, Entries: []Entry{}}
	}
}

func (d *Daily) game(id string) *Game {
	for i := range d.games {
		if d.games[i].ID == id {
			return &d.games[i]
		}
	}
	return nil
}

// View returns today's table with at most top entries.
func (d *Daily) View(top int) View {
	d.mu.Lock()
	defer d.mu.Unlock()
	d.roll()
	y, m, day := d.now().Date()
	return View{
		Today: d.today.head(top), Yesterday: d.yesterday.head(top),
		Next: time.Date(y, m, day+1, 0, 0, 0, 0, d.now().Location()),
	}
}

func (d *Day) head(top int) *Day {
	if d == nil {
		return nil
	}
	c := *d
	c.Entries = append([]Entry{}, d.Entries[:min(top, len(d.Entries))]...)
	return &c
}

// Submit offers a score a game accepted. It counts when it is today's game
// on today's difficulty and the player's best so far.
func (d *Daily) Submit(game, name string, score int64, difficulty string) bool {
	name = hub.CleanText(name, 24)
	d.mu.Lock()
	d.roll()
	t := d.today
	if t == nil || t.Game != game || name == "" || (t.Difficulty != "" && !strings.EqualFold(t.Difficulty, difficulty)) {
		d.mu.Unlock()
		return false
	}
	low := d.game(game).LowWins
	e := Entry{Name: name, Score: score, Time: d.now().UTC()}
	found := false
	for i, old := range t.Entries {
		if strings.EqualFold(old.Name, name) {
			if old.Score == score || (score < old.Score) != low {
				d.mu.Unlock()
				return false
			}
			t.Entries[i], found = e, true
			break
		}
	}
	if !found {
		t.Entries = append(t.Entries, e)
	}
	// the first to reach a score stands first
	sort.SliceStable(t.Entries, func(i, j int) bool {
		a, b := t.Entries[i], t.Entries[j]
		if a.Score != b.Score {
			return (a.Score < b.Score) == low
		}
		return a.Time.Before(b.Time)
	})
	if len(t.Entries) > keep {
		t.Entries = t.Entries[:keep]
	}
	err := d.save()
	d.mu.Unlock()
	if err != nil {
		d.log.Warn("game of the day not saved", "err", err)
	}
	if d.onUpdate != nil {
		d.onUpdate()
	}
	return true
}

// Pick returns the game and the difficulty of a date (2006-01-02). games
// must be sorted by id. Every game comes once before any comes again.
func Pick(date string, games []Game) (Game, string, bool) {
	t, err := time.Parse(time.DateOnly, date)
	n := len(games)
	if err != nil || n == 0 {
		return Game{}, "", false
	}
	day := int(t.Unix() / 86400)
	order := shuffled(day/n, n)
	// not the same game on two days in a row when a new round begins
	if last := shuffled(day/n-1, n)[n-1]; n > 2 && order[0] == last {
		order[0], order[1] = order[1], order[0]
	}
	g := games[order[day%n]]
	diffs := g.Difficulties
	if len(diffs) > 3 { // neither the easiest nor the hardest: it is for everybody
		diffs = diffs[1 : len(diffs)-1]
	}
	if len(diffs) == 0 {
		return g, "", true
	}
	return g, diffs[number("difficulty", day, 0)%uint64(len(diffs))], true
}

// shuffled is the order of the n games in a round.
func shuffled(round, n int) []int {
	o := make([]int, n)
	for i := range o {
		o[i] = i
	}
	for i := n - 1; i > 0; i-- {
		j := int(number("order", round, i) % uint64(i+1))
		o[i], o[j] = o[j], o[i]
	}
	return o
}

// number is the same on every machine and in every version.
func number(what string, a, b int) uint64 {
	buf := binary.BigEndian.AppendUint64([]byte(what), uint64(a))
	sum := sha256.Sum256(binary.BigEndian.AppendUint64(buf, uint64(b)))
	return binary.BigEndian.Uint64(sum[:])
}

type stored struct {
	Today     *Day `json:"today"`
	Yesterday *Day `json:"yesterday,omitempty"`
}

func (d *Daily) path() string { return filepath.Join(d.dir, "daily.json") }

func (d *Daily) load() {
	if d.dir == "" {
		return
	}
	b, err := os.ReadFile(d.path())
	if err != nil {
		return
	}
	var s stored
	if err := json.Unmarshal(b, &s); err != nil {
		d.log.Warn("game of the day not loaded", "err", err)
		return
	}
	d.today, d.yesterday = s.Today, s.Yesterday
}

func (d *Daily) save() error {
	if d.dir == "" {
		return nil
	}
	b, err := json.Marshal(stored{Today: d.today, Yesterday: d.yesterday})
	if err != nil {
		return err
	}
	return hub.WriteFileAtomic(d.path(), b)
}
