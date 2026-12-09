// Package patch injects a stylesheet into Spotify's xpui.spa bundle and keeps
// a pristine backup so every change can be undone.
package patch

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
	"time"
)

const (
	// Marker identifies a bundle this tool has modified.
	Marker  = "data-spotify-reskin"
	CSSPath = "reskin/theme.css"
	JSPath  = "reskin/features.js"
	index   = "index.html"
)

var (
	linkTag   = `<link rel="stylesheet" href="/` + CSSPath + `" ` + Marker + `>`
	scriptTag = `<script defer src="/` + JSPath + `" ` + Marker + `></script>`
)

// ours reports whether a bundle entry was added by this tool.
func ours(name string) bool { return name == CSSPath || name == JSPath }

// State records what is currently applied. It lives next to the backup.
type State struct {
	Theme          string    `json:"theme"`
	SpotifyVersion string    `json:"spotifyVersion"`
	SPA            string    `json:"spa"`
	OriginalSHA256 string    `json:"originalSha256"`
	PatchedSHA256  string    `json:"patchedSha256"`
	AppliedAt      time.Time `json:"appliedAt"`
}

// Store is the folder holding the backup and state.
type Store struct{ Dir string }

func (s Store) backupPath() string { return filepath.Join(s.Dir, "backup", "xpui.spa") }
func (s Store) statePath() string  { return filepath.Join(s.Dir, "state.json") }

// LoadState reads the saved state; ok is false if nothing was ever applied.
func (s Store) LoadState() (st State, ok bool, err error) {
	b, err := os.ReadFile(s.statePath())
	if errors.Is(err, os.ErrNotExist) {
		return st, false, nil
	}
	if err != nil {
		return st, false, err
	}
	return st, true, json.Unmarshal(b, &st)
}

func (s Store) saveState(st State) error {
	b, _ := json.MarshalIndent(st, "", "  ")
	return os.WriteFile(s.statePath(), b, 0o644)
}

// IsPatched reports whether the bundle at spa already carries our stylesheet.
func IsPatched(spa string) (bool, error) {
	b, err := os.ReadFile(spa)
	if err != nil {
		return false, err
	}
	return isPatchedBytes(b)
}

// Apply writes css, and js when it is not empty, into the bundle at spa. The first time, and whenever
// Spotify has replaced the bundle with an update, the current bundle is backed
// up; the patch is always built from that pristine backup.
func (s Store) Apply(spa, themeName, version string, css, js []byte) error {
	cur, err := os.ReadFile(spa)
	if err != nil {
		return err
	}
	patched, err := isPatchedBytes(cur)
	if err != nil {
		return fmt.Errorf("reading %s: %w", spa, err)
	}
	src := cur
	if patched {
		// Rebuild from the original: the backup if it is trustworthy,
		// otherwise the current bundle with our changes stripped out.
		if src = s.trustedBackup(cur); src == nil {
			if src, err = strip(cur); err != nil {
				return err
			}
		}
	}
	// Keep the backup equal to the original we build from.
	if err := os.MkdirAll(filepath.Dir(s.backupPath()), 0o755); err != nil {
		return err
	}
	if err := writeAtomic(s.backupPath(), src); err != nil {
		return fmt.Errorf("backing up Spotify: %w", err)
	}
	out, err := build(src, css, js)
	if err != nil {
		return err
	}
	if err := writeAtomic(spa, out); err != nil {
		return err
	}
	return s.saveState(State{
		Theme: themeName, SpotifyVersion: version, SPA: spa,
		OriginalSHA256: sum(src), PatchedSHA256: sum(out), AppliedAt: time.Now(),
	})
}

// RestoreMethod says how the original look was brought back.
type RestoreMethod string

const (
	NothingToDo   RestoreMethod = "nothing to do"
	FromBackup    RestoreMethod = "restored the backup"
	StrippedPatch RestoreMethod = "removed the theme from the current bundle"
)

