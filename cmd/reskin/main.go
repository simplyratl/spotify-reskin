// Command reskin changes the look of the Spotify desktop client.
package main

import (
	"bufio"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"runtime"
	"strings"

	"github.com/simplyratl/spotify-reskin/internal/patch"
	"github.com/simplyratl/spotify-reskin/internal/spotify"
	"github.com/simplyratl/spotify-reskin/internal/theme"
)

var version = "dev"

const usage = `reskin — change the look of the Spotify desktop client

Usage:
  reskin status                  show where Spotify is and what is applied
  reskin list                    list available themes
  reskin apply [theme] [-r]      apply a theme (name or path; default: glass)
  reskin reapply [-r]            apply the current theme again (after a Spotify update)
  reskin restore [-r]            put Spotify's original look back
  reskin uninstall [--purge] [-y] restore Spotify and delete everything reskin stored
  reskin new <name> [--from t]   create your own theme to edit
  reskin css <theme>             print the stylesheet a theme produces
  reskin script <theme>          print the features script a theme adds (empty without features)
  reskin elements                list the parts of Spotify a theme can hide
  reskin features                list the behaviour changes a theme can switch on
  reskin version

Flags:
  -r, --restart        restart Spotify afterwards
  -y, --yes            don't ask for confirmation
  --purge              with uninstall: also delete your own themes
  --json               machine-readable output (list, status, elements, features)
  --spotify <dir>      path to Spotify's Apps folder (skips detection)
  --lite, --full       with apply: always use the light effects (smoother on
                       slower computers) or always the full ones; --auto goes
                       back to choosing by the computer. Remembered by reapply.

Your themes live in: %s
`

func main() {
	if err := run(os.Args[1:]); err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		os.Exit(1)
	}
}

func configDir() string {
	if d := os.Getenv("SPOTIFY_RESKIN_HOME"); d != "" {
		return d
	}
	base, err := os.UserConfigDir()
	if err != nil {
		base = "."
	}
	return filepath.Join(base, "spotify-reskin")
}

type opts struct {
	restart    bool
	yes, purge bool
	json       bool
	spotifyDir string
	from       string
	perf       string
	args       []string
}

func parse(name string, args []string) (opts, error) {
	var o opts
	fs := flag.NewFlagSet(name, flag.ContinueOnError)
	fs.SetOutput(io.Discard)
	fs.BoolVar(&o.restart, "r", false, "")
	fs.BoolVar(&o.restart, "restart", false, "")
	fs.StringVar(&o.spotifyDir, "spotify", "", "")
	fs.BoolVar(&o.yes, "y", false, "")
	fs.BoolVar(&o.yes, "yes", false, "")
	fs.BoolVar(&o.purge, "purge", false, "")
	fs.BoolVar(&o.json, "json", false, "")
	fs.StringVar(&o.from, "from", theme.Default, "")
	for _, p := range []string{"auto", "lite", "full"} {
		fs.BoolFunc(p, "", func(string) error { o.perf = p; return nil })
	}
	// Allow flags before or after positional arguments.
	var pos []string
	for len(args) > 0 {
		if err := fs.Parse(args); err != nil {
			return o, err
		}
		args = fs.Args()
		if len(args) > 0 {
			pos = append(pos, args[0])
			args = args[1:]
		}
	}
	o.args = pos
	return o, nil
}

