package main

import (
	"bytes"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/rom/arcadelauncher/internal/childlock"
	"github.com/rom/arcadelauncher/internal/config"
)

func pipeIn(t *testing.T, s string) *os.File {
	t.Helper()
	p := filepath.Join(t.TempDir(), "in")
	if err := os.WriteFile(p, []byte(s), 0o600); err != nil {
		t.Fatal(err)
	}
	f, err := os.Open(p)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { f.Close() })
	return f
}

func TestChildlockCommand(t *testing.T) {
	cfg := &config.Config{DataDir: t.TempDir(), Games: []config.Game{{ID: "tetrox"}, {ID: "paxmax"}}}
	run := func(o config.Options, in string) (string, error) {
		var out, errb bytes.Buffer
		err := childlockCommand(cfg, o, pipeIn(t, in), &out, &errb)
		return out.String() + errb.String(), err
	}
	lock := childlock.Open(cfg.DataDir)

	if _, err := run(config.Options{ChildlockResetMaster: true}, "12\n"); err == nil {
		t.Fatal("short PIN accepted")
	}
	if _, err := run(config.Options{ChildlockResetMaster: true}, "1234\n"); err != nil {
		t.Fatal(err)
	}
	if ok, _ := lock.CheckMaster("1234"); !ok {
		t.Fatal("master PIN not set")
	}
	if _, err := run(config.Options{ChildlockResetGame: "nope"}, "5555\n"); err == nil {
		t.Fatal("unknown game accepted")
	}
	if _, err := run(config.Options{ChildlockResetGame: "tetrox"}, "5555\n"); err != nil {
		t.Fatal(err)
	}
	if ok, _ := lock.CheckGame("tetrox", "5555"); !ok {
		t.Fatal("game PIN not set")
	}
	out, err := run(config.Options{ChildlockRemoveGame: "tetrox,paxmax"}, "")
	if err != nil || !strings.Contains(out, "paxmax") {
		t.Fatalf("remove-game: %v %q", err, out)
	}
	if lock.Locked("tetrox") {
		t.Fatal("tetrox still locked")
	}
	if _, err := run(config.Options{ChildlockRemoveMaster: true, ChildlockOff: true}, ""); err == nil {
		t.Fatal("two changes at once accepted")
	}
	if _, err := run(config.Options{ChildlockRemoveMaster: true}, ""); err != nil {
		t.Fatal(err)
	}
	if st, _ := lock.Status(); st.Master {
		t.Fatal("master still set")
	}
	if _, err := os.Stat(filepath.Join(cfg.DataDir, "childlock.json")); !os.IsNotExist(err) {
		t.Fatal("empty lock should remove the file")
	}
}
