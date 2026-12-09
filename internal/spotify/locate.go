// Package spotify finds the Spotify desktop client on the current machine and
// controls its process.
package spotify

import (
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime"
	"strings"
)

// EnvAppsDir overrides detection with an explicit path to Spotify's Apps folder.
const EnvAppsDir = "SPOTIFY_RESKIN_APPS"

// Install describes a detected Spotify installation.
type Install struct {
	AppsDir  string // folder that holds xpui.spa
	Version  string // client version, or "unknown"
	Kind     string // e.g. "macOS app", "flatpak", "snap"
	ReadOnly bool   // true when the install cannot be patched in place (snap, MS Store)
}

// SPA is the path to the bundle that contains Spotify's web UI.
func (i Install) SPA() string { return filepath.Join(i.AppsDir, "xpui.spa") }

type candidate struct {
	dir      string
	kind     string
	readOnly bool
}

func candidates() []candidate {
	home, _ := os.UserHomeDir()
	switch runtime.GOOS {
	case "darwin":
		return []candidate{
			{"/Applications/Spotify.app/Contents/Resources/Apps", "macOS app", false},
			{filepath.Join(home, "Applications/Spotify.app/Contents/Resources/Apps"), "macOS app (user)", false},
		}
	case "linux":
		return []candidate{
			{"/opt/spotify/Apps", "package", false},
			{"/usr/share/spotify/Apps", "package", false},
			{"/usr/lib/spotify/Apps", "package", false},
			{"/usr/local/share/spotify/Apps", "package", false},
			{filepath.Join(home, ".local/share/spotify-launcher/install/usr/share/spotify/Apps"), "spotify-launcher", false},
			{"/var/lib/flatpak/app/com.spotify.Client/x86_64/stable/active/files/extra/share/spotify/Apps", "flatpak", false},
			{filepath.Join(home, ".local/share/flatpak/app/com.spotify.Client/x86_64/stable/active/files/extra/share/spotify/Apps"), "flatpak (user)", false},
			{"/snap/spotify/current/usr/share/spotify/Apps", "snap", true},
		}
	case "windows":
		return []candidate{
			{filepath.Join(os.Getenv("APPDATA"), "Spotify", "Apps"), "desktop installer", false},
		}
	}
	return nil
}

// ErrNotFound is returned when no Spotify installation could be located.
var ErrNotFound = errors.New("could not find Spotify; pass --spotify <path to Apps folder> or set " + EnvAppsDir)

// Locate finds Spotify. An explicit appsDir (or the env override) wins over detection.
func Locate(appsDir string) (Install, error) {
	if appsDir == "" {
		appsDir = os.Getenv(EnvAppsDir)
	}
	if appsDir != "" {
		if !exists(filepath.Join(appsDir, "xpui.spa")) {
			return Install{}, fmt.Errorf("no xpui.spa in %s", appsDir)
		}
		return Install{AppsDir: appsDir, Version: version(appsDir), Kind: "custom path"}, nil
	}
	for _, c := range candidates() {
		if exists(filepath.Join(c.dir, "xpui.spa")) {
			return Install{AppsDir: c.dir, Version: version(c.dir), Kind: c.kind, ReadOnly: c.readOnly}, nil
		}
	}
	if runtime.GOOS == "windows" && msStoreInstalled() {
		return Install{}, errors.New("found the Microsoft Store version of Spotify, which cannot be modified; install it from spotify.com/download instead")
	}
	return Install{}, ErrNotFound
}

func exists(p string) bool { _, err := os.Stat(p); return err == nil }

var plistVersion = regexp.MustCompile(`<key>CFBundleShortVersionString</key>\s*<string>([^<]+)</string>`)

func version(appsDir string) string {
	if runtime.GOOS == "darwin" {
		// Apps lives in Spotify.app/Contents/Resources/Apps; Info.plist is in Contents.
		plist := filepath.Join(appsDir, "..", "..", "Info.plist")
		if out, err := exec.Command("plutil", "-extract", "CFBundleShortVersionString", "raw", plist).Output(); err == nil {
			return strings.TrimSpace(string(out))
		}
		b, err := os.ReadFile(plist)
		if err == nil {
			if m := plistVersion.FindSubmatch(b); m != nil {
				return string(m[1])
			}
		}
	}
	return "unknown"
}

func msStoreInstalled() bool {
	matches, _ := filepath.Glob(filepath.Join(os.Getenv("LOCALAPPDATA"), "Packages", "SpotifyAB.SpotifyMusic_*"))
	return len(matches) > 0
}

// PermissionHint explains how to fix a permission error on this platform.
func PermissionHint(in Install) string {
	switch {
	case runtime.GOOS == "darwin":
		return "macOS blocked the write. Open System Settings → Privacy & Security → App Management and allow your terminal app, then try again."
	case runtime.GOOS == "linux" && strings.HasPrefix(in.AppsDir, "/var/lib/flatpak"), runtime.GOOS == "linux" && strings.HasPrefix(in.AppsDir, "/opt"), runtime.GOOS == "linux" && strings.HasPrefix(in.AppsDir, "/usr"):
		return fmt.Sprintf("Spotify is installed system-wide. Give your user write access once:\n  sudo chmod a+wr %q %q", in.AppsDir, in.SPA())
	}
	return "Check that you can write to " + in.AppsDir
}
