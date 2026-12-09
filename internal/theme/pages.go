package theme

import (
	"fmt"
	"net/url"
	"sort"
	"strings"
)

// Page-level layout options: split album/playlist/podcast pages, the cover
// tint, the library filters as a menu and the left-aligned search bar.
// Mapped against Spotify 1.3.12.

const (
	// An album, playlist, podcast or episode page. The artist page is left
	// out: its header sits one level deeper and is a hero image, not a cover.
	selPage = "#main-view main > section:has(> [data-testid=entity-header])"
	// The page header's inner row: an empty spacer, the cover, then the title
	// block.
	selPageRow = selPage + " > [data-testid=entity-header] > div:last-child"
	// Playlists wrap the action bar and tracks in one more div.
	selPageWrap = selPage + " > div:has(> div > div > [data-testid=action-bar])"
	selPageBody = selPage + " > div:has(> [data-testid=show-all-episode-list])"
	// The layer that paints the cover colour behind the header, which has no
	// children of its own.
	selPageTint = selPageWrap + " > div:first-child, " + selPage + " > div:nth-child(2):not(:has(*))"

	splitRail = 300 // px, width of the right column
	splitHead = 236 // px, height of the title block

	// Split pages are the ones whose header has a cover. Spotify's own
	// playlists with a photo header (Daily Mix and the like) have only a
	// spacer and the title, and keep the classic layout.
	selSplit     = selPage + ":has(> [data-testid=entity-header] > div:last-child > :nth-child(3))"
	selSplitRow  = selSplit + " > [data-testid=entity-header] > div:last-child"
	selSplitWrap = selSplit + " > div:has(> div > div > [data-testid=action-bar])"
	selSplitBody = selSplit + " > div:has(> [data-testid=show-all-episode-list])"
	selSplitTint = selSplitWrap + " > div:first-child, " + selSplit + " > div:nth-child(2):not(:has(*))"
)

