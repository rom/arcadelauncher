package web

import (
	"encoding/json"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"testing"
)

// The UI's text goes through t(), tp(), th() and N_() with the English text
// as the key (js/i18n.js). These tests read those calls from the source and
// check every language file: each key translated, the same placeholders,
// nothing left over. They also check that every error message of the server
// is listed in js/servertext.js, so it gets translated too.

var (
	callRe   = regexp.MustCompile(`\b(?:t|th|N_)\(\s*'((?:[^'\\]|\\.)*)'`)
	pluralRe = regexp.MustCompile(`\btp\([^,]+,\s*'((?:[^'\\]|\\.)*)'\s*,\s*'((?:[^'\\]|\\.)*)'`)
	holeRe   = regexp.MustCompile(`\{\w+\}`)
)

func unquote(s string) string {
	return strings.NewReplacer(`\'`, `'`, `\\`, `\`).Replace(s)
}

// uiKeys returns every translation key used in js/ and where it is used.
func uiKeys(t *testing.T) map[string]string {
	t.Helper()
	keys := map[string]string{}
	err := fs.WalkDir(os.DirFS("js"), ".", func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() || !strings.HasSuffix(p, ".js") {
			return err
		}
		b, err := os.ReadFile(filepath.Join("js", p))
		if err != nil {
			return err
		}
		src := string(b)
		for _, m := range callRe.FindAllStringSubmatch(src, -1) {
			keys[unquote(m[1])] = p
		}
		for _, m := range pluralRe.FindAllStringSubmatch(src, -1) {
			keys[unquote(m[1])] = p
			keys[unquote(m[2])] = p
		}
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
	delete(keys, "")
	if len(keys) < 200 {
		t.Fatalf("only %d keys found: is the extraction broken?", len(keys))
	}
	return keys
}

func holes(s string) string {
	h := holeRe.FindAllString(s, -1)
	sort.Strings(h)
	return strings.Join(h, " ")
}

func TestTranslationsComplete(t *testing.T) {
	keys := uiKeys(t)
	files, _ := filepath.Glob("i18n/*.json")
	if len(files) == 0 {
		t.Fatal("no language files")
	}
	for _, f := range files {
		b, err := os.ReadFile(f)
		if err != nil {
			t.Fatal(err)
		}
		var dict map[string]string
		if err := json.Unmarshal(b, &dict); err != nil {
			t.Fatalf("%s: %v", f, err)
		}
		var missing []string
		for k, where := range keys {
			v, ok := dict[k]
			switch {
			case !ok || strings.TrimSpace(v) == "":
				missing = append(missing, where+": "+k)
			case holes(v) != holes(k):
				t.Errorf("%s: %q has placeholders %q, the key %q", f, v, holes(v), holes(k))
			}
		}
		sort.Strings(missing)
		for _, m := range missing {
			t.Errorf("%s: no translation for %s", f, m)
		}
		var unused []string
		for k := range dict {
			if _, ok := keys[k]; !ok {
				unused = append(unused, k)
			}
		}
		sort.Strings(unused)
		for _, k := range unused {
			t.Errorf("%s: %q is not used by the UI", f, k)
		}
	}
}

func TestServerTextListed(t *testing.T) {
	b, err := os.ReadFile("js/servertext.js")
	if err != nil {
		t.Fatal(err)
	}
	listed := map[string]bool{}
	for _, m := range callRe.FindAllStringSubmatch(string(b), -1) {
		listed[unquote(m[1])] = true
	}
	msgRe := regexp.MustCompile(`(?:writeError\(w, [\w.]+, |errors\.New\(|"error": )"([^"]+)"`)
	for _, dir := range []string{"server", "hub", "childlock", "supervisor"} {
		files, _ := filepath.Glob(filepath.Join("..", "internal", dir, "*.go"))
		for _, f := range files {
			if strings.HasSuffix(f, "_test.go") {
				continue
			}
			src, err := os.ReadFile(f)
			if err != nil {
				t.Fatal(err)
			}
			for _, m := range msgRe.FindAllStringSubmatch(string(src), -1) {
				if !listed[m[1]] {
					t.Errorf("%s: %q is not in js/servertext.js", f, m[1])
				}
			}
		}
	}
}
