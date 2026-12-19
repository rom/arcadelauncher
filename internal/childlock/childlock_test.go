package childlock

import (
	"os"
	"strings"
	"testing"
	"time"
)

func TestLifecycle(t *testing.T) {
	dir := t.TempDir()
	l := Open(dir)
	if st, err := l.Status(); err != nil || st.Master || len(st.Games) != 0 {
		t.Fatalf("empty lock: %+v %v", st, err)
	}
	if err := l.LockGame("tetrox", true); err != ErrNoMaster {
		t.Fatalf("lock without master: %v", err)
	}
	if err := l.SetMaster("12a4"); err != ErrBadPIN {
		t.Fatalf("bad pin accepted: %v", err)
	}
	must(t, l.SetMaster("1234"))
	must(t, l.LockGame("tetrox", true))
	must(t, l.SetGamePIN("paxmax", "5555"))

	if ok, _ := l.CheckMaster("1234"); !ok {
		t.Fatal("master rejected")
	}
	if ok, _ := l.CheckGame("tetrox", "1234"); !ok {
		t.Fatal("master does not open a master-locked game")
	}
	if ok, _ := l.CheckGame("paxmax", "5555"); !ok {
		t.Fatal("own PIN rejected")
	}
	if ok, _ := l.CheckGame("paxmax", "1234"); !ok {
		t.Fatal("master does not open a game with its own PIN")
	}
	if ok, _ := l.CheckGame("tetrox", "5555"); ok {
		t.Fatal("another game's PIN opened tetrox")
	}
	if ok, _ := l.CheckGame("crishcrash", ""); !ok {
		t.Fatal("unlocked game asked for a PIN")
	}
	if !l.Locked("tetrox") || !l.Locked("paxmax") || l.Locked("crishcrash") {
		t.Fatal("Locked wrong")
	}

	b, _ := os.ReadFile(l.Path())
	if strings.Contains(string(b), "1234") || strings.Contains(string(b), "5555") {
		t.Fatal("PIN stored in the clear")
	}
	if fi, _ := os.Stat(l.Path()); fi.Mode().Perm() != 0o600 {
		t.Fatalf("mode %v", fi.Mode())
	}

	// removing the master keeps games with their own PIN
	must(t, l.RemoveMaster())
	if l.Locked("tetrox") || !l.Locked("paxmax") {
		t.Fatal("RemoveMaster: wrong games locked")
	}
	if ok, _ := l.CheckGame("paxmax", "1234"); ok {
		t.Fatal("removed master still opens paxmax")
	}
	d, _ := l.Describe()
	if !strings.Contains(d, "no master PIN") || !strings.Contains(d, "paxmax") {
		t.Fatalf("describe: %q", d)
	}

	must(t, l.RemoveGamePIN("paxmax"))
	if l.Locked("paxmax") {
		t.Fatal("paxmax still locked")
	}
	if _, err := os.Stat(l.Path()); !os.IsNotExist(err) {
		t.Fatal("empty lock left a file behind")
	}

	must(t, l.SetMaster("4321"))
	must(t, l.SetGamePIN("paxmax", "5555"))
	must(t, l.RemoveGamePIN("paxmax"))
	if !l.Locked("paxmax") {
		t.Fatal("with a master, removing the own PIN keeps the lock")
	}
	must(t, l.LockGame("tetrox", true))
	must(t, l.UnlockAll())
	if st, _ := l.Status(); !st.Master || len(st.Games) != 0 {
		t.Fatalf("UnlockAll: %+v", st)
	}
	must(t, l.Off())
	if st, _ := l.Status(); st.Master {
		t.Fatal("Off kept the master")
	}
}

func TestBackoff(t *testing.T) {
	l := Open(t.TempDir())
	now := time.Unix(1000, 0)
	l.now = func() time.Time { return now }
	must(t, l.SetMaster("1234"))
	for i := 0; i < 2; i++ {
		if ok, w := l.CheckMaster("0000"); ok || w != 0 {
			t.Fatalf("try %d: %v %v", i, ok, w)
		}
	}
	l.CheckMaster("0000") // third miss starts the wait
	if ok, w := l.CheckMaster("1234"); ok || w != 5*time.Second {
		t.Fatalf("during the wait: %v %v", ok, w)
	}
	now = now.Add(6 * time.Second)
	if ok, _ := l.CheckMaster("1234"); !ok {
		t.Fatal("right PIN after the wait rejected")
	}
}

func TestOtherProcessSeesChanges(t *testing.T) {
	dir := t.TempDir()
	server, cli := Open(dir), Open(dir)
	must(t, server.SetMaster("1234"))
	must(t, server.LockGame("tetrox", true))
	must(t, cli.RemoveMaster())
	if server.Locked("tetrox") {
		t.Fatal("the server still sees the old lock")
	}
}

func must(t *testing.T, err error) {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
}
