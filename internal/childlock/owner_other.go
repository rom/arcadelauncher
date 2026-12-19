//go:build !unix

package childlock

func matchOwner(file, dir string) {}
