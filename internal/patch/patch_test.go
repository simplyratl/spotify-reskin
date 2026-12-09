package patch

import (
	"archive/zip"
	"bytes"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

const html = `<!doctype html><html class="encore-dark-theme"><head><link href="/xpui-snapshot.css" rel="stylesheet"></head><body></body></html>`

func fakeSPA(t *testing.T, path string) []byte {
	t.Helper()
	var buf bytes.Buffer
	w := zip.NewWriter(&buf)
	for name, body := range map[string]string{"/": "", "index.html": html, "xpui-snapshot.css": ".a{color:red}", "xpui-snapshot.js": "1"} {
		f, _ := w.Create(name)
		f.Write([]byte(body))
	}
	w.Close()
	if err := os.WriteFile(path, buf.Bytes(), 0o644); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

func entries(t *testing.T, spa string) map[string]string {
	t.Helper()
	r, err := zip.OpenReader(spa)
	if err != nil {
		t.Fatal(err)
	}
	defer r.Close()
	out := map[string]string{}
	for _, f := range r.File {
		b, err := readZipFile(f)
		if err != nil {
			t.Fatal(err)
		}
		out[f.Name] = string(b)
	}
	return out
}

func TestApplyReapplyRestore(t *testing.T) {
	dir := t.TempDir()
	spa := filepath.Join(dir, "xpui.spa")
	orig := fakeSPA(t, spa)
	s := Store{Dir: filepath.Join(dir, "cfg")}

	if err := s.Apply(spa, "one", "1.0", []byte("/*one*/"), nil); err != nil {
		t.Fatal(err)
	}
	e := entries(t, spa)
	if !strings.Contains(e["index.html"], Marker) || e[CSSPath] != "/*one*/" || e["xpui-snapshot.js"] != "1" {
		t.Fatalf("bad patched bundle: %v", e)
	}
	if strings.Index(e["index.html"], Marker) > strings.Index(e["index.html"], "</head>") {
		t.Fatal("link must be inside <head>")
	}

	// Applying again must not stack links, and must replace the CSS.
	if err := s.Apply(spa, "two", "1.0", []byte("/*two*/"), nil); err != nil {
		t.Fatal(err)
	}
	e = entries(t, spa)
	if strings.Count(e["index.html"], Marker) != 1 || e[CSSPath] != "/*two*/" {
		t.Fatalf("reapply broke bundle: %v", e)
	}
	if st, ok, _ := s.LoadState(); !ok || st.Theme != "two" {
		t.Fatalf("state = %+v", st)
	}

	method, err := s.Restore(spa)
	if err != nil || method != FromBackup {
		t.Fatal(method, err)
	}
	got, _ := os.ReadFile(spa)
	if !bytes.Equal(got, orig) {
		t.Fatal("restore did not return the original bytes")
	}
	if method, _ := s.Restore(spa); method != NothingToDo {
		t.Fatal("second restore should be a no-op")
	}
}

func TestSpotifyUpdateTakesNewBackup(t *testing.T) {
	dir := t.TempDir()
	spa := filepath.Join(dir, "xpui.spa")
	fakeSPA(t, spa)
	s := Store{Dir: filepath.Join(dir, "cfg")}
	if err := s.Apply(spa, "one", "1.0", []byte("x"), nil); err != nil {
		t.Fatal(err)
	}
	// Simulate Spotify updating: a fresh unpatched bundle appears.
	updated := fakeSPA(t, spa)
	if err := s.Apply(spa, "one", "1.1", []byte("x"), nil); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Restore(spa); err != nil {
		t.Fatal(err)
	}
	got, _ := os.ReadFile(spa)
	if !bytes.Equal(got, updated) {
		t.Fatal("restore should give back the updated original, not the old one")
	}
}

// Whatever happened to the backup, restore must end with an unpatched bundle
// whose files equal the original.
func TestRestoreWithoutUsableBackup(t *testing.T) {
	cases := map[string]func(s Store, spa string){
		"backup deleted":  func(s Store, _ string) { os.Remove(s.backupPath()) },
		"backup corrupt":  func(s Store, _ string) { os.WriteFile(s.backupPath(), []byte("junk"), 0o644) },
		"state deleted":   func(s Store, _ string) { os.Remove(s.statePath()) },
		"data dir wiped":  func(s Store, _ string) { os.RemoveAll(s.Dir) },
		"bundle modified": func(s Store, spa string) { b, _ := os.ReadFile(spa); os.WriteFile(spa, append(b, 0), 0o644) },
	}
	for name, damage := range cases {
		t.Run(name, func(t *testing.T) {
			dir := t.TempDir()
			spa := filepath.Join(dir, "xpui.spa")
			fakeSPA(t, spa)
			want := entries(t, spa)
			s := Store{Dir: filepath.Join(dir, "cfg")}
			if err := s.Apply(spa, "one", "1.0", []byte("x"), nil); err != nil {
				t.Fatal(err)
			}
			damage(s, spa)
			method, err := s.Restore(spa)
			if err != nil || method != StrippedPatch {
				t.Fatalf("method=%q err=%v", method, err)
			}
			if got := entries(t, spa); !equalMaps(got, want) {
				t.Fatalf("restored files differ:\n got %v\nwant %v", got, want)
			}
		})
	}
}

func TestApplyWithoutBackupDoesNotStack(t *testing.T) {
	dir := t.TempDir()
	spa := filepath.Join(dir, "xpui.spa")
	fakeSPA(t, spa)
	want := entries(t, spa)
	s := Store{Dir: filepath.Join(dir, "cfg")}
	s.Apply(spa, "one", "1.0", []byte("x"), nil)
	os.RemoveAll(s.Dir)
	if err := s.Apply(spa, "two", "1.0", []byte("y"), nil); err != nil {
		t.Fatal(err)
	}
	if e := entries(t, spa); strings.Count(e["index.html"], Marker) != 1 {
		t.Fatal("link tag stacked")
	}
	// The rebuilt backup must be the clean original.
	if got := entriesOf(t, s.backupPath()); !equalMaps(got, want) {
		t.Fatal("backup is not the original")
	}
}

func TestRemoveOnlyDeletesOwnFiles(t *testing.T) {
	dir := t.TempDir()
	spa := filepath.Join(dir, "xpui.spa")
	fakeSPA(t, spa)
	s := Store{Dir: filepath.Join(dir, "cfg")}
	s.Apply(spa, "one", "1.0", []byte("x"), nil)
	os.MkdirAll(filepath.Join(s.Dir, "themes", "mine"), 0o755)
	os.WriteFile(filepath.Join(s.Dir, "notes.txt"), []byte("keep me"), 0o644)

	if _, err := s.Remove(false); err != nil {
		t.Fatal(err)
	}
	for _, keep := range []string{"themes/mine", "notes.txt"} {
		if _, err := os.Stat(filepath.Join(s.Dir, keep)); err != nil {
			t.Fatalf("%s was deleted", keep)
		}
	}
	if _, err := os.Stat(s.backupPath()); err == nil {
		t.Fatal("backup not removed")
	}
	s.Remove(true)
	if _, err := os.Stat(filepath.Join(s.Dir, "notes.txt")); err != nil {
		t.Fatal("purge deleted an unknown file")
	}
	os.Remove(filepath.Join(s.Dir, "notes.txt"))
	s.Remove(true)
	if _, err := os.Stat(s.Dir); err == nil {
		t.Fatal("empty data dir should be removed")
	}
}

func entriesOf(t *testing.T, p string) map[string]string { return entries(t, p) }

func equalMaps(a, b map[string]string) bool {
	if len(a) != len(b) {
		return false
	}
	for k, v := range a {
		if b[k] != v {
			return false
		}
	}
	return true
}

func TestScriptIsAddedAndRemoved(t *testing.T) {
	dir := t.TempDir()
	spa := filepath.Join(dir, "xpui.spa")
	orig := fakeSPA(t, spa)
	s := Store{Dir: filepath.Join(dir, "data")}

	if err := s.Apply(spa, "one", "1.0", []byte("x"), []byte("console.log(1)")); err != nil {
		t.Fatal(err)
	}
	e := entries(t, spa)
	if e[JSPath] != "console.log(1)" || !strings.Contains(e["index.html"], scriptTag) {
		t.Fatal("script entry or tag missing after apply")
	}

	// A theme without features drops the script again.
	if err := s.Apply(spa, "two", "1.0", []byte("y"), nil); err != nil {
		t.Fatal(err)
	}
	e = entries(t, spa)
	if _, ok := e[JSPath]; ok || strings.Contains(e["index.html"], "<script defer src=\"/reskin") {
		t.Fatal("script left behind after applying a theme without features")
	}

	// Restore without any backup still removes everything we added.
	if err := s.Apply(spa, "one", "1.0", []byte("x"), []byte("js")); err != nil {
		t.Fatal(err)
	}
	os.RemoveAll(s.Dir)
	m, err := s.Restore(spa)
	if err != nil || m != StrippedPatch {
		t.Fatalf("restore = %v, %v", m, err)
	}
	e = entries(t, spa)
	if _, ok := e[JSPath]; ok || e["index.html"] != html {
		t.Fatal("stripping left our script behind")
	}

	// And with a backup the restore is byte-identical.
	orig = fakeSPA(t, spa)
	if err := s.Apply(spa, "one", "1.0", []byte("x"), []byte("js")); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Restore(spa); err != nil {
		t.Fatal(err)
	}
	if got, _ := os.ReadFile(spa); !bytes.Equal(got, orig) {
		t.Fatal("restore from backup was not byte-identical")
	}
}
