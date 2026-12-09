package theme

import (
	"embed"
	"encoding/json"
	"fmt"
	"strings"
)

//go:embed features
var featureFS embed.FS

// Feature is a built-in script that changes how Spotify behaves rather than
// how it looks. Themes can only switch features on by id; they cannot carry
// scripts of their own, so an imported theme never runs someone else's code.
type Feature struct {
	ID          string `json:"id"`
	Label       string `json:"label"`
	Description string `json:"description"`
}

// Features is every built-in feature, in display order.
var Features = []Feature{
	{"cover-player", "Player colour from the cover", "While music plays, the player takes on the colours of the cover art; it turns back to plain glass when you pause."},
	{"artist-tabs", "Artist tabs", "Adds tabs under an artist's name: Overview, Albums, Singles and EPs, Compilations and Appears on."},
	{"library-nav", "Library as links", "Replaces the library sidebar with a short list of links (Home, Discover, Search, Pins, Recents, Liked Songs, Playlists, Albums, Artists, Podcasts, Episodes) and a highlight that slides to the page you are on. Pins and Playlists fold out; each part of the library opens as a full page with sorting and a filter. The top bar's Home button goes, since Home is in the sidebar."},
	{"home-rows", "Arrange home rows", "An Edit button on Home opens a panel listing the rows by name: drag or use the arrows to reorder them, and switch any of them off. Kept on this computer."},
	{"home", "Calmer home", "A greeting and Shuffle my mixes at the top of Home, a new music video as a full-width hero, the shortcuts as Quick access, a row of six round covers, every row the full width with one heading style, and Show all only on the row you point at."},
	{"discover", "Discover page", "A vertical feed, one pick per screen, like short videos: video mixes from Home, previews that pause and resume what was playing, and auto-preview. Opens from the sidebar."},
	{"artist-page", "Calmer artist pages", "A shorter, rounded artist header with the name over a darkened photo and the popular songs' canvas videos on its right (a wall of covers when there is no photo), and the rows in one order: Popular, Discography, Music videos, Featuring, Fans also like, Appears on, About. Merch and Discovered on go."},
	{"playlist-tools", "Better playlist pages", "Calmer playlist and album pages: a header card backed by the page's own covers and its songs' canvas videos, two lines of description at most, one tidy button row without Download, a glass bar with the cover as you scroll, roomier rows that mark the song playing and a readable selected row."},
	{"motion", "Motion", "Pages fade up as they open, menus pop open, buttons give under the pointer and the player eases between songs. Nothing animates while you scroll. Off when the system asks for reduced motion."},
	{"icons", "New icons", "Redraws home, previous, next, queue, lyrics and devices in a thin, rounded outline set, makes the player's save button a heart and keeps the song's buttons in one fixed place."},
	{"queue", "Calmer queue", "The queue gets segmented tabs, quiet headings, compact rounded rows and no promotion cards."},
	{"search", "Nicer search", "A quiet, rounded search field, a dark glass dropdown with rounded rows, and Browse all tiles darkened to match the theme."},
	{"tooltips", "Clean tooltips", "One small, solid label instead of the box-in-a-box Spotify draws (the look comes from the theme's glass setting)."},
}

func featureByID(id string) (Feature, bool) {
	for _, f := range Features {
		if f.ID == id {
			return f, true
		}
	}
	return Feature{}, false
}

func validateFeatures(ids []string) error {
	for _, id := range ids {
		if _, ok := featureByID(id); !ok {
			return fmt.Errorf("unknown feature %q; run `reskin features` to see them", id)
		}
	}
	return nil
}

// Script returns the JavaScript for the theme's features, or nil when it has
// none (then no script is added to Spotify at all).
func (t Theme) Script() []byte {
	var ids []string
	var body strings.Builder
	seen := map[string]bool{}
	for _, f := range Features { // registry order, each once
		for _, id := range t.Features {
			if id == f.ID && !seen[id] {
				seen[id] = true
				src, err := featureFS.ReadFile("features/" + id + ".js")
				if err != nil {
					panic("missing built-in feature " + id) // caught by tests
				}
				body.Write(src)
				body.WriteString("\n")
				ids = append(ids, id)
			}
		}
	}
	if len(ids) == 0 {
		return nil
	}
	runtime, _ := featureFS.ReadFile("features/runtime.js")
	enabled, _ := json.Marshal(ids)
	out := strings.Replace(string(runtime), "/*FEATURES*/", body.String(), 1)
	out = strings.Replace(out, "/*ENABLED*/ []", string(enabled), 1)
	perf, _ := json.Marshal(or(t.Layout.Performance, "auto"))
	out = strings.Replace(out, `/*PERF*/ "auto"`, string(perf), 1)
	return []byte(out)
}