func run(args []string) error {
	cfg := configDir()
	if len(args) == 0 || args[0] == "help" || args[0] == "-h" || args[0] == "--help" {
		fmt.Printf(usage, theme.UserDir(cfg))
		return nil
	}
	cmd := args[0]
	o, err := parse(cmd, args[1:])
	if err != nil {
		return err
	}
	store := patch.Store{Dir: cfg}

	switch cmd {
	case "version":
		fmt.Println("reskin", version)
		return nil

	case "list":
		themes, err := theme.List(cfg)
		if err != nil {
			return err
		}
		st, _, _ := store.LoadState()
		if o.json {
			type item struct {
				ID      string `json:"id"`
				Builtin bool   `json:"builtin"`
				Dir     string `json:"dir,omitempty"`
				Applied bool   `json:"applied"`
				UserCSS string `json:"userCss"`
				theme.Theme
			}
			items := []item{}
			for _, t := range themes {
				items = append(items, item{t.ID, t.Builtin, t.Dir, t.ID == st.Theme, t.UserCSS, t})
			}
			return printJSON(items)
		}
		for _, t := range themes {
			mark, where := "  ", "built-in"
			if t.ID == st.Theme {
				mark = "* "
			}
			if !t.Builtin {
				where = "yours"
			}
			fmt.Printf("%s%-12s %-9s %s\n", mark, t.ID, where, t.Description)
		}
		return nil

	case "css":
		if len(o.args) != 1 {
			return errors.New("usage: reskin css <theme>")
		}
		t, err := theme.Find(cfg, o.args[0])
		if err != nil {
			return err
		}
		fmt.Print(t.CSS())
		return nil

	case "script":
		if len(o.args) != 1 {
			return errors.New("usage: reskin script <theme>")
		}
		t, err := theme.Find(cfg, o.args[0])
		if err != nil {
			return err
		}
		os.Stdout.Write(t.Script())
		return nil

	case "new":
		if len(o.args) != 1 {
			return errors.New("usage: reskin new <name> [--from <theme>]")
		}
		base, err := theme.Find(cfg, o.from)
		if err != nil {
			return err
		}
		dir, err := theme.Scaffold(cfg, o.args[0], base)
		if err != nil {
			return err
		}
		fmt.Printf("Created %s\nEdit theme.json and user.css there, then run: reskin apply %s -r\n", dir, o.args[0])
		return nil

	case "elements":
		if o.json {
			return printJSON(theme.Elements)
		}
		group := ""
		for _, e := range theme.Elements {
			if e.Group != group {
				group = e.Group
				fmt.Printf("\n%s\n", group)
			}
			fmt.Printf("  %-20s %s\n", e.ID, e.Label)
		}
		return nil

	case "features":
		if o.json {
			return printJSON(theme.Features)
		}
		for _, f := range theme.Features {
			fmt.Printf("  %-14s %s\n  %-14s %s\n\n", f.ID, f.Label, "", f.Description)
		}
		return nil

	case "status":
		return status(store, o)

	case "apply", "reapply":
		in, err := locate(o)
		if err != nil {
			return err
		}
		ref := ""
		if cmd == "apply" {
			switch len(o.args) {
			case 0:
				ref = theme.Default
			case 1:
				ref = o.args[0]
			default:
				return errors.New("usage: reskin apply [theme]")
			}
		} else {
			st, ok, err := store.LoadState()
			if err != nil {
				return err
			}
			if !ok {
				return errors.New("no theme has been applied yet; use `reskin apply <theme>`")
			}
			ref = st.Theme
		}
		t, err := theme.Find(cfg, ref)
		if err != nil {
			return err
		}
		if err := performance(cfg, o.perf, &t); err != nil {
			return err
		}
		if err := store.Apply(in.SPA(), t.ID, in.Version, []byte(t.CSS()), t.Script()); err != nil {
			return explain(in, err)
		}
		fmt.Printf("Applied %q to Spotify %s.\n", t.Name, in.Version)
		return finish(in, o)

	case "restore":
		in, err := locate(o)
		if err != nil {
			return err
		}
		changed, err := restore(store, in)
		if err != nil || !changed {
			return err
		}
		return finish(in, o)

	case "uninstall":
		return uninstall(store, o)
	}
	return fmt.Errorf("unknown command %q; run `reskin help`", cmd)
}

// restore brings back the original look and reports how.
func restore(store patch.Store, in spotify.Install) (bool, error) {
	method, err := store.Restore(in.SPA())
	if err != nil {
		return false, explain(in, err)
	}
	switch method {
	case patch.NothingToDo:
		fmt.Println("Spotify already has its original look.")
		return false, nil
	case patch.StrippedPatch:
		fmt.Println("Restored Spotify's original look (no usable backup, so the theme was removed from the current files).")
	default:
		fmt.Println("Restored Spotify's original look from the backup.")
	}
	return true, nil
}

func uninstall(store patch.Store, o opts) error {
	in, locErr := spotify.Locate(o.spotifyDir)
	themes := theme.UserDir(store.Dir)

	fmt.Println("This will:")
	if locErr == nil {
		fmt.Printf("  - restore Spotify's original look in %s\n", in.AppsDir)
	} else {
		fmt.Printf("  - skip Spotify (%v)\n", locErr)
	}
	fmt.Printf("  - delete reskin's backup and state in %s\n", store.Dir)
	if o.purge {
		fmt.Printf("  - delete your own themes in %s\n", themes)
	} else if _, err := os.Stat(themes); err == nil {
		fmt.Printf("  - keep your own themes in %s (add --purge to delete them)\n", themes)
	}
	if !o.yes && !confirm("Continue?") {
		fmt.Println("Cancelled; nothing was changed.")
		return nil
	}

	if locErr == nil {
		// Never delete the backup unless Spotify is confirmed clean.
		if _, err := restore(store, in); err != nil {
			return fmt.Errorf("%w\nreskin's data was kept so you can try again", err)
		}
		if patched, err := patch.IsPatched(in.SPA()); err != nil || patched {
			return errors.New("Spotify still looks modified; reskin's data was kept so you can try again")
		}
	}
	removed, err := store.Remove(o.purge)
	for _, p := range removed {
		fmt.Println("Deleted", p)
	}
	if err != nil {
		return err
	}
	exe, _ := os.Executable()
	fmt.Printf("\nreskin is uninstalled. To remove the program itself, delete:\n  %s\n", exe)
	if locErr == nil {
		return finish(in, o)
	}
	return nil
}

