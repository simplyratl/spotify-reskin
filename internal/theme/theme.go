// Package theme loads themes and turns them into the stylesheet injected into
// Spotify.
//
// A theme is a folder with a theme.json (a small colour palette) and an
// optional user.css for anything colours alone can't do. Spotify draws every
// colour from CSS variables declared inside `@layer encore`; styles outside a
// layer always win over layered ones, so overriding the variables reskins the
// whole client.
package theme

import (
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
)

// Default is the theme used when none is named.
const Default = "glass"

//go:embed builtin
var builtinFS embed.FS

// Palette holds the colours a theme sets. Only Background, Text and Accent are
// needed; every other slot is derived from them when left empty.
type Palette struct {
	Background      string `json:"background"`      // main view and panels
	Frame           string `json:"frame"`           // window frame, top bar, player bar
	Library         string `json:"library"`         // library sidebar
	Surface         string `json:"surface"`         // menus, cards, popups
	Highlight       string `json:"highlight"`       // hovered rows
	Press           string `json:"press"`           // pressed rows, sidebar
	Text            string `json:"text"`            // primary text and icons
	Subtext         string `json:"subtext"`         // secondary text
	Border          string `json:"border"`          // dividers
	Accent          string `json:"accent"`          // play button, active items
	AccentHighlight string `json:"accentHighlight"` // hovered accent
	AccentPress     string `json:"accentPress"`     // pressed accent
	AccentText      string `json:"accentText"`      // text on the accent colour
	Negative        string `json:"negative"`        // errors
	Warning         string `json:"warning"`
	Positive        string `json:"positive"`
	Announcement    string `json:"announcement"`
}

// Theme is a loaded theme.
type Theme struct {
	ID          string            `json:"-"`
	Name        string            `json:"name"`
	Description string            `json:"description"`
	Author      string            `json:"author"`
	Scheme      string            `json:"scheme"` // "dark" (default) or "light"
	Colors      Palette           `json:"colors"`
	Variables   map[string]string `json:"variables,omitempty"` // raw CSS variable overrides, e.g. {"--text-base": "#fff"}
	Hide        []string          `json:"hide,omitempty"`      // ids from Elements
	Features    []string          `json:"features,omitempty"`  // ids from Features
	Layout      Layout            `json:"layout"`
	InlineCSS   string            `json:"css,omitempty"` // extra CSS kept inside theme.json (used by exported themes)
	UserCSS     string            `json:"-"`
	Builtin     bool              `json:"-"`
	Dir         string            `json:"-"`
}

// UserDir is where people keep their own themes.
func UserDir(configDir string) string { return filepath.Join(configDir, "themes") }

// List returns built-in and user themes; a user theme with the same id as a
// built-in one replaces it.
func List(configDir string) ([]Theme, error) {
	byID := map[string]Theme{}
	entries, _ := fs.ReadDir(builtinFS, "builtin")
	for _, e := range entries {
		if t, err := loadFS(builtinFS, "builtin/"+e.Name(), e.Name()); err == nil {
			t.Builtin = true
			byID[t.ID] = t
		}
	}
	dir := UserDir(configDir)
	userEntries, _ := os.ReadDir(dir)
	for _, e := range userEntries {
		if !e.IsDir() {
			continue
		}
		p := filepath.Join(dir, e.Name())
		t, err := loadFS(os.DirFS(p), ".", e.Name())
		if err != nil {
			return nil, fmt.Errorf("theme %q: %w", e.Name(), err)
		}
		t.Dir = p
		byID[t.ID] = t
	}
	out := make([]Theme, 0, len(byID))
	for _, t := range byID {
		out = append(out, t)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].ID < out[j].ID })
	return out, nil
}

// Find resolves a theme by id, or by a path to a theme folder.
func Find(configDir, ref string) (Theme, error) {
	if fi, err := os.Stat(ref); err == nil && fi.IsDir() {
		t, err := loadFS(os.DirFS(ref), ".", filepath.Base(ref))
		t.Dir = ref
		return t, err
	}
	all, err := List(configDir)
	if err != nil {
		return Theme{}, err
	}
	for _, t := range all {
		if strings.EqualFold(t.ID, ref) {
			return t, nil
		}
	}
	return Theme{}, fmt.Errorf("no theme named %q; run `reskin list` to see what is available", ref)
}

func loadFS(fsys fs.FS, dir, id string) (Theme, error) {
	t := Theme{ID: id}
	b, err := fs.ReadFile(fsys, path.Join(dir, "theme.json"))
	if err != nil {
		return t, errors.New("missing theme.json")
	}
	if err := json.Unmarshal(b, &t); err != nil {
		return t, fmt.Errorf("theme.json: %w", err)
	}
	if css, err := fs.ReadFile(fsys, path.Join(dir, "user.css")); err == nil {
		t.UserCSS = string(css)
	}
	if t.Name == "" {
		t.Name = id
	}
	return t, t.validate()
}

