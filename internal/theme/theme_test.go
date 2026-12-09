package theme

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestBuiltinsLoadAndRender(t *testing.T) {
	themes, err := List(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	if len(themes) < 4 {
		t.Fatalf("expected built-in themes, got %d", len(themes))
	}
	for _, th := range themes {
		css := th.CSS()
		for _, want := range []string{"--background-base:", "--text-base:", ".encore-bright-accent-set"} {
			if !strings.Contains(css, want) {
				t.Errorf("%s: missing %s", th.ID, want)
			}
		}
		if strings.Count(css, "{") != strings.Count(css, "}") {
			t.Errorf("%s: unbalanced braces", th.ID)
		}
	}
}

func TestRejectsInjection(t *testing.T) {
	dir := t.TempDir()
	os.WriteFile(filepath.Join(dir, "theme.json"), []byte(`{"colors":{"accent":"red;} body{display:none"}}`), 0o644)
	if _, err := Find(t.TempDir(), dir); err == nil {
		t.Fatal("expected invalid colour to be rejected")
	}
}

func TestUserThemeOverridesAndScaffold(t *testing.T) {
	cfg := t.TempDir()
	base, err := Find(cfg, "midnight")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := Scaffold(cfg, "mine", base); err != nil {
		t.Fatal(err)
	}
	mine, err := Find(cfg, "mine")
	if err != nil || mine.Builtin || mine.Colors.Accent != base.Colors.Accent {
		t.Fatalf("scaffolded theme = %+v, %v", mine, err)
	}
}

func load(t *testing.T, js string) (Theme, error) {
	t.Helper()
	dir := t.TempDir()
	os.WriteFile(filepath.Join(dir, "theme.json"), []byte(js), 0o644)
	return Find(t.TempDir(), dir)
}

func TestLayoutValidation(t *testing.T) {
	bad := []string{
		`{"layout":{"librarySide":"middle"}}`,
		`{"layout":{"panelGap":99}}`,
		`{"layout":{"font":"x; } body { display:none"}}`,
		`{"layout":{"backgroundImage":"javascript:alert(1)"}}`,
		`{"layout":{"backgroundImage":"https://x.com/a.png\") ; }"}}`,
		`{"layout":{"backgroundImage":"data:text/html;base64,AAAA"}}`,
	}
	for _, js := range bad {
		if _, err := load(t, js); err == nil {
			t.Errorf("accepted %s", js)
		}
	}
	good := `{"hide":["home-ads","nope"],"layout":{"librarySide":"right","playerPosition":"top","navPosition":"bottom","panelGap":4,"font":"\"Inter\", sans-serif","backgroundImage":"data:image/png;base64,iVBORw0KGgo="}}`
	th, err := load(t, good)
	if err != nil {
		t.Fatal(err)
	}
	css := th.CSS()
	for _, want := range []string{"direction: rtl", `"now-playing-bar now-playing-bar now-playing-bar" auto "left-sidebar`, "--panel-gap: 4px", "[data-testid=home-ads-container]", `url("data:image/png;base64,iVBORw0KGgo=")`} {
		if !strings.Contains(css, want) {
			t.Errorf("css missing %q", want)
		}
	}
	if strings.Count(css, "{") != strings.Count(css, "}") {
		t.Error("unbalanced braces")
	}
}

func TestElementsHaveUniqueIDs(t *testing.T) {
	seen := map[string]bool{}
	for _, e := range Elements {
		if seen[e.ID] || e.Selector == "" || strings.ContainsAny(e.Selector, "{};") {
			t.Errorf("bad element %+v", e)
		}
		seen[e.ID] = true
	}
}

func TestGlassLayout(t *testing.T) {
	g, err := Find(t.TempDir(), Default)
	if err != nil {
		t.Fatal(err)
	}
	css := g.CSS()
	for _, want := range []string{"backdrop-filter: blur(22px)", "radial-gradient(",  "grid-area: main-view", "@container reskin-player", `[aria-labelledby*=":album:"]`} {
		if !strings.Contains(css, want) {
			t.Errorf("glass css missing %q", want)
		}
	}
	// Regressions: these broad selectors once blanked the playlist body and
	// padded the nested action-bar scroller.
	for _, bad := range []string{"div:has(> .contentSpacing > div > [data-testid=carousel-scroller])", "#main-view [data-overlayscrollbars-viewport]"} {
		if strings.Contains(css, bad) {
			t.Errorf("glass css still uses %q", bad)
		}
	}
	if !strings.Contains(string(g.Script()), "-webkit-app-region: no-drag") {
		t.Error("Edit home button must be no-drag, or the top bar swallows its clicks")
	}
	for _, bad := range []string{`{"layout":{"playerStyle":"sideways"}}`, `{"layout":{"ambientGlow":101}}`} {
		if _, err := load(t, bad); err == nil {
			t.Errorf("expected %s to be rejected", bad)
		}
	}
}

func TestFeatures(t *testing.T) {
	for _, f := range Features {
		th := Theme{Features: []string{f.ID}}
		js := string(th.Script())
		if !strings.Contains(js, `r.define("`+f.ID+`"`) || !strings.Contains(js, `["`+f.ID+`"]`) {
			t.Errorf("%s: script not assembled", f.ID)
		}
	}
	if (Theme{}).Script() != nil {
		t.Error("a theme without features must not add a script")
	}
	if _, err := load(t, `{"features":["steal-passwords"]}`); err == nil {
		t.Error("unknown feature accepted")
	}
}

func TestPageOptions(t *testing.T) {
	n, err := Find(t.TempDir(), "noir")
	if err != nil {
		t.Fatal(err)
	}
	css := n.CSS()
	for _, want := range []string{
		"@container reskin-page",                 // split pages
		"height: 760px",                          // page tint
		"justify-content: flex-start",            // search on the left
		`div[style*="opacity: 0;"]`,              // scroll title kept hidden at the top
		"grid-template-columns: minmax(0, 1fr) ", // two columns
	} {
		if !strings.Contains(css, want) {
			t.Errorf("noir css missing %q", want)
		}
	}
	if css != n.CSS() {
		t.Error("css must be the same on every render")
	}
	js := string(n.Script())
	for _, want := range []string{`r.define("artist-tabs"`, `r.define("library-nav"`, "navigate(path)"} {
		if !strings.Contains(js, want) {
			t.Errorf("noir script missing %q", want)
		}
	}
	for _, bad := range []string{`{"layout":{"pageLayout":"wide"}}`, `{"layout":{"libraryFilters":"grid"}}`, `{"layout":{"searchAlign":"right"}}`, `{"layout":{"libraryRows":"tiny"}}`} {
		if _, err := load(t, bad); err == nil {
			t.Errorf("expected %s to be rejected", bad)
		}
	}
	// Off by default: other themes are untouched.
	g, _ := Find(t.TempDir(), Default)
	if strings.Contains(g.CSS(), "reskin-page") {
		t.Error("glass should not get split pages")
	}
}

func TestLibraryOptions(t *testing.T) {
	th, err := load(t, `{"layout":{"libraryFilters":"list","libraryRows":"compact"}}`)
	if err != nil {
		t.Fatal(err)
	}
	css := th.CSS()
	for _, want := range []string{`[aria-label="Podcasts"]::before`, "[data-encore-id=listRowSubtitle]", "grid-template-rows: 32px"} {
		if !strings.Contains(css, want) {
			t.Errorf("library css missing %q", want)
		}
	}
}

func TestCinemaPlayer(t *testing.T) {
	th, err := Find(t.TempDir(), "glass")
	if err != nil {
		t.Fatal(err)
	}
	css := th.CSS()
	for _, want := range []string{
		"[data-cinema-npv-postEnter], [data-cinema-npv-preExit]) div:has(> [data-testid=now-playing-bar]) {",
	} {
		if !strings.Contains(css, want) {
			t.Errorf("missing %s", want)
		}
	}
	docked, err := load(t, `{"layout":{"playerStyle":"docked"}}`)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(docked.CSS(), "data-cinema-npv-postEnter") {
		t.Error("docked player should not be moved in the full-window view")
	}
}