func (t Theme) pagesCSS(c Palette) string {
	l := t.Layout
	var b strings.Builder
	rule := func(sel string, decls ...string) {
		fmt.Fprintf(&b, "%s {\n", sel)
		for _, d := range decls {
			fmt.Fprintf(&b, "  %s !important;\n", d)
		}
		b.WriteString("}\n")
	}

	if l.PageTint {
		b.WriteString("\n/* page tint */\n")
		// The tint layer normally stops just under the action bar.
		rule(selPageTint, "height: 760px")
	}

	if l.PageLayout == "split" {
		b.WriteString("\n/* split pages */\n")
		// Only when the page is wide enough for two columns.
		rule("#main-view main", "container: reskin-page / inline-size")
		b.WriteString("@container reskin-page (min-width: 760px) {\n")
		rule(selSplit, "display: grid", fmt.Sprintf("grid-template-columns: minmax(0, 1fr) %dpx", splitRail),
			"column-gap: 32px", "padding-right: 32px", "align-items: start")
		// Everything goes in the left column, in its normal order; the
		// wrappers are dissolved so their children become grid items.
		rule(selSplit+" > *, "+selSplitWrap+" > *, "+selSplitBody+" > *",
			"grid-column: 1", "grid-row: auto", "min-width: 0")
		rule(selSplitWrap+", "+selSplitBody, "display: contents")
		// Room for the title, which is lifted out of the header below.
		rule(selSplit+"::before", `content: ""`, "display: block", "grid-column: 1", "grid-row: 1",
			fmt.Sprintf("height: %dpx", splitHead))
		// The header becomes the right column, as tall as the page, so the
		// cover inside it can stick while the list scrolls.
		rule(selSplit+" > [data-testid=entity-header]", "grid-column: 2", "grid-row: 1 / span 40",
			"align-self: stretch", "position: static", "display: block", "height: auto", "min-height: 0", "max-height: none",
			"padding: 0", "background: none")
		rule(selSplit+" > [data-testid=entity-header] > div:first-child:not(:last-child), "+selSplitRow+" > div:first-child",
			"display: none")
		rule(selSplitRow, "display: contents")
		rule(selSplitRow+" > :nth-child(2)", "position: sticky", "top: 72px", "margin: 24px 0 24px",
			"width: "+px(splitRail), "height: "+px(splitRail), "z-index: 1", "display: block",
			"box-shadow: 0 18px 50px rgba(0,0,0,.45)")
		rule(selSplitRow+" > :nth-child(2) img", "width: 100%", "height: 100%")
		// The title block sits over the left column's spacer.
		rule(selSplitRow+" > :last-child", "position: absolute", "top: 0", "left: 0",
			fmt.Sprintf("right: %dpx", splitRail+64), fmt.Sprintf("height: %dpx", splitHead),
			"box-sizing: border-box", "padding: 0 0 12px var(--content-spacing, 24px)", "margin: 0",
			"display: flex", "flex-direction: column", "justify-content: flex-end", "z-index: 1")
		rule(selSplit+" div:has(> div > [data-testid=action-bar])", "grid-row: 2")
		// Podcasts: episodes on the left, About under the cover on the right.
		rule(selSplit+":has(> div > [data-testid=show-all-episode-list]) > [data-testid=entity-header]", "grid-row: 1 / span 2")
		rule(selSplitBody+" > [data-testid=show-all-episode-list]", "grid-row: 3")
		rule(selSplitBody+" > div:first-child", "grid-column: 2", "grid-row: 3", "width: auto",
			"margin-top: 0", "position: sticky", "top: 72px")
		rule(selSplit+" [data-testid=entityTitle] h1", "font-size: clamp(24px, 2.3vw, 32px)", "line-height: 1.15")
		// Without Spotify's header backdrop the tint layer starts at the top.
		rule(selSplitTint, "position: absolute", "top: 0", "left: 0", "right: 0", "z-index: -1")
		b.WriteString("}\n")
		// The top bar's compact title used to be hidden behind the header
		// backdrop; hide it until the backdrop fades in on scroll.
		rule(`[data-testid=topbar]:has(> div[style*="opacity: 0;"]) [data-testid=topbar-content] > *`,
			"opacity: 0", "visibility: hidden")
	}

	if l.LibraryFilters == "list" {
		b.WriteString("\n/* library filters as a menu */\n")
		lib := selLibrary + " "
		rule(lib+"div:has(> div > [data-testid=carousel-scroller])", "height: auto", "margin: 4px 0 8px")
		rule(lib+"[data-testid=carousel-scroller]", "overflow: visible", "mask-image: none", "height: auto")
		rule(lib+":is([data-testid=carousel-previous-button], [data-testid=carousel-next-button])", "display: none")
		rule(lib+"[data-testid=carousel-scroller] [role=listbox]", "display: flex", "flex-direction: column", "align-items: stretch", "gap: 2px", "width: 100%")
		rule(lib+"[data-testid=carousel-scroller] :is([role=option], [data-carousel-item], [data-encore-id=chip])", "width: 100%", "margin: 0", "transform: none")
		rule(lib+"[data-testid=carousel-scroller] [data-encore-id=chip]",
			"display: flex", "align-items: center", "gap: 12px", "height: 36px", "padding: 0 10px",
			"border-radius: 8px", "background: transparent", "border: 0", "box-shadow: none",
			"color: "+c.Subtext, "font-size: 14px", "cursor: pointer")
		rule(lib+"[data-testid=carousel-scroller] [data-encore-id=chip] > span",
			"background: transparent", "padding: 0", "color: inherit", "box-shadow: none", "border: 0", "min-height: 0")
		rule(lib+"[data-testid=carousel-scroller] [data-encore-id=chip]:hover", "background: "+mix(c.Text, 7, "transparent"), "color: "+c.Text)
		rule(lib+`[data-testid=carousel-scroller] [data-encore-id=chip][aria-checked="true"]`, "background: "+mix(c.Text, 12, "transparent"), "color: "+c.Text)
		// An icon in front of each filter. Labels are translated, so filters
		// Spotify names in another language get the plain dot.
		rule(lib+"[data-testid=carousel-scroller] [data-encore-id=chip]::before",
			`content: ""`, "flex: 0 0 18px", "height: 18px", "background: currentColor",
			"-webkit-mask: "+icon(iconDot)+" center / contain no-repeat")
		labels := make([]string, 0, len(libraryIcons))
		for label := range libraryIcons {
			labels = append(labels, label)
		}
		sort.Strings(labels)
		for _, label := range labels {
			path := libraryIcons[label]
			rule(fmt.Sprintf(`%s[data-testid=carousel-scroller] [data-encore-id=chip][aria-label=%q]::before`, lib, label),
				"-webkit-mask-image: "+icon(path))
		}
	}

	if l.LibraryRows == "compact" {
		b.WriteString("\n/* compact library rows */\n")
		row := selLibrary + " [data-encore-id=listRow]"
		rule(row, "--box-min-block-size: 0px", "grid-template-rows: 32px", "min-height: 0", "padding: 5px 8px", "gap: 12px", "border-radius: 6px")
		// The cover and the play button laid over it.
		rule(row+" div:has([data-testid=entity-image]), "+row+" div:has(> [role=div] > [data-testid=play-button]), "+row+" [data-testid=entity-image]",
			"width: 32px", "height: 32px", "min-width: 32px", "min-height: 0")
		rule(row+" [data-testid=entity-image]", "border-radius: 4px")
		rule(row+" [data-testid=play-button]", "width: 32px", "height: 32px", "min-width: 0", "min-height: 0", "padding: 0")
		rule(row+" > div:has(> div > [data-encore-id=listRowTitle])", "height: auto", "min-height: 0", "block-size: auto")
		rule(row+" div:has(> [data-encore-id=listRowSubtitle])", "display: none")
		rule(row+" [data-encore-id=listRowTitle]", "font-size: 14px", "font-weight: 400", "line-height: 20px")
		// A hairline between the filters and the list.
		rule(selLibrary+" [data-overlayscrollbars-viewport]:has([role=grid])", "border-top: 1px solid "+mix(c.Text, 8, "transparent"))
	}

	if l.SearchAlign == "left" {
		b.WriteString("\n/* search on the left */\n")
		rule(selNav+" > div:has(> div > [data-testid=home-button])", "justify-content: flex-start", "padding-left: 168px")
	}
	return b.String()
}

