package theme

import (
	"fmt"
	"regexp"
	"strings"
)

// Element is a part of Spotify's UI a theme can hide. Selectors use ids and
// data-testid attributes, which survive Spotify updates far better than its
// hashed class names, and never use labels, which are translated.
// Mapped against Spotify 1.3.12.
type Element struct {
	ID       string `json:"id"`
	Group    string `json:"group"`
	Label    string `json:"label"`
	Selector string `json:"selector"`
}

// Elements is every hideable element, in display order.
var Elements = []Element{
	{"nav-arrows", "Top bar", "Back and forward arrows", "[data-testid=top-bar-back-button], [data-testid=top-bar-forward-button]"},
	{"home-button", "Top bar", "Home button", "[data-testid=home-button]"},
	{"search", "Top bar", "Search bar", "#global-nav-bar form[role=search]"},
	{"browse-button", "Top bar", "Browse button in search", "[data-testid=browse-button]"},
	{"whats-new", "Top bar", "What's New bell", "[data-testid=whats-new-feed-button]"},
	{"friend-activity", "Top bar", "Friend activity button", "[data-testid=friend-activity-button]"},

	{"library", "Library", "Whole library sidebar", "#Desktop_LeftSidebar_Id"},
	{"library-filters", "Library", "Filter chips (Playlists, Artists…)", "#Desktop_LeftSidebar_Id :is([data-testid=carousel-scroller], [data-testid=carousel-previous-button], [data-testid=carousel-next-button])"},
	{"library-search-sort", "Library", "Search and sort row", "#Desktop_LeftSidebar_Id :is(div[role=search], button[role=combobox])"},
	{"library-footer", "Library", "Footer links", "[data-testid=left-sidebar-footer]"},

	{"home-ads", "Home", "Promo banner", "[data-testid=home-ads-container]"},
	{"home-chips", "Home", "Filter chips (All, Music, Podcasts)", "#main-view main:has([data-testid=home-page]) > div > div > div:has(> div > [data-testid=carousel-scroller])"}, // scoped to home: playlist pages have carousels too
	{"home-shortcuts", "Home", "Recent shortcuts grid", "[data-testid=home-page] section:has([data-testid=shortcut-background])"},
	{"card-play-buttons", "Home", "Play buttons on cards", "#main-view [data-testid=play-button]"},

	{"player-cover", "Player", "Cover art", "[data-testid=now-playing-bar] [data-testid=cover-art-container]"},
	{"player-add", "Player", "Add to playlist button", "[data-testid=now-playing-widget-v2] button:not([data-testid])"},
	{"shuffle", "Player", "Shuffle button", "[data-testid=general-controls] > :first-child > button:first-child:not([data-testid])"},
	{"prev-next", "Player", "Previous and next buttons", "[data-testid=control-button-skip-back], [data-testid=control-button-skip-forward]"},
	{"repeat", "Player", "Repeat button", "[data-testid=control-button-repeat]"},
	{"times", "Player", "Elapsed and total time", "[data-testid=playback-position], [data-testid=playback-duration]"},
	{"lyrics-button", "Player", "Lyrics button", "[data-testid=lyrics-button]"},
	{"queue-button", "Player", "Queue button", "[data-testid=control-button-queue]"},
	{"connect-button", "Player", "Connect to a device button", "[data-testid=now-playing-bar] button:has(+ [data-testid=volume-bar])"},
	{"volume", "Player", "Volume slider", "[data-testid=volume-bar]"},
	{"miniplayer", "Player", "Miniplayer button", "[data-testid=pip-toggle-button]"},
	{"fullscreen", "Player", "Full screen button", "[data-testid=fullscreen-mode-button]"},

	{"right-panel", "Now playing panel", "Whole right panel", "div:has(> #main-view) > div:has(#Desktop_PanelContainer_Id)"},
	{"now-playing-view", "Now playing panel", "Now Playing view (the queue still opens)", "div:has(> #main-view) > div:has(#Desktop_PanelContainer_Id):not(:has([data-testid=PanelHeader_CloseButton]))"},
	{"npv-lyrics", "Now playing panel", "Lyrics preview", "[data-testid=lyrics-npv-section]"},
	{"npv-bio", "Now playing panel", "About the artist", "#Desktop_PanelContainer_Id :has(> [data-testid=npv-artist-bio-button])"},
}

