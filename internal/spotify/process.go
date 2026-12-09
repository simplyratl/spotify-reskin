package spotify

import (
	"os/exec"
	"path/filepath"
	"runtime"
	"time"
)

// Restart quits Spotify if it is running and launches it again, so a new
// theme takes effect.
func Restart(in Install) error {
	switch runtime.GOOS {
	case "darwin":
		_ = exec.Command("osascript", "-e", `quit app "Spotify"`).Run()
		waitGone("Spotify")
		app := filepath.Clean(filepath.Join(in.AppsDir, "..", "..", ".."))
		return exec.Command("open", app).Run()
	case "linux":
		_ = exec.Command("pkill", "-x", "spotify").Run()
		waitGone("spotify")
		var cmd *exec.Cmd
		if in.Kind == "flatpak" || in.Kind == "flatpak (user)" {
			cmd = exec.Command("flatpak", "run", "com.spotify.Client")
		} else {
			cmd = exec.Command("spotify")
		}
		return startDetached(cmd)
	case "windows":
		_ = exec.Command("taskkill", "/IM", "Spotify.exe", "/F").Run()
		time.Sleep(time.Second)
		return startDetached(exec.Command(filepath.Join(filepath.Dir(in.AppsDir), "Spotify.exe")))
	}
	return nil
}

func waitGone(name string) {
	for i := 0; i < 50; i++ {
		if exec.Command("pgrep", "-x", name).Run() != nil {
			return
		}
		time.Sleep(100 * time.Millisecond)
	}
}

func startDetached(cmd *exec.Cmd) error {
	cmd.Stdout, cmd.Stderr, cmd.Stdin = nil, nil, nil
	if err := cmd.Start(); err != nil {
		return err
	}
	return cmd.Process.Release()
}
