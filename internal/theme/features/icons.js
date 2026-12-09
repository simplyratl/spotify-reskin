// Redraws Spotify's busiest icons in reskin's own thin, rounded outline set:
// home, previous and next, the queue, lyrics and devices; the player's
// save button becomes a heart (filled once the song is saved), and the
// song's buttons sit at the right end of its space instead of trailing the
// title, so they stay put from song to song. Our icon is added
// next to Spotify's, which is only hidden, so the button keeps working and
// Spotify's icon comes back if an update moves things around.
r.define("icons", (r) => {
  const swaps = [
    ["[data-testid=home-button]", "home", 22],
    ["[data-testid=control-button-skip-back]", "prev", 18],
    ["[data-testid=control-button-skip-forward]", "next", 18],
    ["[data-testid=control-button-queue]", "queue", 18],
    ["[data-testid=lyrics-button]", "lyrics", 18],
    ["[data-testid=now-playing-bar] button:has(+ [data-testid=volume-bar])", "devices", 18],
    ["[data-testid=now-playing-widget-v2] [data-reskin-like]", "liked", 18],
  ];
  r.style(
    "icons",
    swaps.map(([sel]) => `${sel}:has(> .reskin-icon, > * > .reskin-icon) svg:not(.reskin-icon) { display: none !important; }`).join("\n") +
      `
.reskin-icon { display: block; flex: 0 0 auto; pointer-events: none; }
[data-reskin-like][data-reskin-saved] { color: var(--reskin-accent, #1ed760) !important; }
[data-reskin-like][data-reskin-saved] .reskin-icon path { fill: currentColor; }
[data-testid=now-playing-widget-v2] [data-reskin-grow] { flex: 1 1 auto !important; min-width: 0 !important; }
[data-testid=now-playing-widget-v2] [data-reskin-push] { margin-left: auto !important; flex: none !important; }`,
  );
  // Whether the song playing is in Liked Songs, asked of Spotify's library
  // when the song changes and after the button is pressed.
  let saved = null; // { uri, on }
  const checkSaved = async (force) => {
    const api = r.service("PlayerAPI");
    const st = api?.getState?.() ?? api?._state;
    const uri = st?.item?.uri;
    if (!uri || (!force && saved?.uri === uri)) return;
    saved = { uri, on: saved?.uri === uri ? saved.on : false };
    try {
      const res = await r.service("LibraryAPI")?.contains?.(uri);
      if (saved.uri !== uri) return;
      saved.on = Array.isArray(res) ? !!res[0] : !!res;
      document.querySelector("[data-reskin-like]")?.toggleAttribute("data-reskin-saved", saved.on);
    } catch {}
  };
  r.every(1500, () => checkSaved(false));
  document.addEventListener("click", (e) => {
    if (e.target.closest?.("[data-reskin-like]")) [500, 1500].forEach((ms) => setTimeout(() => checkSaved(true), ms));
  }, true);

  // The song's buttons in the player.
  const markPlayer = () => {
    const widget = document.querySelector("[data-testid=now-playing-widget-v2]");
    const link = widget?.querySelector("[data-testid=context-item-link]");
    if (!link) return;
    const own = [...widget.querySelectorAll("button")].filter((b) => !b.contains(link) && !b.closest("[data-testid=cover-art-button], [data-testid=cover-art-container]") && !b.matches("[data-testid=cover-art-button]"));
    if (!own.length) return;
    // The save button is the last one; the one before it in mixes (with
    // aria-checked) is "hide song", which keeps its own icon.
    const like = own[own.length - 1];
    if (!like.hasAttribute("data-reskin-like")) {
      for (const b of widget.querySelectorAll("[data-reskin-like]")) {
        b.removeAttribute("data-reskin-like");
        b.removeAttribute("data-reskin-saved");
        b.querySelector(".reskin-icon")?.remove();
      }
      like.setAttribute("data-reskin-like", "");
      saved = null;
    }
    like.toggleAttribute("data-reskin-saved", !!saved?.on);
    // The song's buttons: pushed to the right end; the title takes the rest.
    let push = own[0];
    while (push.parentElement && !push.parentElement.contains(link)) push = push.parentElement;
    let grow = link;
    while (grow.parentElement && grow.parentElement !== push.parentElement) grow = grow.parentElement;
    if (push.parentElement === widget.parentElement) return; // not inside the widget
    if (!push.hasAttribute("data-reskin-push")) push.setAttribute("data-reskin-push", "");
    // The title grows, and so does every box between the buttons and the
    // widget, or there is no room to push the buttons into.
    const growing = [grow];
    for (let n = push.parentElement; n && n !== widget && widget.contains(n); n = n.parentElement) growing.push(n);
    for (const n of growing) if (n !== push && !n.hasAttribute("data-reskin-grow")) n.setAttribute("data-reskin-grow", "");
  };

  r.observe(() => {
    markPlayer();
    for (const [sel, name, size] of swaps) {
      for (const btn of document.querySelectorAll(sel)) {
        if (btn.querySelector(".reskin-icon")) continue;
        const own = btn.querySelector("svg");
        if (!own) continue;
        // Same place as Spotify's icon, so it inherits the same colour and
        // the button's hover and active states.
        const tmp = document.createElement("div");
        tmp.innerHTML = r.icon(name, size);
        const svg = tmp.firstChild;
        svg.classList.add("reskin-icon");
        own.parentElement.appendChild(svg);
      }
    }
  });
});