func elementByID(id string) (Element, bool) {
	for _, e := range Elements {
		if e.ID == id {
			return e, true
		}
	}
	return Element{}, false
}

// Layout holds structural changes. Every field is optional; an empty value
// keeps Spotify's own behaviour.
type Layout struct {
	LibrarySide    string `json:"librarySide,omitempty"`    // "left" | "right"
	PlayerPosition string `json:"playerPosition,omitempty"` // "bottom" | "top"
	NavPosition    string `json:"navPosition,omitempty"`    // "top" | "bottom"
	PlayerInfoSide string `json:"playerInfoSide,omitempty"` // "left" | "right"
	PlayerStyle    string `json:"playerStyle,omitempty"`    // "docked" | "floating"

	PanelGap       *int `json:"panelGap,omitempty"`       // px between panels, 0–32
	PanelRadius    *int `json:"panelRadius,omitempty"`    // px, 0–40
	PanelBorder    *int `json:"panelBorder,omitempty"`    // px, 0–4
	CoverRadius    *int `json:"coverRadius,omitempty"`    // px, 0–50
	ButtonRadius   *int `json:"buttonRadius,omitempty"`   // px for the play button, 0–50
	PlayerHeight   *int `json:"playerHeight,omitempty"`   // px, 56–140
	ProgressHeight *int `json:"progressHeight,omitempty"` // px, 2–12

	Font      string `json:"font,omitempty"`      // body text font family
	TitleFont string `json:"titleFont,omitempty"` // heading font family

	BackgroundImage string `json:"backgroundImage,omitempty"` // data:image/…;base64,… or https URL
	BackgroundBlur  *int   `json:"backgroundBlur,omitempty"`  // px, 0–80
	BackgroundDim   *int   `json:"backgroundDim,omitempty"`   // %, 0–90
	PanelOpacity    *int   `json:"panelOpacity,omitempty"`    // %, 0–100

	// Glass gives the floating player, top bar controls, menus and library a
	// frosted "liquid glass" material. AmbientGlow (%, 0–100) tints the window
	// behind the panels with the accent, so the glass has colour to refract.
	Glass       bool `json:"glass,omitempty"`
	AmbientGlow *int `json:"ambientGlow,omitempty"`
	// TypeCues gives albums, playlists and podcasts their own shape, so they
	// can be told apart without reading the label: a record peeks out of
	// albums, playlists are a small stack, podcasts get softer corners.
	TypeCues bool `json:"typeCues,omitempty"`

	// PageLayout "split" puts album, playlist and podcast pages in two
	// columns: title, actions and tracks on the left, the cover (and a
	// podcast's About) in a column on the right.
	PageLayout string `json:"pageLayout,omitempty"` // "classic" | "split"
	// PageTint lets the cover colour Spotify paints behind a page's header
	// fade down much further, so the whole page takes on the cover's colour.
	PageTint bool `json:"pageTint,omitempty"`
	// LibraryFilters "list" turns the library's filter chips (Playlists,
	// Podcasts, Albums, Artists…) into a vertical menu with icons.
	LibraryFilters string `json:"libraryFilters,omitempty"` // "chips" | "list"
	// LibraryRows "compact" shrinks the library's rows to a small cover and
	// the name alone, without the "Playlist • owner" line.
	LibraryRows string `json:"libraryRows,omitempty"` // "default" | "compact"
	// SearchAlign "left" moves the home button and search bar from the
	// middle of the top bar to just after the back and forward arrows.
	SearchAlign string `json:"searchAlign,omitempty"` // "center" | "left"

	// Performance "lite" drops the expensive effects (frosted blur, canvas
	// videos behind headers, card shadows) so slower computers stay smooth;
	// "full" always keeps them; "auto" (the default) goes lite on machines
	// with four cores or less, little memory, or reduced transparency on.
	Performance string `json:"performance,omitempty"` // "auto" | "lite" | "full"

	Shadows        bool `json:"shadows,omitempty"`
	HideScrollbars bool `json:"hideScrollbars,omitempty"`
	ReduceMotion   bool `json:"reduceMotion,omitempty"`
}

