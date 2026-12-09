// Artist pages, calmer. The header becomes a rounded hero, shorter than
// Spotify's, the photo darkened towards the bottom so the name and monthly
// listeners read cleanly on it. Up to three of the artist's popular songs'
// canvas videos play along its right side; an artist with no header photo
// gets a slanted wall of their covers behind the name instead of an empty
// grey card. Below, the rows come in one sensible order:
// Popular (with the artist's pick), Discography, Music videos, Featuring,
// Fans also like, Appears on and About, then anything else. Merch and
// "Discovered on" go: they sell or describe rather than play.
r.define("artist-page", (r) => {
  const PAGE = "#main-view [data-testid=artist-page]";
  const HEAD = `${PAGE} [data-testid=entity-header]`;
  r.style("artist-page", `
/* ---- Header: a rounded hero ---- */
${HEAD} {
  --reskin-hero-radius: max(calc(var(--reskin-panel-radius, 16px) - 4px), 6px);
  margin: 12px 12px 0 !important; width: auto !important; max-width: none !important; box-sizing: border-box !important;
  height: clamp(260px, 30vw, 380px) !important; min-height: 0 !important; max-height: none !important;
  border-radius: var(--reskin-hero-radius) !important; overflow: hidden !important; isolation: isolate; position: relative !important;
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.06);
}
${HEAD} [data-testid=background-image] { background-position: center 22% !important; background-size: cover !important; transform: none !important; }
${HEAD}::after {
  content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none;
  background: linear-gradient(180deg, rgba(0,0,0,.05) 30%, rgba(0,0,0,.62));
}
${HEAD} > :last-child { position: relative; z-index: 1; }
/* Room for the banner's video cards on the right. */
${HEAD}:has(> .reskin-banner .deck[data-on]) > :last-child { padding-right: min(380px, 36%) !important; box-sizing: border-box; }
${HEAD}:has(> .reskin-banner) { background: #0c0c0e !important; }
${HEAD} :is(h1, [data-testid=adaptiveEntityTitle] *) {
  font-size: clamp(40px, 5.6vw, 84px) !important; font-weight: 800 !important; letter-spacing: -.04em !important; line-height: 1 !important;
  text-shadow: 0 2px 24px rgba(0,0,0,.35);
}
${HEAD} [data-encore-id=text]:not(:has(h1)) { text-shadow: 0 1px 10px rgba(0,0,0,.4); }
/* The full-width colour behind the page under the header: gone. */
${PAGE} [data-testid=overscroll-background] { display: none !important; }
/* So is the artist's photo Spotify paints behind the whole top of the page
   (it showed in the gap around the hero), and the colour that fades from
   it down past the buttons: the layer right before the action bar. */
[data-reskin-artist-backdrop] { display: none !important; }
${PAGE} div:not(:has(*)):is(:has(+ [data-testid=action-bar]), :has(+ * [data-testid=action-bar])) { display: none !important; }
/* In their place, the light the hero's video casts on the page. */
${PAGE}:has(> .reskin-light) { position: relative !important; isolation: isolate; }
/* Spotify paints the block under the hero (buttons, Popular, the rows) in
   solid page colour, which hid the light; it shows through now. */
${PAGE}:has(> .reskin-light) [data-testid=entity-header] ~ div { background-color: transparent !important; }
${PAGE} [data-testid=action-bar] { padding-block: 18px 10px !important; background: none !important; }
${PAGE} [data-testid=action-bar] button:not([data-testid=play-button]) { opacity: .7; transition: opacity .12s !important; }
${PAGE} [data-testid=action-bar] button:not([data-testid=play-button]):hover { opacity: 1; }

/* ---- Rows, in order ---- */
${PAGE} [data-reskin-artist-rows] { display: flex !important; flex-direction: column !important; }
${PAGE} [data-reskin-artist-rows] > * { order: 50; }
${PAGE} [data-reskin-artist-drop] { display: none !important; }
${PAGE} [data-reskin-artist-rows] > * + * { margin-top: 12px; }
`);

  // Each row's place, by its heading. Rows not listed keep their own order
  // after these.
  const RANK = [
    [/^popular|artist pick/i, 1],
    [/^discography/i, 2],
    [/music videos?|^videos/i, 3],
    [/^featuring/i, 4],
    [/fans also like/i, 5],
    [/^appears on/i, 6],
    [/^about/i, 7],
    [/^artist playlists/i, 8],
  ];
  const DROP = /^(merch|discovered on)/i;
  const titleOf = (row) => {
    const h = row.querySelector("h2, h3, [data-testid=rich-title-row-shelf-header] a, [data-testid=see-all-link]");
    if (h && /^show all$/i.test(h.textContent.trim())) return row.getAttribute("aria-label") || "";
    return (h?.textContent || row.getAttribute("aria-label") || "").trim();
  };

  // The banner, once per artist, when Popular has its songs (or after a
  // short wait).
  let waitFrom = 0;
  const banner = (page) => {
    const head = page.querySelector("[data-testid=entity-header]");
    const path = r.path();
    if (!head || head.querySelector(":scope > .reskin-banner")?.dataset.path === path) return;
    const onPage = r.songsOn(page);
    if (onPage.length < 3 && Date.now() - (waitFrom ||= Date.now()) < 1200) return;
    waitFrom = 0;
    head.querySelector(":scope > .reskin-banner")?.remove();
    page.querySelector(":scope > .reskin-light")?.remove();
    const photo = head.querySelector("[data-testid=background-image]");
    const hasPhoto = !!photo && getComputedStyle(photo).backgroundImage !== "none";
    // The artist's photo, wherever Spotify drew it: what the light shows
    // until the first clip plays.
    const anyPhoto = photo || document.querySelector("#main-view [data-testid=background-image]");
    const photoUrl = (anyPhoto && /url\("?([^")]+)"?\)/.exec(getComputedStyle(anyPhoto).backgroundImage)?.[1]) || "";
    const covers = [...page.querySelectorAll("[data-testid=track-list] img, [data-testid=component-shelf] img[data-testid=card-image]")].map((i) => i.currentSrc || i.src);
    const tracks = onPage.length >= 3 ? onPage : r.songsOf("spotify:artist:" + path.split("/")[2]).then((x) => (x.length ? x : onPage));
    // Over Spotify's colour layers (they would hide it), under the name.
    const node = r.banner({ tracks, covers, cover: photoUrl, wall: !hasPhoto, shade: !hasPhoto, light: true });
    node.dataset.path = path;
    head.insertBefore(node, head.lastElementChild);
    if (node.light) {
      // Behind everything on the page, from the hero's bottom edge down.
      page.prepend(node.light);
      fitLight(page, head);
      lightSize?.disconnect();
      lightSize = new ResizeObserver(() => fitLight(page, head));
      lightSize.observe(head);
    }
  };
  let lightSize = null;
  const fitLight = (page, head) => {
    const light = page.querySelector(":scope > .reskin-light");
    if (!light || !head.isConnected) return void lightSize?.disconnect();
    const box = head.getBoundingClientRect();
    if (!box.height) return; // not laid out yet; the size watcher calls again
    const from = Math.round(box.bottom - page.getBoundingClientRect().top);
    if (from > 0) light.style.setProperty("--reskin-light-from", from + "px");
  };

  // Spotify's photo behind the page (outside the hero, which has its own
  // treatment): marked to hide while an artist is open.
  const hideBackdrop = (on) => {
    for (const el of document.querySelectorAll("[data-testid=overscroll-background], [data-testid=background-image], [data-reskin-artist-backdrop]")) {
      if (el.closest("[data-testid=entity-header], .reskin-banner")) continue;
      const box = el.matches("[data-testid=background-image]") ? el.parentElement : el;
      if (box && box.hasAttribute("data-reskin-artist-backdrop") !== on) box.toggleAttribute("data-reskin-artist-backdrop", on);
    }
  };

  r.observe(() => {
    const page = document.querySelector(PAGE);
    const onArtist = !!page && /^\/artist\/[A-Za-z0-9]+$/.test(r.path());
    hideBackdrop(onArtist);
    if (!onArtist) return;
    banner(page);
    // The box that holds the rows: the parent of the first shelf, or of the
    // Popular track list.
    const first = page.querySelector("[data-testid=component-shelf]") || page.querySelector("[data-testid=track-list]");
    let rows = first?.parentElement;
    // Popular sits a level deeper (next to the artist's pick): climb until
    // the box also holds a shelf.
    while (rows && rows !== page && !rows.querySelector(":scope > [data-testid=component-shelf], :scope > section")) rows = rows.parentElement;
    if (!rows || rows === page) return;
    rows.setAttribute("data-reskin-artist-rows", "");
    for (const row of rows.children) {
      const title = row.querySelector("[data-testid=track-list]") ? "Popular" : titleOf(row);
      const hit = RANK.find(([re]) => re.test(title));
      const rank = String(hit ? hit[1] : 50);
      if (row.style.order !== rank) row.style.order = rank;
      row.toggleAttribute("data-reskin-artist-drop", DROP.test(title));
    }
  });
});
