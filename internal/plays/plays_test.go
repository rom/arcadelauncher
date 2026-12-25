package plays

import (
	"log/slog"
	"os"
	"path/filepath"
	"testing"
)

func TestCountsSurviveARestart(t *testing.T) {
	dir := t.TempDir()
	p := New(dir, slog.New(slog.DiscardHandler))
	p.Add("tetrox")
	p.Add("tetrox")
	p.Add("yay")
	p.Counts()["yay"] = 99 // a copy
	c := New(dir, slog.New(slog.DiscardHandler)).Counts()
	if len(c) != 2 || c["tetrox"] != 2 || c["yay"] != 1 {
		t.Errorf("counts %v", c)
	}
}

func TestDamagedFileStartsOver(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "plays.json"), []byte(`{"tetrox":`), 0o600); err != nil {
		t.Fatal(err)
	}
	p := New(dir, slog.New(slog.DiscardHandler))
	p.Add("yay")
	if c := p.Counts(); len(c) != 1 || c["yay"] != 1 {
		t.Errorf("counts %v", c)
	}
}