var (
	fontName = regexp.MustCompile(`^[\p{L}\p{N} ,'"_.-]{1,120}$`)
	dataURL  = regexp.MustCompile(`^data:image/(png|jpe?g|webp|gif|avif|svg\+xml);base64,[A-Za-z0-9+/=]+$`)
	httpsURL = regexp.MustCompile(`^https://[A-Za-z0-9._~:/?#\[\]@!$&*+,=%-]+$`)
)

func oneOf(field, v string, allowed ...string) error {
	if v == "" {
		return nil
	}
	for _, a := range allowed {
		if v == a {
			return nil
		}
	}
	return fmt.Errorf("layout.%s must be one of %s, not %q", field, strings.Join(allowed, ", "), v)
}

func inRange(field string, v *int, lo, hi int) error {
	if v != nil && (*v < lo || *v > hi) {
		return fmt.Errorf("layout.%s must be between %d and %d", field, lo, hi)
	}
	return nil
}

func (l Layout) validate() error {
	checks := []error{
		oneOf("librarySide", l.LibrarySide, "left", "right"),
		oneOf("playerPosition", l.PlayerPosition, "bottom", "top"),
		oneOf("navPosition", l.NavPosition, "top", "bottom"),
		oneOf("playerInfoSide", l.PlayerInfoSide, "left", "right"),
		oneOf("playerStyle", l.PlayerStyle, "docked", "floating"),
		oneOf("pageLayout", l.PageLayout, "classic", "split"),
		oneOf("libraryFilters", l.LibraryFilters, "chips", "list"),
		oneOf("libraryRows", l.LibraryRows, "default", "compact"),
		oneOf("searchAlign", l.SearchAlign, "center", "left"),
		oneOf("performance", l.Performance, "auto", "lite", "full"),
		inRange("ambientGlow", l.AmbientGlow, 0, 100),
		inRange("panelGap", l.PanelGap, 0, 32),
		inRange("panelRadius", l.PanelRadius, 0, 40),
		inRange("panelBorder", l.PanelBorder, 0, 4),
		inRange("coverRadius", l.CoverRadius, 0, 50),
		inRange("buttonRadius", l.ButtonRadius, 0, 50),
		inRange("playerHeight", l.PlayerHeight, 56, 140),
		inRange("progressHeight", l.ProgressHeight, 2, 12),
		inRange("backgroundBlur", l.BackgroundBlur, 0, 80),
		inRange("backgroundDim", l.BackgroundDim, 0, 90),
		inRange("panelOpacity", l.PanelOpacity, 0, 100),
	}
	for _, err := range checks {
		if err != nil {
			return err
		}
	}
	for field, f := range map[string]string{"font": l.Font, "titleFont": l.TitleFont} {
		if f != "" && !fontName.MatchString(f) {
			return fmt.Errorf("layout.%s %q may only contain font names, commas and quotes", field, f)
		}
	}
	if img := l.BackgroundImage; img != "" && !dataURL.MatchString(img) && !httpsURL.MatchString(img) {
		return fmt.Errorf("layout.backgroundImage must be an embedded image (data:image/…;base64,…) or an https URL")
	}
	return nil
}

// Region selectors. The layout grid has a hashed class, so it is found as the
// parent of #main-view.
const (
	selGrid    = "div:has(> #main-view)"
	selNav     = "#global-nav-bar"
	selPlayer  = "div:has(> [data-testid=now-playing-bar])"
	selLibrary = "#Desktop_LeftSidebar_Id"
	selMain    = "#main-view"
	selRight   = "#Desktop_PanelContainer_Id"
	selPanels  = selLibrary + ", " + selMain + ", " + selRight
	// The grid cell that holds the right panel, and the wrappers inside the
	// panels that repaint the background colour.
	selRightCell   = selGrid + " > div:has(" + selRight + ")"
	selInnerLayers = selLibrary + " :is(div, nav):has([role=grid]), " + selRightCell + " div:has(" + selRight + "), " + selRight + " > div"
	// Only the page's own scroller: nested ones (the playlist action bar has
	// one) must not get the room left for the floating player.
	selViewports = selMain + " .main-view-container__scroll-node > [data-overlayscrollbars-viewport], " + selLibrary + " [data-overlayscrollbars-viewport]"
	// Controls in the top bar that become glass pills.
	selNavControls = "[data-testid=home-button], " + selNav + " form[role=search] input, [data-testid=user-widget-link]"
)