// Restore brings back Spotify's original look. It is a no-op if spa is not
// patched.
//
// The backup is only used when it is provably the bundle the current one was
// built from: its checksum matches the one recorded at apply time, and the
// current bundle is byte-for-byte what we wrote. In every other case (no
// backup, a damaged backup, no state, a bundle touched by something else) it
// falls back to removing exactly what apply added — the stylesheet entry and
// the <link> tag — from the current bundle, which needs no backup at all.
// Either way the result is checked before the old file is replaced.
func (s Store) Restore(spa string) (RestoreMethod, error) {
	cur, err := os.ReadFile(spa)
	if err != nil {
		return "", err
	}
	if patched, err := isPatchedBytes(cur); err != nil {
		return "", fmt.Errorf("reading %s: %w", spa, err)
	} else if !patched {
		_ = os.Remove(s.statePath())
		return NothingToDo, nil
	}

	out, method := s.trustedBackup(cur), FromBackup
	if out == nil {
		if out, err = strip(cur); err != nil {
			return "", fmt.Errorf("could not remove the theme: %w (reinstalling Spotify will also restore it)", err)
		}
		method = StrippedPatch
	}
	if patched, err := isPatchedBytes(out); err != nil || patched {
		return "", errors.New("the restored bundle did not verify; nothing was changed")
	}
	if err := writeAtomic(spa, out); err != nil {
		return "", err
	}
	_ = os.Remove(s.statePath())
	return method, nil
}

// trustedBackup returns the backup if it is safe to put back, else nil.
func (s Store) trustedBackup(current []byte) []byte {
	st, ok, err := s.LoadState()
	if err != nil || !ok || st.OriginalSHA256 == "" || st.PatchedSHA256 != sum(current) {
		return nil
	}
	b, err := os.ReadFile(s.backupPath())
	if err != nil || sum(b) != st.OriginalSHA256 {
		return nil
	}
	return b
}

