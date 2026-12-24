package web

import (
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

// The logic of the UI (search, filters, sorting, saved players) is tested
// in JavaScript, with Node's own test runner. Node is not needed to build
// or run the arcade, so the tests are skipped without it.
func TestJavaScript(t *testing.T) {
	node, err := exec.LookPath("node")
	if err != nil {
		t.Skip("node is not installed")
	}
	files, _ := filepath.Glob("tests/*.test.mjs")
	if len(files) == 0 {
		t.Fatal("no JavaScript tests found")
	}
	// the UI's .js files are modules, which Node sees by itself from 22.7 on
	v, err := exec.Command(node, "-p", "const [a, b] = process.versions.node.split('.'); a > 22 || (a == 22 && b >= 7)").Output()
	if err != nil || strings.TrimSpace(string(v)) != "true" {
		t.Skip("node is older than 22.7")
	}
	// Go repeats an old result unless it knows which files Node reads
	for _, dir := range []string{"js", "tests", "i18n", "../configs"} {
		err := filepath.WalkDir(dir, func(p string, d fs.DirEntry, err error) error {
			if err == nil && !d.IsDir() {
				_, err = os.ReadFile(p)
			}
			return err
		})
		if err != nil {
			t.Fatal(err)
		}
	}
	out, err := exec.Command(node, append([]string{"--test"}, files...)...).CombinedOutput()
	if err != nil {
		t.Fatalf("%v\n%s", err, out)
	}
}