// glass returns the declarations of the frosted material: a dark, mostly
// opaque tint over a soft blur, a faint top edge and a deep shadow. It is
// meant to read as a quiet surface, not a bright sheet of glass.
func glass(c Palette, tint int, radius string) []string {
	return []string{
		fmt.Sprintf("background: linear-gradient(180deg, color-mix(in srgb, %s 4%%, transparent), transparent 60%%), color-mix(in srgb, %s %d%%, transparent)", c.Text, c.Background, tint),
		"backdrop-filter: blur(22px) saturate(140%)",
		"border: 1px solid " + mix(c.Text, 7, "transparent"),
		"box-shadow: inset 0 1px 0 " + mix("#fff", 7, "transparent") + ", 0 18px 48px rgba(0,0,0,.5), 0 2px 8px rgba(0,0,0,.3)",
		"border-radius: " + radius,
	}
}

func px(v int) string { return fmt.Sprintf("%dpx", v) }

// layoutCSS renders hide rules, region colours and layout changes.
func (t Theme) layoutCSS(c Palette) string {
	l := t.Layout
	var b strings.Builder
	rule := func(sel string, decls ...string) {
		fmt.Fprintf(&b, "%s {\n", sel)
		for _, d := range decls {
			fmt.Fprintf(&b, "  %s !important;\n", d)
		}
		b.WriteString("}\n")
	}

	// Spotify paints the frame, top bar and library with a hard-coded black
	// instead of a variable, so colour them explicitly.
	b.WriteString("/* regions */\n")
	hasImage := l.BackgroundImage != ""
	frame := c.Frame
	if hasImage {
		frame = "transparent"
	}
	rule(selGrid+", "+selNav+", "+selPlayer+", body", "background-color: "+frame)
	opacity := 100
	if l.PanelOpacity != nil {
		opacity = *l.PanelOpacity
	} else if hasImage {
		opacity = 80
	}
	libBg, mainBg := c.Library, c.Background
	if opacity < 100 {
		libBg = fmt.Sprintf("color-mix(in srgb, %s %d%%, transparent)", c.Library, opacity)
		mainBg = fmt.Sprintf("color-mix(in srgb, %s %d%%, transparent)", c.Background, opacity)
		rule(selLibrary+", "+selMain+", "+selRightCell, "backdrop-filter: blur(16px)")
		rule(selInnerLayers+", "+selRight, "background-color: transparent")
	}
	rule(selLibrary, "background-color: "+libBg)
	if opacity < 100 {
		rule(selMain+", "+selRightCell, "background-color: "+mainBg)
		rule(selRightCell, "border-radius: 8px", "overflow: hidden")
	}
	rule(":root, [data-testid=root]",
		"--progress-bar-active-fg-color: "+c.Accent,
		"--progress-bar-bg-color: "+mix(c.Text, 30, "transparent"))

	if l.AmbientGlow != nil && *l.AmbientGlow > 0 && !hasImage {
		g := *l.AmbientGlow
		rule(selGrid, fmt.Sprintf("background-image: radial-gradient(70%% 55%% at 0%% 0%%, %s, transparent), radial-gradient(60%% 50%% at 100%% 100%%, %s, transparent)",
			mix(c.Accent, g*35/100, "transparent"), mix(c.Accent, g*20/100, "transparent")))
	}

	if hasImage {
		b.WriteString("\n/* background image */\n")
		rule(selGrid, "position: relative", "isolation: isolate")
		blur, dim := 0, 40
		if l.BackgroundBlur != nil {
			blur = *l.BackgroundBlur
		}
		if l.BackgroundDim != nil {
			dim = *l.BackgroundDim
		}
		decls := []string{
			`content: ""`, "position: absolute", "inset: 0", "z-index: -1", "pointer-events: none",
			fmt.Sprintf(`background: url("%s") center / cover no-repeat`, l.BackgroundImage),
			fmt.Sprintf("filter: blur(%dpx) brightness(%d%%)", blur, 100-dim),
		}
		if blur > 0 {
			decls = append(decls, "transform: scale(1.08)")
		}
		rule(selGrid+"::before", decls...)
		rule(selGrid, "overflow: hidden")
	}

	b.WriteString("\n/* layout */\n")
	if l.LibrarySide == "right" {
		// Mirror the grid's columns, but not the content inside them.
		rule(selGrid, "direction: rtl")
		rule(selGrid+" > *", "direction: ltr")
	}
	if l.PlayerPosition == "top" || l.NavPosition == "bottom" {
		rows := []string{`"top-banner top-banner top-banner" auto`}
		nav := `"global-nav global-nav global-nav" auto`
		player := `"now-playing-bar now-playing-bar now-playing-bar" auto`
		content := `"left-sidebar main-view right-sidebar" 1fr`
		if l.NavPosition != "bottom" {
			rows = append(rows, nav)
		}
		if l.PlayerPosition == "top" {
			rows = append(rows, player, content)
		} else {
			rows = append(rows, content, player)
		}
		if l.NavPosition == "bottom" {
			rows = append(rows, nav)
		}
		rule(selGrid, "grid-template: "+strings.Join(rows, " ")+" / auto 1fr")
		rule(selNav, "grid-area: global-nav")
	}
	if l.PlayerInfoSide == "right" {
		rule("[data-testid=now-playing-bar] > div", "flex-direction: row-reverse")
		rule("[data-testid=now-playing-bar] > div > div:last-child", "justify-content: flex-start")
	}
	if l.PlayerStyle == "floating" {
		b.WriteString("\n/* floating player */\n")
		h := 64
		if l.PlayerHeight != nil {
			h = *l.PlayerHeight
		}
		// The pill shares the main view's grid cell, so it floats centred over
		// the content whatever size the side panels are.
		decls := []string{
			"grid-area: main-view", "align-self: end", "justify-self: center", "position: relative", "z-index: 30",
			"margin-bottom: 18px", "width: calc(100% - 40px)", "max-width: 820px", "contain: inline-size", "transform: none", "left: auto", "bottom: auto", "padding: 0 10px", "border-radius: 22px",
			"background-color: " + mix(c.Surface, 92, "transparent"),
			"box-shadow: 0 12px 36px rgba(0,0,0,.38)",
		}
		if l.Glass {
			decls = append(decls[:len(decls)-2], glass(c, 78, "22px")...)
		}
		rule(selPlayer, decls...)
		// Spotify's full-window Now Playing view (where its lyrics open) slides
		// the library and the main view out of the window, and the pill would
		// stay centred over that hidden cell: centre it in the window instead.
		// Spotify marks the window with these attributes while the view is in.
		cinema := ":is([data-cinema-npv-duringEnter], [data-cinema-npv-postEnter], [data-cinema-npv-preExit]) " + selPlayer
		rule(cinema, "position: fixed", "left: 50%", "bottom: 18px", "margin: 0", "translate: -50% 0", "width: calc(100vw - 40px)")
		// The bottom 12px are kept free for the progress hairline, so it never
		// runs through the cover or the buttons.
		rule("[data-testid=now-playing-bar]", "height: "+px(h), "min-height: 0", "min-width: 0", "background: transparent",
			"box-sizing: border-box", "padding-bottom: 12px")
		cover := px(min(42, h-26))
		rule("[data-testid=now-playing-bar] :is([data-testid=cover-art-container], [data-testid=cover-art-button], [data-testid=cover-art-image])",
			"width: "+cover, "height: "+cover, "min-width: "+cover)
		rule(selViewports, fmt.Sprintf("padding-bottom: %dpx", h+40))
		// Some pages scroll inside a box of their own that ignores that
		// padding, so the end of every page also gets room of its own.
		rule(selMain+" main:not(:has(> .reskin-feed))::after", `content: ""`, "display: block", "flex: none", fmt.Sprintf("height: %dpx", h+40))
		// Inside the pill: transport controls, then the song, then the extras,
		// with the progress bar as a hairline along the bottom edge.
		row := "[data-testid=now-playing-bar] > div"
		rule(row, "position: relative", "gap: 14px", "flex-direction: row", "width: 100%", "min-width: 0")
		rule(row+" > div:nth-child(1)", "order: 2", "flex: 1 1 0", "min-width: 0", "width: auto", "max-width: none", "justify-content: center")
		rule(row+" > div:nth-child(2)", "order: 1", "flex: 0 0 200px", "width: 200px", "min-width: 0", "max-width: none", "align-self: center")
		rule(row+" > div:nth-child(1) > div", "display: flex", "justify-content: center", "min-width: 0", "width: 100%")
		rule("[data-testid=player-controls]", "width: 100%")
		rule("[data-testid=volume-bar]", "flex: 0 0 112px")
		// When the pill gets narrow (a side panel is open) the volume folds down
		// to its icon so the song title keeps its room.
		rule(selPlayer, "container: reskin-player / inline-size")
		b.WriteString("@container reskin-player (max-width: 720px) {\n")
		rule("[data-testid=volume-bar]", "flex: 0 0 32px")
		rule("[data-testid=volume-bar] > div", "display: none")
		shuffle, _ := elementByID("shuffle")
		repeat, _ := elementByID("repeat")
		rule(shuffle.Selector+", "+repeat.Selector, "display: none")
		rule(row+" > div:nth-child(2)", "flex-basis: 124px", "width: 124px")
		b.WriteString("}\n")
		rule(row+" > div:nth-child(3)", "order: 3", "flex: 0 0 auto", "width: auto", "min-width: 0")
		rule("[data-testid=general-controls]", "gap: 4px")
		rule("[data-testid=player-controls]", "position: static")
		// Spotify leaves room under the transport buttons for its progress
		// bar; ours is a hairline along the pill's edge, so that room goes and
		// the buttons sit on the same line as the song and the extras.
		rule("[data-testid=player-controls] > div:first-child", "margin: 0", "padding: 0")
		rule("[data-testid=player-controls] > div:last-child", "position: absolute", "left: 22px", "right: 22px", "bottom: -11px", "height: 12px", "width: auto", "margin: 0")
		rule("[data-testid=now-playing-widget-v2], div:has(> [data-testid=now-playing-widget-v2])", "max-width: 360px", "width: 100%", "min-width: 0")
		rule("[data-testid=now-playing-bar] [data-testid=cover-art-image], [data-testid=now-playing-bar] [data-testid=cover-art-container]", "border-radius: 8px")
		// Long titles fade out instead of being cut mid-letter; only those that
		// really overflow (a script marks them), so short ones show whole.
		rule("[data-testid=now-playing-widget-v2] [data-reskin-clip]",
			"mask-image: linear-gradient(90deg, #000 calc(100% - 28px), transparent)")
	}
	if l.Glass {
		b.WriteString("\n/* liquid glass */\n")
		rule(selNavControls, glass(c, 70, "999px")...)
		rule(selNavControls, "background: "+mix(c.Text, 6, "transparent"), "border-color: transparent", "box-shadow: none")
		// Menus are left as Spotify draws them (only their opening animation
		// changes, in the motion feature): restyling their nested boxes broke
		// submenus and hover.
		rule(selLibrary, "background: "+mix(c.Library, 94, "transparent"),
			"box-shadow: inset -1px 0 0 "+mix(c.Text, 8, "transparent"))
		rule(selLibrary+" :is(div, nav):has([role=grid])", "background-color: transparent")
		// Top bar controls sized to sit inside the bar instead of filling it.
		rule("[data-testid=home-button]", "width: 38px", "height: 38px", "min-height: 0")
		rule(selNav+" form[role=search] input", "height: 38px", "min-height: 0")
		rule(selRightCell, "box-shadow: inset 1px 0 0 "+mix(c.Text, 8, "transparent"))
		// Play buttons: white with a dark icon everywhere (album pages already
		// are), instead of green on some pages and white on others.
		play := ":is([data-testid=action-bar], [data-encore-id=card], [data-testid=entity-header], #main-view header) [data-testid=play-button] > span:first-child:has(> svg, > span > svg)"
		rule(play, "background-color: "+c.Text, "color: #000")
		rule(play+" svg", "fill: #000")
	}
	// Tooltips: one small, solid dark label. Spotify wraps the label in
	// several boxes; the tooltips feature marks the one holding the text
	// (data-reskin-tip) and the wrappers (data-reskin-tipwrap), so only one
	// box is ever drawn. Written for every theme: without the feature
	// nothing carries these attributes.
	b.WriteString("\n/* tooltips */\n")
	rule("[data-reskin-tipwrap]", "background: transparent", "border: 0", "box-shadow: none", "padding: 0", "outline: 0",
		"backdrop-filter: none", "-webkit-backdrop-filter: none")
	rule(":is([data-reskin-tipwrap], [data-reskin-tip])::before, :is([data-reskin-tipwrap], [data-reskin-tip])::after", "display: none")
	rule("[data-reskin-tip]", "display: block", "background: "+mix(c.Surface, 97, "#000"), "border: 1px solid "+mix(c.Text, 10, "transparent"),
		"border-radius: 8px", "backdrop-filter: none", "-webkit-backdrop-filter: none",
		"padding: 5px 9px", "margin: 0", "font-size: 12px", "font-weight: 500", "letter-spacing: .005em", "line-height: 1.3",
		"color: "+c.Text, "max-width: 260px", "box-shadow: 0 6px 18px rgba(0,0,0,.4)",
		"animation: reskin-tip .18s cubic-bezier(.2,.8,.2,1) .12s backwards")
	// scale and translate, not transform: the tooltip may be placed with a
	// transform, which an animation of transform would override.
	b.WriteString("@keyframes reskin-tip { from { opacity: 0; translate: 0 2px; scale: .96; } }\n")
	b.WriteString("@media (prefers-reduced-motion: reduce) { [data-reskin-tip] { animation: none !important; } }\n")
	if l.TypeCues {
		b.WriteString("\n/* item type cues */\n")
		card := func(kind string) string { return `[data-encore-id=card][aria-labelledby*=":` + kind + `:"]` }
		art := " div:has(> div > [data-testid=card-image])"
		radius := "4px"
		if l.CoverRadius != nil {
			radius = px(*l.CoverRadius)
		}
		// Albums: a record peeks out from behind the sleeve and, on hover,
		// slides well out and turns, so you can see it is an album at a glance.
		rule(card("album")+art, "isolation: isolate")
		rule(card("album")+art+"::after", `content: ""`, "position: absolute", "z-index: -1", "top: 4%", "bottom: 4%", "right: 0",
			"aspect-ratio: 1", "border-radius: 50%", "transform: translateX(16%) rotate(0deg)",
			"transition: transform .4s cubic-bezier(.2,.8,.2,1), filter .25s",
			// Label and spindle hole, a light sheen that turns with the record,
			// and grooves light enough to read against a dark page.
			"background: radial-gradient(circle, #0b0b0c 0 2.2%, "+c.Accent+" 2.6% 14%, "+mix(c.Accent, 70, "#000")+" 14.5% 15.5%, #111 16% 17%, transparent 17.5%), "+
				"conic-gradient(from 20deg, transparent 0 8%, rgba(255,255,255,.22) 13%, transparent 20% 52%, rgba(255,255,255,.16) 60%, transparent 68%), "+
				"repeating-radial-gradient(circle, #232327 0 1.2px, #3a3a40 1.2px 2.4px)",
			"box-shadow: 0 0 0 1px rgba(255,255,255,.16), inset 0 0 0 3px #19191c, 0 8px 22px rgba(0,0,0,.55)",
			"filter: brightness(.95)")
		rule(card("album")+":hover"+art+"::after", "transform: translateX(36%) rotate(160deg)", "filter: brightness(1.15)")
		// Playlists: two sheets stacked behind the cover.
		rule(card("playlist")+art, "border-radius: "+radius,
			"box-shadow: 0 -5px 0 -3px "+mix(c.Text, 26, "transparent")+", 0 -10px 0 -6px "+mix(c.Text, 12, "transparent"))
		// Podcasts and audiobooks: soft, rounder squares.
		rule(":is("+card("show")+", "+card("episode")+", "+card("audiobook")+") :is([data-testid=card-image], "+strings.TrimPrefix(art, " ")+")", "border-radius: 18px")
	}
	if l.PanelGap != nil {
		rule("[data-testid=root], "+selGrid, "--panel-gap: "+px(*l.PanelGap))
	}
	if l.PanelRadius != nil {
		rule(selPanels+", "+selRightCell+", "+selInnerLayers, "border-radius: "+px(*l.PanelRadius), "overflow: hidden")
		// Cards inside a panel (the page heroes) round a little less than it.
		rule(":root", "--reskin-panel-radius: "+px(*l.PanelRadius))
	}
	if l.PanelBorder != nil && *l.PanelBorder > 0 {
		rule(selPanels, fmt.Sprintf("box-shadow: inset 0 0 0 %dpx %s", *l.PanelBorder, c.Border))
	}
	if l.Shadows {
		rule(selPanels, "filter: drop-shadow(0 8px 24px rgba(0,0,0,.45))")
	}
	if l.CoverRadius != nil {
		rule(`img:is([data-testid=cover-art-image], [data-testid=card-image], [data-testid=entity-image], [data-testid=shortcut-image]), [data-testid=cover-art-container], [data-testid=cover-art-button]`,
			"border-radius: "+px(*l.CoverRadius))
	}
	if l.ButtonRadius != nil {
		rule("[data-testid=control-button-playpause], [data-testid=play-button], [data-testid=play-button] > span",
			"border-radius: "+px(*l.ButtonRadius))
	}
	if l.PlayerHeight != nil {
		rule(selGrid, "--now-playing-bar-height: "+px(*l.PlayerHeight))
		rule("[data-testid=now-playing-bar]", "height: "+px(*l.PlayerHeight))
	}
	if l.ProgressHeight != nil {
		rule("[data-testid=progress-bar]", "--progress-bar-height: "+px(*l.ProgressHeight))
	}
	if l.Font != "" {
		rule(":root, [data-testid=root], .encore-dark-theme",
			"--encore-body-font-stack: "+l.Font+", var(--fallback-fonts, sans-serif)")
		rule("body, button, input, textarea", "font-family: "+l.Font+", var(--fallback-fonts, sans-serif)")
	}
	if l.TitleFont != "" {
		rule(":root, [data-testid=root], .encore-dark-theme",
			"--encore-title-font-stack: "+l.TitleFont+", var(--fallback-fonts, sans-serif)",
			"--encore-variable-font-stack: "+l.TitleFont+", var(--fallback-fonts, sans-serif)")
	}
	if l.HideScrollbars {
		rule("*", "scrollbar-width: none")
		rule("::-webkit-scrollbar", "display: none")
	}
	if l.ReduceMotion {
		rule("*, *::before, *::after", "transition: none", "animation: none")
	}

	b.WriteString(t.pagesCSS(c))

	if len(t.Hide) > 0 {
		b.WriteString("\n/* hidden elements */\n")
		var sels []string
		for _, id := range t.Hide {
			if e, ok := elementByID(id); ok {
				sels = append(sels, e.Selector)
			}
		}
		if len(sels) > 0 {
			rule(strings.Join(sels, ",\n"), "display: none")
		}
	}
	return b.String()
}