func confirm(q string) bool {
	fmt.Printf("%s [y/N] ", q)
	line, _ := bufio.NewReader(os.Stdin).ReadString('\n')
	a := strings.ToLower(strings.TrimSpace(line))
	return a == "y" || a == "yes"
}

func locate(o opts) (spotify.Install, error) {
	in, err := spotify.Locate(o.spotifyDir)
	if err != nil {
		return in, err
	}
	if in.ReadOnly {
		return in, fmt.Errorf("Spotify was found at %s (%s), which is read-only and cannot be modified; install the flatpak or the official package instead", in.AppsDir, in.Kind)
	}
	return in, nil
}

func explain(in spotify.Install, err error) error {
	if errors.Is(err, fs.ErrPermission) {
		return fmt.Errorf("%w\n\n%s", err, spotify.PermissionHint(in))
	}
	if runtime.GOOS == "windows" {
		return fmt.Errorf("%w\n\nIf Spotify is open, close it and try again", err)
	}
	return err
}

func finish(in spotify.Install, o opts) error {
	if o.restart {
		fmt.Println("Restarting Spotify…")
		return spotify.Restart(in)
	}
	fmt.Println("Restart Spotify to see the change (or pass -r next time).")
	return nil
}

func printJSON(v any) error {
	enc := json.NewEncoder(os.Stdout)
	enc.SetIndent("", "  ")
	return enc.Encode(v)
}

func status(store patch.Store, o opts) error {
	in, err := spotify.Locate(o.spotifyDir)
	if o.json {
		type out struct {
			Found    bool         `json:"found"`
			Error    string       `json:"error,omitempty"`
			Version  string       `json:"version,omitempty"`
			Kind     string       `json:"kind,omitempty"`
			AppsDir  string       `json:"appsDir,omitempty"`
			ReadOnly bool         `json:"readOnly"`
			Patched  bool         `json:"patched"`
			State    *patch.State `json:"state,omitempty"`
			DataDir  string       `json:"dataDir"`
			ThemeDir string       `json:"themeDir"`
		}
		r := out{DataDir: store.Dir, ThemeDir: theme.UserDir(store.Dir)}
		if err != nil {
			r.Error = err.Error()
			return printJSON(r)
		}
		r.Found, r.Version, r.Kind, r.AppsDir, r.ReadOnly = true, in.Version, in.Kind, in.AppsDir, in.ReadOnly
		r.Patched, _ = patch.IsPatched(in.SPA())
		if st, ok, _ := store.LoadState(); ok {
			r.State = &st
		}
		return printJSON(r)
	}
	if err != nil {
		return err
	}
	fmt.Printf("Spotify:   %s (%s)\n", in.Version, in.Kind)
	fmt.Printf("Location:  %s\n", in.AppsDir)
	if in.ReadOnly {
		fmt.Println("           read-only install, cannot be modified")
	}
	patched, err := patch.IsPatched(in.SPA())
	if err != nil {
		return err
	}
	st, ok, err := store.LoadState()
	if err != nil {
		return err
	}
	switch {
	case patched && ok:
		fmt.Printf("Theme:     %s (applied %s)\n", st.Theme, st.AppliedAt.Format("2006-01-02 15:04"))
	case patched:
		fmt.Println("Theme:     modified, but no record of which theme")
	case ok:
		fmt.Printf("Theme:     none — Spotify updated and removed %q. Run `reskin reapply`.\n", st.Theme)
	default:
		fmt.Println("Theme:     none (original look)")
	}
	fmt.Printf("Data:      %s\n", strings.TrimSpace(store.Dir))
	return nil
}

// performance applies the --lite/--full/--auto choice to the theme. A choice
// is saved in the data folder, so reapply (after a Spotify update) keeps it;
// --auto removes it and the theme's own setting counts again.
func performance(cfg, flag string, t *theme.Theme) error {
	path := filepath.Join(cfg, "performance")
	switch flag {
	case "auto":
		if err := os.Remove(path); err != nil && !errors.Is(err, os.ErrNotExist) {
			return err
		}
	case "lite", "full":
		if err := os.MkdirAll(cfg, 0o755); err != nil {
			return err
		}
		if err := os.WriteFile(path, []byte(flag+"\n"), 0o644); err != nil {
			return err
		}
	}
	if b, err := os.ReadFile(path); err == nil {
		if v := strings.TrimSpace(string(b)); v == "lite" || v == "full" {
			t.Layout.Performance = v
			fmt.Printf("Effects: %s\n", v)
		}
	}
	return nil
}
