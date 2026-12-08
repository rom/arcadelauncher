//go:build unix && !linux

package spawn

import "syscall"

// procAttr puts the game in its own process group. Outside Linux (macOS is
// used for development) there is no parent-death signal: the supervisor
// still stops every game on shutdown, but a launcher killed with SIGKILL
// leaves its games running.
func procAttr() *syscall.SysProcAttr {
	return &syscall.SysProcAttr{Setpgid: true}
}