// liteCSS turns off what costs the most to draw: every backdrop blur (the
// floating player, menus and search redraw it each frame you scroll), the
// cover blur behind the player, and the shadows cards animate on hover.
// Surfaces that were see-through glass become nearly solid instead, so text
// stays readable. "auto" scopes it to html[data-reskin-lite], which the
// features script sets on slower machines; "lite" applies it everywhere.
func (t Theme) liteCSS(c Palette) string {
	scope := "html[data-reskin-lite]"
	switch t.Layout.Performance {
	case "full":
		return ""
	case "lite":
		scope = "html"
	}
	var b strings.Builder
	rule := func(sel string, decls ...string) {
		fmt.Fprintf(&b, "%s {\n", sel)
		for _, d := range decls {
			fmt.Fprintf(&b, "  %s !important;\n", d)
		}
		b.WriteString("}\n")
	}
	b.WriteString("\n/* performance: lite */\n")
	rule(scope+" *, "+scope+" *::before, "+scope+" *::after", "backdrop-filter: none", "-webkit-backdrop-filter: none")
	if t.Layout.PlayerStyle == "floating" {
		rule(scope+" "+selPlayer, "background: "+mix(c.Surface, 97, "transparent"))
	}
	if t.Layout.Glass {
		rule(scope+" :is("+selNavControls+")", "background: "+mix(c.Text, 8, c.Frame))
	}
	rule(scope+" [data-encore-id=card]:hover div:has(> div > [data-testid=card-image])", "box-shadow: none")
	rule(scope+" div:has(> [data-testid=now-playing-bar])::before", "filter: blur(20px) brightness(.5)")
	rule(scope+" .reskin-reel::before", "filter: blur(36px) saturate(1.5) brightness(.4)")
	rule(scope+" :is([data-reskin-searchpop], [data-reskin-mute])", "background-color: rgba(20,20,23,.97)")
	return b.String()
}
