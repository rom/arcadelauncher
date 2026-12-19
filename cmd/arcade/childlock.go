package main

import (
	"bufio"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"slices"
	"strings"

	"github.com/rom/arcadelauncher/internal/childlock"
	"github.com/rom/arcadelauncher/internal/config"
)

// childlockCommand runs the -childlock-* options: it changes the lock file
// in the data directory, prints the resulting state and returns.
func childlockCommand(cfg *config.Config, o config.Options, stdin *os.File, stdout, stderr io.Writer) error {
	n := 0
	for _, on := range []bool{o.ChildlockResetMaster, o.ChildlockRemoveMaster, o.ChildlockResetGame != "", o.ChildlockRemoveGame != "", o.ChildlockOff} {
		if on {
			n++
		}
	}
	if n > 1 {
		return errors.New("give one -childlock-... change at a time")
	}
	if _, err := os.Stat(cfg.DataDir); err != nil {
		return fmt.Errorf("data dir: %w (run it as the launcher's user, or with sudo)", err)
	}
	lock := childlock.Open(cfg.DataDir)
	known := func(id string) bool {
		return slices.ContainsFunc(cfg.Games, func(g config.Game) bool { return g.ID == id })
	}

	var err error
	switch {
	case o.ChildlockResetMaster:
		var pin string
		if pin, err = readPIN(stdin, stderr, "new master PIN"); err == nil {
			err = lock.SetMaster(pin)
		}
	case o.ChildlockRemoveMaster:
		err = lock.RemoveMaster()
	case o.ChildlockResetGame != "":
		id := o.ChildlockResetGame
		if !known(id) {
			return fmt.Errorf("no game %q in the catalog", id)
		}
		var pin string
		if pin, err = readPIN(stdin, stderr, "new PIN for "+id); err == nil {
			err = lock.SetGamePIN(id, pin)
		}
	case o.ChildlockRemoveGame != "":
		if o.ChildlockRemoveGame == "all" {
			err = lock.UnlockAll()
			break
		}
		st, serr := lock.Status()
		if serr != nil {
			return serr
		}
		for _, id := range strings.Split(o.ChildlockRemoveGame, ",") {
			id = strings.TrimSpace(id)
			if _, locked := st.Games[id]; !locked {
				fmt.Fprintf(stderr, "%s: not locked\n", id)
				continue
			}
			if err = lock.LockGame(id, false); err != nil {
				break
			}
		}
	case o.ChildlockOff:
		err = lock.Off()
	}
	if err != nil {
		return err
	}
	d, err := lock.Describe()
	if err != nil {
		return err
	}
	fmt.Fprint(stdout, d)
	return nil
}

// readPIN reads a PIN from standard input. On a terminal it asks twice and
// hides the digits; piped input is read once ("echo 1234 | arcade ...").
func readPIN(in *os.File, prompt io.Writer, what string) (string, error) {
	tty := false
	if fi, err := in.Stat(); err == nil && fi.Mode()&os.ModeCharDevice != 0 {
		tty = true
	}
	r := bufio.NewReader(in)
	ask := func(label string) (string, error) {
		if tty {
			fmt.Fprintf(prompt, "%s: ", label)
			if echo(in, false) == nil {
				defer func() { _ = echo(in, true); fmt.Fprintln(prompt) }()
			}
		}
		line, err := r.ReadString('\n')
		if err != nil && (err != io.EOF || line == "") {
			return "", errors.New("no PIN given on standard input")
		}
		return strings.TrimSpace(line), nil
	}
	pin, err := ask("Enter the " + what)
	if err != nil {
		return "", err
	}
	if !childlock.ValidPIN(pin) {
		return "", childlock.ErrBadPIN
	}
	if tty {
		again, err := ask("Enter it again")
		if err != nil {
			return "", err
		}
		if again != pin {
			return "", errors.New("the PINs do not match")
		}
	}
	return pin, nil
}

// echo turns terminal echo on or off with stty (Linux and macOS).
func echo(tty *os.File, on bool) error {
	arg := "-echo"
	if on {
		arg = "echo"
	}
	cmd := exec.Command("stty", arg)
	cmd.Stdin = tty
	return cmd.Run()
}