// Values may be any CSS colour, including color-mix() and var(); they may not
// break out of the declaration.
var unsafe = regexp.MustCompile(`[;{}<>]`)
var varName = regexp.MustCompile(`^--[a-zA-Z0-9-]+$`)

func (t Theme) validate() error {
	if t.Scheme != "" && t.Scheme != "dark" && t.Scheme != "light" {
		return fmt.Errorf("scheme must be \"dark\" or \"light\", not %q", t.Scheme)
	}
	for k, v := range t.Variables {
		if !varName.MatchString(k) {
			return fmt.Errorf("variable %q must look like --name", k)
		}
		if unsafe.MatchString(v) {
			return fmt.Errorf("variable %s has an invalid value %q", k, v)
		}
	}
	if err := t.Layout.validate(); err != nil {
		return err
	}
	if err := validateFeatures(t.Features); err != nil {
		return err
	}
	for _, v := range t.palette() {
		if unsafe.MatchString(v.val) {
			return fmt.Errorf("colour %s has an invalid value %q", v.key, v.val)
		}
	}
	return nil
}

type kv struct{ key, val string }

func (t Theme) palette() []kv {
	c := t.Colors
	return []kv{
		{"background", c.Background}, {"frame", c.Frame}, {"library", c.Library}, {"surface", c.Surface}, {"highlight", c.Highlight},
		{"press", c.Press}, {"text", c.Text}, {"subtext", c.Subtext}, {"border", c.Border},
		{"accent", c.Accent}, {"accentHighlight", c.AccentHighlight}, {"accentPress", c.AccentPress},
		{"accentText", c.AccentText}, {"negative", c.Negative}, {"warning", c.Warning},
		{"positive", c.Positive}, {"announcement", c.Announcement},
	}
}

func or(v, fallback string) string {
	if strings.TrimSpace(v) == "" {
		return fallback
	}
	return v
}

func mix(a string, pct int, b string) string {
	return fmt.Sprintf("color-mix(in srgb, %s %d%%, %s)", a, pct, b)
}

// resolved fills empty slots from Spotify's defaults and the colours given.
func (t Theme) resolved() Palette {
	c := t.Colors
	c.Background = or(c.Background, "#121212")
	c.Text = or(c.Text, "#ffffff")
	c.Accent = or(c.Accent, "#1ed760")
	c.Frame = or(c.Frame, mix(c.Background, 55, "#000"))
	c.Library = or(c.Library, c.Background)
	c.Surface = or(c.Surface, mix(c.Background, 90, c.Text))
	c.Highlight = or(c.Highlight, mix(c.Background, 92, c.Text))
	c.Press = or(c.Press, mix(c.Background, 70, "#000"))
	c.Subtext = or(c.Subtext, mix(c.Text, 70, c.Background))
	c.Border = or(c.Border, mix(c.Background, 85, c.Text))
	c.AccentHighlight = or(c.AccentHighlight, mix(c.Accent, 85, "#fff"))
	c.AccentPress = or(c.AccentPress, mix(c.Accent, 85, "#000"))
	c.AccentText = or(c.AccentText, "#000000")
	c.Negative = or(c.Negative, "#f3727f")
	c.Warning = or(c.Warning, "#ffa42b")
	c.Positive = or(c.Positive, c.Accent)
	c.Announcement = or(c.Announcement, "#539df5")
	return c
}

