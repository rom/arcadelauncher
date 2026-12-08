package spawn

import "syscall"

// procAttr puts the game in its own process group, so signals reach the
// whole game, and kills it when the launcher dies.
func procAttr() *syscall.SysProcAttr {
	return &syscall.SysProcAttr{Setpgid: true, Pdeathsig: syscall.SIGKILL}
}
