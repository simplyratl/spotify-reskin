# spotify-reskin

Change the look of the Spotify desktop client. One small Go binary, no
dependencies, works on macOS, Linux and Windows.

## Install

**macOS and Linux**

```bash
curl -fsSL https://raw.githubusercontent.com/simplyratl/spotify-reskin/main/scripts/install.sh | sh -s -- --apply
```

**Windows** (PowerShell)

```powershell
$env:RESKIN_APPLY = "1"; irm https://raw.githubusercontent.com/simplyratl/spotify-reskin/main/scripts/install.ps1 | iex
```

This downloads the binary for your system from the
[latest release](https://github.com/simplyratl/spotify-reskin/releases/latest),
checks its SHA-256, installs it (`~/.local/bin` or
`%LOCALAPPDATA%\Programs\reskin`) and applies the Glass theme, restarting
Spotify. Leave out `--apply` / `RESKIN_APPLY` to only install. You can also
download a binary from the releases page yourself, or build it:
`go install github.com/simplyratl/spotify-reskin/cmd/reskin@latest`.

```bash
reskin apply -r          # the default Glass theme; -r restarts Spotify
reskin restore -r        # back to the original look
reskin reapply -r        # after a Spotify update
```

## Uninstall

```bash
curl -fsSL https://raw.githubusercontent.com/simplyratl/spotify-reskin/main/scripts/uninstall.sh | sh
```

```powershell
irm https://raw.githubusercontent.com/simplyratl/spotify-reskin/main/scripts/uninstall.ps1 | iex
```

Spotify gets its original look back, reskin's backup and state are deleted,
then the program itself. Themes you made are kept unless you pass `--purge`
(`sh -s -- --purge`, or `$env:RESKIN_PURGE = "1"` on Windows). See
[Removing it](#removing-it) for how this stays safe.

## Slower computers

Glass picks its effects by the computer: on machines with four cores or less,
little memory, or "reduce transparency" switched on, it goes **lite**: no
frosted blur (surfaces turn nearly solid), no canvas videos behind headers,
and no shadows on hover. Its scripts share one observer and back off while
Spotify keeps changing the page, and nothing ticks while Spotify is minimised.
To choose yourself:

```bash
reskin apply --lite -r   # always light (smoothest)
reskin apply --full -r   # always every effect
reskin apply --auto -r   # back to choosing by the computer
```

The choice is remembered by `reskin reapply`. In a theme it is
`"layout": { "performance": "lite" }`, or Performance in the studio.

**Glass**, the default theme, is a calmer, darker Spotify. A short sidebar
replaces the library (Home, Discover, Search, then Pins, Recents, Liked Songs,
Playlists, Albums, Artists, Podcasts and Episodes, with Pins and Playlists
folding out), a **Discover** page shows a few big cards instead of endless
rows, and everything moves gently: pages fade up, cards rise into view, menus
pop open and the player eases between songs. The floating player is a dark,
quiet glass rather than a bright one, the icons are redrawn in one thin
outline set, and the promo banner, filter chips, Browse, What's New, friend
activity, timestamps, miniplayer buttons and the Now Playing view are gone
(the queue still opens). Every part of it can be changed in the studio.

**Noir** keeps Glass's floating player on a near-black, cover-led layout:
album, playlist and podcast pages split into two columns (tracks or episodes
on the left, the cover and a podcast's About on the right), the cover's
colour fading down the page, the library's filters as a menu with icons, the
search bar on the left and tabs on artist pages. Each of these is its own
option (`pageLayout`, `pageTint`, `libraryFilters`, `libraryRows`, `searchAlign`, and the
`artist-tabs` feature), so any theme can use them.

## Features

A theme can also switch on **features**: small scripts, built into reskin, that
change how Spotify works rather than how it looks. `reskin features` lists them:

| Feature | What it does |
|---|---|
| `cover-player` | While music plays, the player takes on the colours of the cover art; it turns back to plain glass when you pause. |
| `artist-tabs` | Adds tabs under an artist's name: Overview, Albums, Singles and EPs, Compilations and Appears on, each opening Spotify's own page. |
| `library-nav` | Replaces the library sidebar with plain links (Home, Discover, Search, Pins, Recents, Liked Songs, Playlists, Albums, Artists, Podcasts, Episodes) and a highlight that slides to the page you're on. Pins and Playlists fold out to show their items. Recents, Playlists, Albums, Artists and Podcasts open as full pages with sorting and a filter. |
| `home-rows` | An **Edit** button on Home opens a small panel listing your rows by name: drag them or use the arrows to reorder, and switch any of them off. Kept on this computer. |
| `home` | A calmer Home: a greeting with **Shuffle my mixes** (your Daily Mixes, Discover Weekly and the like in one shuffled list) and the Edit button; a new music video, when Home has one, as a full-width hero at the top; the shortcuts as **Quick access**, a titled row of six round covers with their name and kind under them; every row the full width with one heading style; and Show all only on the row you point at. |
| `discover` | A **Discover** page in the sidebar: a vertical feed, one pick per screen, like short videos. Spotify's "Made for you" mixes move here from Home; a card plays a song's real canvas video when there is one and otherwise shows its covers, still. **Preview** plays a few seconds of each of the first songs: what was playing pauses, then comes back at the same song and moment (in-page clips where Spotify still offers them, otherwise through Spotify's own player, skipping songs that won't start; a pick with nothing to play says so); **Auto-preview** does it for each pick you stop on. **Tracks** opens Spotify's own feed of track previews for a playlist and brings you back to the same pick when you close it. Built from what Home shows, read whenever Home is open, and from your library. |
| `artist-page` | Calmer artist pages: a shorter, rounded header with the name over a darkened photo and up to three of the artist's popular songs' canvas videos along its right side (an artist with no header photo gets a slanted wall of their covers), and the rows in one order (Popular, Discography, Music videos, Featuring, Fans also like, Appears on, About). Merch and Discovered on go. |
| `playlist-tools` | Calmer playlist and album pages: a rounded header card whose backdrop is the page itself (a slanted wall of its songs' covers, or the cover large and soft, with up to three of its songs' canvas videos on the right), two lines of description at most, one tidy button row without Download, a glass bar with the cover beside the title as you scroll, roomier rows that mark the song playing, and a readable selected row. |
| `motion` | Pages fade up as they open, menus pop open, buttons give under the pointer and the player eases between songs. Off when the system asks for reduced motion. |
| `icons` | Redraws home, previous, next, queue, lyrics and devices in reskin's thin, rounded outline set; the player's save button becomes a heart and the song's buttons keep one fixed place. |
| `queue` | A calmer queue: segmented tabs, quiet headings, compact rounded rows, no promotion cards. |
| `search` | A quiet, rounded search field; the dropdown becomes a dark glass panel with quiet headings and rounded rows; Browse all tiles are darkened and rounded. |
| `tooltips` | One small, solid tooltip label instead of the box-in-a-box Spotify draws. |

Turn them on with `"features": ["cover-player", "home-rows"]` in `theme.json`, or
in the studio's Features tab. Glass has all of them on except `artist-tabs`.

A theme can only name built-in features; it can't carry code of its own, so an
imported theme never runs someone else's script. The script is added as
`reskin/features.js` next to the stylesheet and loaded from the same tag
position; `reskin restore` removes both, with or without a backup. When a
Spotify update changes what a feature relies on, that feature stops doing
anything; Spotify itself keeps working.

### Canvas videos

Spotify's canvas `.mp4` files are H.264, which its built-in browser only decodes
behind DRM. Spotify itself plays a canvas from a manifest fetched by file id,
the same clip cut into clear WebM (VP9) segments. The shared player in
`runtime.js` (`r.canvas`) does the same, through Media Source: that is what the
banners on artist, playlist and album pages and the Discover cards use.

## Theme studio

A local app for designing themes with a live preview: colours, positions, what
to hide, background images, fonts and your own CSS. It can import and export
themes as single `.reskin.json` files and apply them to Spotify. It runs from
a clone of this repository (it needs Go, Node and pnpm):

```bash
git clone https://github.com/simplyratl/spotify-reskin && cd spotify-reskin
make studio        # then open http://127.0.0.1:4321
```

Run it from your own terminal: applying a theme changes Spotify.app, which macOS
only allows for apps listed under Privacy & Security → App Management. The studio
only answers requests from this computer, and only from its own page. Its code is
in [`ui/`](ui/README.md).

## How it works

Spotify's desktop app is a Chromium shell that loads its UI from a zip file,
`Apps/xpui.spa`. Every colour in that UI comes from CSS variables
(`--background-base`, `--text-base`, `--essential-bright-accent`, …) declared
inside `@layer encore`. CSS outside a layer always beats CSS inside one, so one
injected stylesheet reskins the whole client without touching Spotify's own code.

`reskin apply`:

1. finds Spotify (or uses `--spotify <Apps folder>`);
2. backs up the untouched `xpui.spa` to the data folder, the first time and again
   after every Spotify update;
3. builds a new bundle from that backup with `reskin/theme.css` added and linked
   from `index.html`, and swaps it in atomically.

## Removing it

```bash
reskin restore -r              # original look back, keep reskin's data
reskin uninstall -r            # original look back, then delete reskin's backup and state
reskin uninstall --purge -r    # ...and your own themes too
```

Removal is built to be safe:

- **Uses the backup only when it can prove it's the right one.** The backup's
  checksum must match the one saved at apply time, and the current Spotify file
  must be exactly the file reskin wrote.
- **Works without a backup.** If the backup is missing, damaged or out of date,
  or the file was changed by something else, reskin removes exactly what it
  added (one stylesheet and one `<link>` tag) from the current file.
- **Checks before replacing anything.** The restored file is verified as clean
  first, and the swap is atomic, so Spotify never sees a half-written file.
- **Never strands you.** `uninstall` deletes reskin's data only after Spotify is
  confirmed clean. It asks first (`-y` skips the prompt) and deletes only files
  it created. Anything else in the data folder stays.
- Reinstalling Spotify always gives you the original look too.

**Spotify updates replace the bundle**, which removes the theme. Run
`reskin reapply -r` after an update; `reskin status` tells you when it's needed.

## Commands

| Command | What it does |
| --- | --- |
| `reskin status` | Where Spotify is, its version, the applied theme |
| `reskin list` | Built-in and your own themes (`*` marks the applied one) |
| `reskin apply [theme] [-r] [--lite\|--full\|--auto]` | Apply a theme by name or folder path (default: `glass`) |
| `reskin reapply [-r]` | Apply the current theme again, e.g. after an update |
| `reskin restore [-r]` | Restore the original look |
| `reskin uninstall [--purge] [-y] [-r]` | Restore, then delete reskin's data (`--purge`: your themes too) |
| `reskin new <name> [--from <theme>]` | Create your own theme to edit |
| `reskin css <theme>` | Print the stylesheet a theme generates |
| `reskin elements` | List the parts of Spotify a theme can hide |

## Making a theme by hand

```bash
reskin new mytheme --from ember
```

This creates a folder in your data folder (`reskin help` prints the path) with:

- **`theme.json`**: the palette. Only `background`, `text` and `accent` are
  required; hover, pressed, subdued and border shades are derived from them.

  ```json
  {
    "name": "My theme",
    "scheme": "dark",
    "colors": {
      "background": "#0d1021",
      "text": "#e6e8f5",
      "accent": "#8b7cf6",
      "accentText": "#0d1021"
    },
    "variables": { "--text-announcement": "#7cc4ff" },
    "hide": ["home-ads", "friend-activity"],
    "layout": { "librarySide": "right", "panelRadius": 16, "font": "Avenir Next" }
  }
  ```

  `hide` lists parts of Spotify to remove (`reskin elements` prints them all).
  `layout` moves and reshapes things: `librarySide`, `playerPosition`,
  `navPosition`, `playerInfoSide`, `playerStyle` (`docked` or `floating`),
  `glass` (frosted player, search, menus and library), `ambientGlow` (0–100),
  `typeCues` (albums, playlists and podcasts get their own shapes),
  `panelGap`, `panelRadius`, `panelBorder`,
  `coverRadius`, `buttonRadius`, `playerHeight`, `progressHeight`, `font`,
  `titleFont`, `backgroundImage` (an embedded `data:image/…` or https URL),
  `backgroundBlur`, `backgroundDim`, `panelOpacity`, `shadows`,
  `hideScrollbars`, `reduceMotion` and `performance` (`auto`, `lite`, `full`).

  Slots: `background`, `frame`, `library`, `surface`, `highlight`, `press`, `text`, `subtext`,
  `border`, `accent`, `accentHighlight`, `accentPress`, `accentText`,
  `negative`, `warning`, `positive`, `announcement`. Any CSS colour works,
  including `color-mix()`. `variables` sets any Spotify CSS variable directly.

- **`user.css`**: anything else (fonts, radii, hiding elements). The palette is
  available as `--reskin-background`, `--reskin-accent` and so on.

Then `reskin apply mytheme -r`.

## Platforms

| OS | Detected locations | Notes |
| --- | --- | --- |
| macOS | `/Applications/Spotify.app`, `~/Applications/Spotify.app` | If macOS refuses the write, allow your terminal under System Settings → Privacy & Security → App Management. |
| Linux | `/opt/spotify`, `/usr/share/spotify`, `/usr/lib/spotify`, spotify-launcher, Flatpak (system and user) | System-wide installs need write access once: `sudo chmod a+wr <Apps> <Apps>/xpui.spa`. Snap is read-only and not supported. |
| Windows | `%APPDATA%\Spotify` | The Microsoft Store version can't be modified; use the installer from spotify.com. |

Data (backup, state, your themes) lives in the OS config folder:
`~/Library/Application Support/spotify-reskin`, `~/.config/spotify-reskin`, or
`%APPDATA%\spotify-reskin`. Override it with `SPOTIFY_RESKIN_HOME`.

## Development

```bash
make build   # bin/reskin
make test    # vet + tests (they patch a fake bundle, never your real Spotify)
make dist    # binaries for all platforms in dist/
```

Releases are built by GitHub Actions: push a tag (`git tag v0.2.0 && git push
origin v0.2.0`) and `.github/workflows/release.yml` tests, builds every binary,
writes `SHA256SUMS` and publishes the release the install scripts use.

Spotify's own class names are hashed and change with every update, so selectors
use ids and `data-testid` attributes, and never labels (they are translated). They
were mapped against Spotify 1.3.12 in `internal/theme/layout.go`.

Layout: `cmd/reskin` (CLI), `internal/spotify` (finding and restarting Spotify),
`internal/patch` (backup, patch, restore), `internal/theme` (themes and the
built-in ones under `builtin/`).

Modifying the client is something you do to your own install at your own risk.
This project is not affiliated with or endorsed by Spotify.