// CSS renders the stylesheet for t.
func (t Theme) CSS() string {
	c := t.resolved()
	scheme := or(t.Scheme, "dark")

	base := []kv{
		{"--background-base", c.Background},
		{"--background-highlight", c.Highlight},
		{"--background-press", c.Press},
		{"--background-elevated-base", c.Surface},
		{"--background-elevated-highlight", mix(c.Surface, 90, c.Text)},
		{"--background-elevated-press", mix(c.Surface, 85, "#000")},
		{"--background-tinted-base", mix(c.Text, 10, "transparent")},
		{"--background-tinted-highlight", mix(c.Text, 14, "transparent")},
		{"--background-tinted-press", mix(c.Text, 21, "transparent")},
		{"--text-base", c.Text},
		{"--text-subdued", c.Subtext},
		{"--text-bright-accent", c.Accent},
		{"--text-negative", c.Negative},
		{"--text-warning", c.Warning},
		{"--text-positive", c.Positive},
		{"--text-announcement", c.Announcement},
		{"--essential-base", c.Text},
		{"--essential-subdued", mix(c.Subtext, 70, c.Background)},
		{"--essential-bright-accent", c.Accent},
		{"--essential-negative", c.Negative},
		{"--essential-warning", c.Warning},
		{"--essential-positive", c.Positive},
		{"--essential-announcement", c.Announcement},
		{"--decorative-base", c.Text},
		{"--decorative-subdued", c.Border},
	}
	accent := []kv{
		{"--background-base", c.Accent},
		{"--background-highlight", c.AccentHighlight},
		{"--background-press", c.AccentPress},
		{"--background-elevated-base", c.AccentHighlight},
		{"--background-elevated-highlight", c.AccentHighlight},
		{"--background-elevated-press", c.AccentPress},
		{"--background-tinted-base", c.Accent},
		{"--background-tinted-highlight", c.Accent},
		{"--background-tinted-press", c.Accent},
		{"--text-base", c.AccentText},
		{"--text-subdued", c.AccentText},
		{"--text-bright-accent", c.AccentText},
		{"--essential-base", c.AccentText},
		{"--essential-subdued", c.AccentText},
		{"--essential-bright-accent", c.AccentText},
		{"--decorative-base", c.AccentText},
		{"--decorative-subdued", c.AccentPress},
	}

	var b strings.Builder
	fmt.Fprintf(&b, "/* spotify-reskin theme: %s */\n\n", sanitizeComment(t.Name))

	// Palette exposed as --reskin-* so user.css can reuse it.
	b.WriteString(":root {\n")
	for _, v := range (Theme{Colors: c}).palette() {
		fmt.Fprintf(&b, "  --reskin-%s: %s;\n", kebab(v.key), v.val)
	}
	b.WriteString("}\n\n")

	b.WriteString(".encore-dark-theme,\n.encore-dark-theme .encore-base-set,\n.encore-light-theme,\n.encore-light-theme .encore-base-set {\n")
	fmt.Fprintf(&b, "  color-scheme: %s;\n", scheme)
	writeVars(&b, base)
	b.WriteString("}\n\n")
	b.WriteString(".encore-dark-theme > *,\n.encore-dark-theme .encore-base-set > * {\n")
	fmt.Fprintf(&b, "  --parents-essential-base: %s;\n}\n\n", c.Text)

	b.WriteString(".encore-dark-theme .encore-bright-accent-set,\n.encore-light-theme .encore-bright-accent-set {\n")
	writeVars(&b, accent)
	b.WriteString("}\n\n")

	if len(t.Variables) > 0 {
		keys := make([]string, 0, len(t.Variables))
		for k := range t.Variables {
			keys = append(keys, k)
		}
		sort.Strings(keys)
		b.WriteString("/* variable overrides */\n:root,\n.encore-dark-theme,\n.encore-dark-theme .encore-base-set {\n")
		for _, k := range keys {
			fmt.Fprintf(&b, "  %s: %s;\n", k, t.Variables[k])
		}
		b.WriteString("}\n\n")
	}

	b.WriteString(t.layoutCSS(c))
	b.WriteString("\n")

	if strings.TrimSpace(t.InlineCSS) != "" {
		b.WriteString("/* theme css */\n")
		b.WriteString(t.InlineCSS)
		b.WriteString("\n")
	}
	if strings.TrimSpace(t.UserCSS) != "" {
		b.WriteString("/* user.css */\n")
		b.WriteString(t.UserCSS)
		b.WriteString("\n")
	}
	b.WriteString(t.liteCSS(c))
	return b.String()
}

func writeVars(b *strings.Builder, vars []kv) {
	for _, v := range vars {
		fmt.Fprintf(b, "  %s: %s;\n", v.key, v.val)
	}
}

func sanitizeComment(s string) string { return strings.ReplaceAll(s, "*/", "") }

func kebab(s string) string {
	var b strings.Builder
	for _, r := range s {
		if r >= 'A' && r <= 'Z' {
			b.WriteByte('-')
			r += 'a' - 'A'
		}
		b.WriteRune(r)
	}
	return b.String()
}

// Scaffold creates a new user theme folder to edit, starting from base.
func Scaffold(configDir, id string, base Theme) (string, error) {
	if !regexp.MustCompile(`^[a-zA-Z0-9_-]+$`).MatchString(id) {
		return "", errors.New("theme names may only use letters, digits, - and _")
	}
	dir := filepath.Join(UserDir(configDir), id)
	if _, err := os.Stat(dir); err == nil {
		return "", fmt.Errorf("%s already exists", dir)
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return "", err
	}
	base.Name, base.Description, base.Author = id, "My Spotify theme", ""
	j, _ := json.MarshalIndent(base, "", "  ")
	if err := os.WriteFile(filepath.Join(dir, "theme.json"), append(j, '\n'), 0o644); err != nil {
		return "", err
	}
	css := base.UserCSS
	if css == "" {
		css = "/* Extra CSS for your theme. The palette is available as --reskin-background,\n   --reskin-accent, --reskin-text and so on. */\n"
	}
	return dir, os.WriteFile(filepath.Join(dir, "user.css"), []byte(css), 0o644)
}
