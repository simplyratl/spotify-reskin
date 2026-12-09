#!/bin/sh
# Removes reskin from macOS or Linux: puts Spotify's original look back,
# deletes reskin's backup and state, then the program itself.
#
#   curl -fsSL https://raw.githubusercontent.com/simplyratl/spotify-reskin/main/scripts/uninstall.sh | sh
#   ... | sh -s -- --purge      also delete the themes you made
set -eu

PURGE=""
for arg in "$@"; do
	case "$arg" in
	--purge) PURGE="--purge" ;;
	*) echo "unknown option: $arg" >&2; exit 2 ;;
	esac
done

bin="$(command -v reskin 2>/dev/null || true)"
[ -z "$bin" ] && [ -x "${RESKIN_INSTALL_DIR:-$HOME/.local/bin}/reskin" ] && bin="${RESKIN_INSTALL_DIR:-$HOME/.local/bin}/reskin"
if [ -z "$bin" ]; then
	echo "reskin is not installed (not on PATH or in ~/.local/bin)." >&2
	exit 1
fi

# Spotify first: the program is deleted only once Spotify is clean.
"$bin" uninstall -y -r $PURGE
rm -f "$bin"
echo "Removed $bin"