// Icon outlines, 24×24, drawn as strokes.
const (
	iconDot       = `<circle cx="12" cy="12" r="3" fill="#000"/>`
	iconPlaylist  = `<path d="M4 6h12M4 11h12M4 16h7M17 14v6M17 14l3-1"/><circle cx="15.5" cy="20" r="1.5"/>`
	iconPodcast   = `<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>`
	iconAlbum     = `<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>`
	iconArtist    = `<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>`
	iconAudiobook = `<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 21H20"/>`
	iconDownload  = `<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>`
	iconFolder    = `<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/>`
	iconPerson    = `<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>`
	iconSpark     = `<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>`
)

var libraryIcons = map[string]string{
	"Playlists":  iconPlaylist,
	"Podcasts":   iconPodcast,
	"Albums":     iconAlbum,
	"Artists":    iconArtist,
	"Audiobooks": iconAudiobook,
	"Downloaded": iconDownload,
	"Folders":    iconFolder,
	"By you":     iconPerson,
	"By Spotify": iconSpark,
}

// icon returns an SVG outline as a CSS url() for use as a mask.
func icon(shape string) string {
	svg := `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">` + shape + `</svg>`
	return `url("data:image/svg+xml,` + strings.ReplaceAll(url.PathEscape(svg), `"`, "%22") + `")`
}