// strip removes what build added: the stylesheet and script entries and the
// tags that load them.
func strip(patched []byte) ([]byte, error) {
	r, err := zip.NewReader(bytes.NewReader(patched), int64(len(patched)))
	if err != nil {
		return nil, err
	}
	var buf bytes.Buffer
	w := zip.NewWriter(&buf)
	for _, f := range r.File {
		switch {
		case ours(f.Name):
			continue
		case f.Name == index:
			html, err := readZipFile(f)
			if err != nil {
				return nil, err
			}
			html = bytes.ReplaceAll(html, []byte(linkTag), nil)
			html = bytes.ReplaceAll(html, []byte(scriptTag), nil)
			if err := writeEntry(w, f.FileHeader, html); err != nil {
				return nil, err
			}
		default:
			if err := w.Copy(f); err != nil {
				return nil, err
			}
		}
	}
	if err := w.Close(); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

// Remove deletes the backup and state this tool keeps. With purge it also
// deletes the user's own themes. It only deletes files it knows about, and the
// data folder itself only once it is empty.
func (s Store) Remove(purge bool) ([]string, error) {
	targets := []string{s.backupPath(), filepath.Dir(s.backupPath()), s.statePath(), filepath.Join(s.Dir, "performance")}
	if purge {
		targets = append(targets, filepath.Join(s.Dir, "themes"))
	}
	var removed []string
	for _, p := range targets {
		if _, err := os.Lstat(p); err != nil {
			continue
		}
		rm := os.Remove
		if purge && p == filepath.Join(s.Dir, "themes") {
			rm = os.RemoveAll
		}
		if err := rm(p); err != nil {
			return removed, err
		}
		removed = append(removed, p)
	}
	if os.Remove(s.Dir) == nil { // succeeds only when empty
		removed = append(removed, s.Dir)
	}
	return removed, nil
}

func isPatchedBytes(spa []byte) (bool, error) {
	r, err := zip.NewReader(bytes.NewReader(spa), int64(len(spa)))
	if err != nil {
		return false, err
	}
	for _, f := range r.File {
		if ours(f.Name) {
			return true, nil
		}
		if f.Name == index {
			html, err := readZipFile(f)
			if err != nil {
				return false, err
			}
			if bytes.Contains(html, []byte(Marker)) {
				return true, nil
			}
		}
	}
	return false, nil
}

// build copies every entry of the original bundle, adds the stylesheet (and
// the script, if any) and loads them from index.html.
func build(orig, css, js []byte) ([]byte, error) {
	r, err := zip.NewReader(bytes.NewReader(orig), int64(len(orig)))
	if err != nil {
		return nil, fmt.Errorf("xpui.spa is not a valid bundle: %w", err)
	}
	var buf bytes.Buffer
	w := zip.NewWriter(&buf)
	foundIndex := false
	for _, f := range r.File {
		switch {
		case ours(f.Name):
			continue
		case f.Name == index:
			html, err := readZipFile(f)
			if err != nil {
				return nil, err
			}
			html, err = inject(html, len(js) > 0)
			if err != nil {
				return nil, err
			}
			if err := writeEntry(w, f.FileHeader, html); err != nil {
				return nil, err
			}
			foundIndex = true
		default:
			if err := w.Copy(f); err != nil {
				return nil, err
			}
		}
	}
	if !foundIndex {
		return nil, errors.New("index.html not found in xpui.spa; this Spotify version is not supported")
	}
	add := func(name string, data []byte) error {
		hdr := zip.FileHeader{Name: name, Method: zip.Deflate}
		hdr.Modified = time.Date(1980, 1, 1, 0, 0, 0, 0, time.UTC)
		return writeEntry(w, hdr, data)
	}
	if err := add(CSSPath, css); err != nil {
		return nil, err
	}
	if len(js) > 0 {
		if err := add(JSPath, js); err != nil {
			return nil, err
		}
	}
	if err := w.Close(); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

func inject(html []byte, withScript bool) ([]byte, error) {
	s := string(html)
	if strings.Contains(s, Marker) {
		return nil, errors.New("index.html already carries a reskin tag")
	}
	i := strings.LastIndex(s, "</head>")
	if i < 0 {
		return nil, errors.New("index.html has no </head>; this Spotify version is not supported")
	}
	tags := linkTag
	if withScript {
		tags += scriptTag
	}
	return []byte(s[:i] + tags + s[i:]), nil
}

func writeEntry(w *zip.Writer, hdr zip.FileHeader, data []byte) error {
	hdr.CompressedSize64, hdr.UncompressedSize64, hdr.CRC32 = 0, 0, 0
	hdr.Method = zip.Deflate
	fw, err := w.CreateHeader(&hdr)
	if err != nil {
		return err
	}
	_, err = fw.Write(data)
	return err
}

func readZipFile(f *zip.File) ([]byte, error) {
	rc, err := f.Open()
	if err != nil {
		return nil, err
	}
	defer rc.Close()
	return io.ReadAll(rc)
}

// writeAtomic replaces path with data via a temp file in the same folder, so
// Spotify never sees a half-written bundle.
func writeAtomic(path string, data []byte) error {
	mode := os.FileMode(0o644)
	if fi, err := os.Stat(path); err == nil {
		mode = fi.Mode().Perm()
	}
	tmp, err := os.CreateTemp(filepath.Dir(path), ".xpui-*.spa")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name())
	if _, err := tmp.Write(data); err != nil {
		tmp.Close()
		return err
	}
	if err := tmp.Close(); err != nil {
		return err
	}
	if err := os.Chmod(tmp.Name(), mode); err != nil {
		return err
	}
	return os.Rename(tmp.Name(), path)
}

func sum(b []byte) string { h := sha256.Sum256(b); return hex.EncodeToString(h[:]) }
