//go:build unix

package childlock

import (
	"os"
	"syscall"
)

// matchOwner gives file the owner of dir when running as root, so a lock
// file written by "sudo arcade -childlock-..." stays readable by the
// launcher's service account.
func matchOwner(file, dir string) {
	if os.Geteuid() != 0 {
		return
	}
	fi, err := os.Stat(dir)
	if err != nil {
		return
	}
	if st, ok := fi.Sys().(*syscall.Stat_t); ok {
		_ = os.Chown(file, int(st.Uid), int(st.Gid))
	}
}
