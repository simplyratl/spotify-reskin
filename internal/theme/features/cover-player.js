// Tints the player with a blur of the current cover while music plays, and
// lets it fall back to plain glass when paused.
r.define("cover-player", (r) => {
  const root = document.documentElement;
  const player = "div:has(> [data-testid=now-playing-bar])";
  r.style(
    "cover-player",
    `${player} { position: relative; isolation: isolate; overflow: hidden; }
${player}::before {
  content: ""; position: absolute; inset: -30px; z-index: -1; pointer-events: none;
  background: var(--reskin-cover, none) center / cover no-repeat;
  filter: blur(48px) saturate(1.15) brightness(.5);
  opacity: 0; transition: opacity .8s ease;
}
html[data-reskin-playing] ${player}::before { opacity: .32; }
@media (prefers-reduced-motion: reduce) { ${player}::before { transition: none; } }`,
  );

  let src = "";
  r.observe(() => {
    const img = document.querySelector("[data-testid=now-playing-bar] [data-testid=cover-art-image]");
    const s = img?.currentSrc || img?.src || "";
    if (s && s !== src && /^https:\/\//.test(s)) {
      src = s;
      root.style.setProperty("--reskin-cover", `url(${r.quote(s)})`);
    }
  });

  // Playing is read from the elapsed time ticking, which works in every
  // language (button labels are translated).
  let last = null;
  let still = 0;
  r.every(700, () => {
    const t = document.querySelector("[data-testid=playback-position]")?.textContent ?? null;
    if (t !== last) {
      last = t;
      still = 0;
      root.setAttribute("data-reskin-playing", "");
    } else if (++still >= 2) {
      root.removeAttribute("data-reskin-playing");
    }
  }, 700);
});
