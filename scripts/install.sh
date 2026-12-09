#!/bin/sh
# Installs reskin on macOS or Linux from the latest GitHub release.
#
#   curl -fsSL https://raw.githubusercontent.com/simplyratl/spotify-reskin/main/scripts/install.sh | sh
#   ... | sh -s -- --apply      also apply the Glass theme and restart Spotify
#
# Environment: RESKIN_INSTALL_DIR (default ~/.local/bin), RESKIN_VERSION
# (a tag such as v0.1.0; default the latest release).
set -eu

REPO="simplyratl/spotify-reskin"
DIR="${RESKIN_INSTALL_DIR:-$HOME/.local/bin}"
APPLY=0
for arg in "$@"; do
	case "$arg" in
	--apply) APPLY=1 ;;
	*) echo "unknown option: $arg" >&2; exit 2 ;;
	esac
done

case "$(uname -s)" in
Darwin) os=darwin ;;
Linux) os=linux ;;
*) echo "reskin: unsupported system $(uname -s); on Windows use install.ps1" >&2; exit 1 ;;
esac
case "$(uname -m)" in
x86_64 | amd64) arch=amd64 ;;
arm64 | aarch64) arch=arm64 ;;
*) echo "reskin: unsupported processor $(uname -m)" >&2; exit 1 ;;
esac

if [ -n "${RESKIN_VERSION:-}" ]; then
	base="https://github.com/$REPO/releases/download/$RESKIN_VERSION"
else
	base="https://github.com/$REPO/releases/latest/download"
fi
asset="reskin-$os-$arch"

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

echo "Downloading $asset..."
curl -fsSL "$base/$asset" -o "$tmp/$asset"
curl -fsSL "$base/SHA256SUMS" -o "$tmp/SHA256SUMS"

want="$(grep " $asset\$" "$tmp/SHA256SUMS" | cut -d' ' -f1)"
if command -v sha256sum >/dev/null 2>&1; then
	got="$(sha256sum "$tmp/$asset" | cut -d' ' -f1)"
else
	got="$(shasum -a 256 "$tmp/$asset" | cut -d' ' -f1)"
fi
if [ -z "$want" ] || [ "$want" != "$got" ]; then
	echo "reskin: checksum mismatch for $asset, not installing" >&2
	exit 1
fi

mkdir -p "$DIR"
chmod +x "$tmp/$asset"
mv "$tmp/$asset" "$DIR/reskin"
echo "Installed reskin to $DIR/reskin"

case ":$PATH:" in
*":$DIR:"*) ;;
*)
	echo
	echo "$DIR is not on your PATH. Add it with:"
	echo "  echo 'export PATH=\"$DIR:\$PATH\"' >> ~/.$(basename "${SHELL:-sh}")rc"
	;;
esac

if [ "$APPLY" = 1 ]; then
	echo
	"$DIR/reskin" apply -r
else
	echo
	echo "Next: reskin apply -r      (the Glass theme; -r restarts Spotify)"
	echo "Undo: reskin restore -r    (Spotify's original look)"
fi
