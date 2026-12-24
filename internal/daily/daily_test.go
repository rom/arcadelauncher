package daily

import (
	"fmt"
	"io"
	"log/slog"
	"testing"
	"time"
)

var quiet = slog.New(slog.NewTextHandler(io.Discard, nil))

func some(n int) []Game {
	var g []Game
	for i := range n {
		g = append(g, Game{ID: fmt.Sprintf("g%02d", i), Difficulties: []string{"easy", "normal", "hard", "insane"}})
	}
	return g
}

func at(s string) func() time.Time {
	t, err := time.ParseInLocation("2006-01-02 15:04", s, time.Local)
	if err != nil {
		panic(err)
	}
	return func() time.Time { return t }
}

func TestPick(t *testing.T) {
	games := some(7)
	day := time.Date(2026, 12, 24, 0, 0, 0, 0, time.UTC)
	day = day.AddDate(0, 0, -int(day.Unix()/86400)%7) // the first day of a round
	last := ""
	for range 20 {
		seen := map[string]bool{}
		for range 7 {
			date := day.Format(time.DateOnly)
			g, diff, ok := Pick(date, games)
			if again, d2, _ := Pick(date, games); !ok || again.ID != g.ID || d2 != diff {
				t.Fatalf("%s: not the same twice", date)
			}
			if diff != "normal" && diff != "hard" {
				t.Errorf("%s: difficulty %q", date, diff)
			}
			if g.ID == last {
				t.Errorf("%s: %s two days in a row", date, g.ID)
			}
			last = g.ID
			seen[g.ID] = true
			day = day.AddDate(0, 0, 1)
		}
		if len(seen) != 7 {
			t.Errorf("round before %s has %d of 7 games", day, len(seen))
		}
	}
	if _, _, ok := Pick("2026-12-24", nil); ok {
		t.Error("picked from nothing")
	}
	if g, diff, ok := Pick("2026-12-24", []Game{{ID: "one"}}); !ok || g.ID != "one" || diff != "" {
		t.Errorf("one game without difficulties: %v %q %v", g, diff, ok)
	}
}

func TestTable(t *testing.T) {
	dir := t.TempDir()
	d := New(dir, some(5), quiet)
	d.now = at("2026-12-24 23:59")
	updates := 0
	d.OnUpdate(func() { updates++ })
	today := d.View(10).Today
	game, diff := today.Game, today.Difficulty
	other := "easy"

	for _, c := range []struct {
		game, name, diff string
		score            int64
		want             bool
	}{
		{game, "Anna", diff, 100, true},
		{game, "Bo", diff, 300, true},
		{game, "anna", diff, 200, true}, // better, the same player
		{game, "Anna", diff, 150, false},
		{game, "Cy", other, 900, false}, // another difficulty
		{"gxx", "Cy", diff, 900, false}, // another game
		{game, " \u202e", diff, 900, false},
		{game, "Cy", diff, 0, true}, // everybody counts, not only a top ten
	} {
		if got := d.Submit(c.game, c.name, c.score, c.diff); got != c.want {
			t.Errorf("%+v: %v", c, got)
		}
	}
	if updates != 4 {
		t.Errorf("%d updates", updates)
	}
	check := func(d *Daily) {
		t.Helper()
		var s string
		for _, e := range d.View(10).Today.Entries {
			s += fmt.Sprint(e.Name, e.Score, " ")
		}
		if s != "Bo300 anna200 Cy0 " {
			t.Errorf("table %q", s)
		}
	}
	check(d)
	again := New(dir, some(5), quiet) // a restart keeps the day
	again.now = d.now
	check(again)

	d.now = at("2026-12-25 00:00")
	v := d.View(1)
	if v.Today.Date != "2026-12-25" || len(v.Today.Entries) != 0 {
		t.Errorf("the new day starts with %+v", v.Today)
	}
	if v.Yesterday == nil || v.Yesterday.Game != game || len(v.Yesterday.Entries) != 1 || v.Yesterday.Entries[0].Name != "Bo" {
		t.Errorf("yesterday %+v", v.Yesterday)
	}
	if want := at("2026-12-26 00:00")(); !v.Next.Equal(want) {
		t.Errorf("next %v", v.Next)
	}
	d.now = at("2026-12-28 12:00") // nobody here for two days
	if v := d.View(1); v.Yesterday != nil {
		t.Errorf("yesterday was %+v", v.Yesterday)
	}
}

func TestLowWins(t *testing.T) {
	d := New("", []Game{{ID: "golf", LowWins: true}}, quiet)
	d.Submit("golf", "A", 70, "")
	d.Submit("golf", "B", 65, "")
	if d.Submit("golf", "B", 66, "") || !d.Submit("golf", "A", 60, "") {
		t.Error("the lower score is not the better one")
	}
	if e := d.View(5).Today.Entries; e[0].Name != "A" || e[1].Score != 65 {
		t.Errorf("table %+v", e)
	}
}
