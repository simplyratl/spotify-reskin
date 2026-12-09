// A calmer Home. It opens with a short header (a greeting, Shuffle my mixes
// and, with home-rows, the Edit button). A new music video, when Home has
// one, becomes a full-width hero right under it. Spotify's shortcut grid
// becomes "Quick access": six round covers with their name and kind under
// them. Every row gets the whole width and one kind of heading ("Made For"
// and the name read as one title), and "Show all" appears only on the row
// you point at.
r.define("home", (r) => {
  const { el } = r;
  const HOME = "[data-testid=home-page]";
  const SHELF = "[data-testid=component-shelf]";
  r.style("home", `
${HOME} [data-reskin-rows] > * { grid-column: 1 / -1 !important; }

/* Spotify's shortcut grid is read, then hidden: Quick access shows it. */
${HOME} [data-reskin-orig] { display: none !important; }
#reskin-jump { order: -1; grid-column: 1 / -1; padding: 8px 0 12px; }
#reskin-jump h2 { margin: 0 0 16px; font-size: 22px; font-weight: 650; letter-spacing: -.015em; line-height: 1.2; color: var(--reskin-text, #fff); }
#reskin-jump .strip { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 20px; }
@media (max-width: 1100px) { #reskin-jump .strip { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
#reskin-jump .item {
  display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; cursor: pointer; outline: none;
  padding: 10px 8px 12px; border-radius: 16px; transition: background-color .25s;
}
#reskin-jump .item:hover, #reskin-jump .item:focus-visible { background: color-mix(in srgb, var(--reskin-text, #fff) 5%, transparent); }
#reskin-jump .item:focus-visible { box-shadow: 0 0 0 2px var(--reskin-accent, #1ed760); }
#reskin-jump .art { position: relative; width: 100%; max-width: 168px; aspect-ratio: 1; margin-bottom: 10px; }
#reskin-jump .art img {
  width: 100%; height: 100%; object-fit: cover; border-radius: 50%; display: block; background: color-mix(in srgb, var(--reskin-text, #fff) 6%, transparent);
  box-shadow: 0 10px 26px rgba(0,0,0,.35); transition: transform .4s cubic-bezier(.2,.8,.2,1), box-shadow .4s;
}
#reskin-jump .item:hover .art img { transform: scale(1.035); box-shadow: 0 16px 34px rgba(0,0,0,.45); }
#reskin-jump .play {
  position: absolute; right: 4%; bottom: 4%; width: 44px; height: 44px; border-radius: 50%; border: 0; display: grid; place-items: center; cursor: pointer;
  color: #000; background: var(--reskin-accent, #1ed760); box-shadow: 0 8px 20px rgba(0,0,0,.4);
  opacity: 0; transform: translateY(6px) scale(.9); transition: opacity .2s, transform .3s cubic-bezier(.2,.8,.2,1);
}
#reskin-jump .item:hover .play, #reskin-jump .play:focus-visible { opacity: 1; transform: none; }
#reskin-jump .play:hover { transform: scale(1.06); }
#reskin-jump .play svg { margin-left: 2px; }
#reskin-jump .item b {
  max-width: 100%; font-size: 14px; font-weight: 600; line-height: 1.3; color: var(--reskin-text, #fff);
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
#reskin-jump .item span { font-size: 12.5px; line-height: 1.3; color: var(--reskin-subtext, #8e8e93); }
@media (prefers-reduced-motion: reduce) { #reskin-jump * { transition: none !important; } }

/* The hero: a new music video, full width and tall, its title over it. */
${HOME} [data-reskin-hero] { order: -2 !important; }
${HOME} [data-reskin-hero] [data-reskin-fill] { width: 100% !important; max-width: none !important; flex: 1 1 auto !important; }
${HOME} [data-reskin-hero] :is([data-reskin-media], [data-reskin-fill] > video) {
  width: 100% !important; max-width: none !important; height: clamp(280px, 36vw, 480px) !important; aspect-ratio: auto !important;
  object-fit: cover !important; border-radius: 20px !important; display: block;
}
${HOME} [data-reskin-hero-stage] { position: relative !important; }
${HOME} [data-reskin-hero-stage]::after {
  content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 55%; z-index: 1; pointer-events: none; border-radius: 0 0 20px 20px;
  background: linear-gradient(180deg, transparent, rgba(0,0,0,.72));
}
${HOME} [data-reskin-hero-head] { position: absolute !important; left: 28px; right: 28px; bottom: 26px; z-index: 2; margin: 0 !important; }
${HOME} [data-reskin-hero-head] :is(h1, h2, h3, a, span, p) { color: #fff !important; text-shadow: 0 1px 12px rgba(0,0,0,.45); }
${HOME} [data-reskin-hero-head] :is(h1, h2, h3) { font-size: clamp(28px, 3.2vw, 44px) !important; line-height: 1.12 !important; letter-spacing: -.025em; }

/* One heading style: a kicker like "Made For" reads as part of the title. */
${HOME} [data-reskin-head] { display: flex !important; flex-direction: row !important; flex-wrap: wrap; align-items: baseline !important; align-content: center; align-self: center !important; column-gap: .28em; }
${HOME} :is([data-reskin-kicker], [data-reskin-title]), ${HOME} :is([data-reskin-kicker], [data-reskin-title]) * {
  font-size: 22px !important; font-weight: 650 !important; letter-spacing: -.015em; line-height: 1.2 !important;
  color: var(--reskin-text, #fff) !important; margin: 0 !important; padding: 0 !important;
}

/* "Show all" waits until you point at its row. */
${HOME} [data-reskin-more] { align-self: center !important; opacity: 0; transition: opacity .2s; color: var(--reskin-subtext, #8e8e93) !important; font-size: 13px !important; font-weight: 500 !important; }
${HOME} ${SHELF}:hover [data-reskin-more], ${HOME} [data-reskin-more]:focus-visible { opacity: 1; }

#reskin-home-head {
  order: -3; grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between; gap: 16px;
  padding: 20px 0 4px; box-sizing: border-box; width: 100%;
}
#reskin-home-head h1 { margin: 0; font-size: 28px; font-weight: 700; letter-spacing: -.025em; color: var(--reskin-text, #fff); }
#reskin-home-head .tools { display: flex; align-items: center; gap: 6px; }
#reskin-home-head button {
  -webkit-app-region: no-drag; display: flex; align-items: center; gap: 7px; height: 32px; padding: 0 14px; border: 0; border-radius: 999px; cursor: pointer;
  font: 600 13px/1 var(--encore-body-font-stack, sans-serif); color: var(--reskin-text, #fff);
  background: color-mix(in srgb, var(--reskin-text, #fff) 8%, transparent); transition: background-color .2s;
}
#reskin-home-head button:hover { background: color-mix(in srgb, var(--reskin-text, #fff) 15%, transparent); }
#reskin-home-head button:focus-visible { outline: 2px solid var(--reskin-accent, #1ed760); outline-offset: 2px; }
#reskin-home-head button[data-busy] { opacity: .5; pointer-events: none; }
#reskin-home-head .quiet { background: none; color: var(--reskin-subtext, #8e8e93); }
#reskin-home-head .quiet:hover, #reskin-home-head .quiet[aria-expanded=true] { color: var(--reskin-text, #fff); }
`);

  const greeting = () => {
    const h = new Date().getHours();
    return h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  };

  // ---- Shuffle my mixes -------------------------------------------------
  // Spotify's own mixes (their playlist ids start with 37i9dQZ): from Home
  // as it is now, and from what Discover kept of it.
  const MIX = /spotify:playlist:(37i9dQZ[A-Za-z0-9]+)/;
  const mixes = (home) => {
    const out = new Set();
    for (const a of home.querySelectorAll('a[href^="/playlist/37i9dQZ"]')) out.add("spotify:playlist:" + a.getAttribute("href").split("/")[2]);
    for (const c of home.querySelectorAll("[aria-labelledby*='spotify:playlist:37i9dQZ'], [data-uri^='spotify:playlist:37i9dQZ']")) {
      const m = (c.getAttribute("data-uri") || c.getAttribute("aria-labelledby")).match(MIX);
      if (m) out.add("spotify:playlist:" + m[1]);
    }
    for (const s of r.load("discover-home", { shelves: [] }).shelves || []) for (const i of s.items || []) if (MIX.test(i.uri)) out.add(i.uri);
    for (const v of r.load("discover-videos", [])) if (MIX.test(v.uri || "")) out.add(v.uri);
    return [...out];
  };
  const shuffled = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  async function shuffleMixes(button) {
    const api = r.service("PlayerAPI");
    const lists = r.service("PlaylistAPI");
    const home = document.querySelector(HOME);
    if (!api || !lists || !home) return;
    button.setAttribute("data-busy", "");
    try {
      const uris = mixes(home).slice(0, 12);
      const all = await Promise.all(uris.map((u) => lists.getContents(u, { offset: 0, limit: 50 }).catch(() => null)));
      const seen = new Set();
      const tracks = shuffled(all.flatMap((res) => res?.items || []).map((t) => t?.uri).filter((u) => u?.startsWith("spotify:track:") && !seen.has(u) && seen.add(u))).slice(0, 100);
      if (!tracks.length) return;
      const items = tracks.map((uri) => ({ uri, uid: null, type: "track", provider: null }));
      // One list made of all of them, the way Spotify plays its own
      // recommendations; failing that, the first mix with this list in it.
      for (const uri of ["spotify:internal:reskin:mixes", uris[0]]) {
        try {
          await api.play({ uri, pages: [{ items }] }, { featureIdentifier: "home" }, { skipTo: { index: 0 } });
          return;
        } catch (e) {
          console.warn("[reskin] shuffle mixes", uri, e);
        }
      }
    } finally {
      button.removeAttribute("data-busy");
    }
  }

  // ---- Quick access --------------------------------------------------------
  // Spotify's shortcut tiles, read each time they change: the picture (as
  // big as Spotify offers), the name, the page it opens and its own play
  // button, which ours presses.
  const KINDS = { playlist: "Playlist", album: "Album", artist: "Artist", show: "Podcast", episode: "Episode", collection: "Your library", audiobook: "Audiobook" };
  const bigger = (img) => {
    const set = (img.getAttribute("srcset") || "").split(",").map((x) => x.trim().split(/\s+/)[0]).filter(Boolean);
    const url = set[set.length - 1] || img.currentSrc || img.src || "";
    // Spotify's small picture sizes, swapped for the 300px ones.
    return url.replace("ab67616d00004851", "ab67616d00001e02").replace("ab6761610000f178", "ab67616100005174").replace(/(mosaic\.scdn\.co)\/\d+\//, "$1/300/");
  };
  const readTiles = (grid) => [...grid.children].slice(0, 6).map((t) => {
    const img = t.querySelector("img");
    const a = t.querySelector("a[href]");
    const texts = [...t.querySelectorAll("*")].filter((e) => !e.children.length && e.textContent.trim() && !e.closest("button")).map((e) => e.textContent.trim());
    const href = a?.getAttribute("href") || "";
    return { tile: t, img: img ? bigger(img) : "", name: texts[0] || a?.textContent.trim() || "", href, kind: KINDS[href.split("/")[1]] || "" };
  }).filter((x) => x.name);
  const jump = (home, rows) => {
    const backs = [...home.querySelectorAll("[data-testid=shortcut-background]")];
    let section = document.getElementById("reskin-jump");
    if (backs.length < 2) return section?.remove();
    let a = backs[0];
    while (a.parentElement && !a.parentElement.contains(backs[1])) a = a.parentElement;
    const grid = a.parentElement;
    if (!grid) return;
    // Hide Spotify's own: the box in the rows that holds the grid.
    let orig = grid;
    while (orig.parentElement && orig.parentElement !== rows) orig = orig.parentElement;
    if (orig.parentElement === rows) orig.setAttribute("data-reskin-orig", "");
    const tiles = readTiles(grid);
    const sig = JSON.stringify(tiles.map(({ tile, ...x }) => x));
    if (!section) section = el("section", { id: "reskin-jump", "aria-label": "Quick access" }, el("h2", {}, "Quick access"), el("div", { class: "strip" }));
    if (section.parentElement !== rows) rows.prepend(section);
    section._tiles = tiles;
    if (section.dataset.sig === sig) return;
    section.dataset.sig = sig;
    section.querySelector(".strip").replaceChildren(...tiles.map((x, i) => {
      const live = () => section._tiles[i]?.tile;
      const open = () => (x.href ? r.navigate(x.href) : (live()?.querySelector("a, [role=button]") || live())?.click());
      const play = el("button", { type: "button", class: "play", "aria-label": "Play " + x.name, html: r.icon("play", 20), on: { click: (e) => {
        e.stopPropagation();
        const own = live()?.querySelector("button[data-testid=play-button]") || live()?.querySelector("button[aria-label^=Play]");
        if (own) own.click();
        else if (x.href) r.play("spotify:" + x.href.slice(1).split("/").join(":"), "home");
      } } });
      return el("div", { class: "item", role: "link", tabindex: "0", "aria-label": x.name, on: {
        click: open,
        keydown: (e) => e.key === "Enter" && e.target === e.currentTarget && open(),
      } }, el("div", { class: "art" }, el("img", { src: x.img, alt: "", loading: "lazy" }), play), el("b", {}, x.name), x.kind ? el("span", {}, x.kind) : null);
    }));
  };

  // The hero: the row whose one big picture or video is a new music video
  // (or anything else Spotify shows that way). Its media fills the width;
  // its title, when it sits beside the media, moves onto it.
  const hero = (home, rows) => {
    if (rows.querySelector(":scope > [data-reskin-hero]")) return;
    for (const row of rows.children) {
      if (/^reskin-/.test(row.id) || row.hasAttribute("data-reskin-moved") || row.querySelector("[data-testid=shortcut-background]")) continue;
      const big = [...row.querySelectorAll("video, img")].filter((m) => m.getBoundingClientRect().width > 480);
      if (big.length !== 1 || !/music video|new release|premiere/i.test(row.textContent)) continue;
      const media = big[0];
      // The media's own box: the outermost one that holds nothing else.
      let box = media;
      while (box.parentElement !== row && box.parentElement.querySelectorAll("img, video").length === 1 && !box.parentElement.textContent.trim()) box = box.parentElement;
      row.setAttribute("data-reskin-hero", "");
      media.setAttribute("data-reskin-media", "");
      for (let e = media.parentElement; e && e !== row; e = e.parentElement) e.setAttribute("data-reskin-fill", "");
      // The stage: the first box that holds the media's box and the title.
      for (let stage = box.parentElement; stage && stage !== rows; stage = stage.parentElement) {
        const head = [...stage.children].find((c) => c !== box && !c.contains(box) && /\S/.test(c.textContent) && c.querySelector("h1, h2, h3, a"));
        if (!head) continue;
        stage.setAttribute("data-reskin-hero-stage", "");
        head.setAttribute("data-reskin-hero-head", "");
        break;
      }
      return;
    }
  };

  const headings = (home) => {
    for (const shelf of home.querySelectorAll(SHELF)) {
      // "Show all" and the row's title can both be links to its section.
      for (const a of shelf.querySelectorAll("a[href^='/section/']:not([data-reskin-more], [data-reskin-title])")) {
        a.setAttribute(/^show all$/i.test(a.textContent.trim()) ? "data-reskin-more" : "data-reskin-title", "");
      }
      if (shelf.querySelector("[data-reskin-kicker]")) continue;
      const title = shelf.querySelector("h2, [data-reskin-title]");
      if (!title) continue;
      for (let at = title, depth = 0; at && at !== shelf && depth < 3; at = at.parentElement, depth++) {
        const before = at.previousElementSibling;
        const text = before?.textContent?.trim() || "";
        if (before && text && text.length < 30 && !before.querySelector("a[href^='/section/'], img, button")) {
          before.setAttribute("data-reskin-kicker", "");
          at.parentElement.setAttribute("data-reskin-head", "");
          break;
        }
      }
    }
  };
  const header = (home) => {
    const first = home.querySelector(SHELF);
    const rows = first?.parentElement || home;
    rows.setAttribute("data-reskin-rows", "");
    hero(home, rows);
    jump(home, rows);
    let head = document.getElementById("reskin-home-head");
    if (!head) {
      const shuffle = el("button", { type: "button", class: "shuffle", title: "Your mixes, shuffled into one list", on: { click: (e) => shuffleMixes(e.currentTarget) } },
        el("span", { html: r.icon("dice", 16) }), "Shuffle my mixes");
      head = el("div", { id: "reskin-home-head" }, el("h1"), el("div", { class: "tools" }, shuffle));
    }
    if (head.parentElement !== rows || rows.firstElementChild !== head) rows.prepend(head);
    const h1 = head.querySelector("h1");
    if (h1.textContent !== greeting()) h1.textContent = greeting();
    const shuffle = head.querySelector(".shuffle");
    // Which mixes Home has changes rarely: looked at every few seconds.
    if (Date.now() - (shuffle._at || 0) > 3000) {
      shuffle._at = Date.now();
      shuffle.hidden = mixes(home).length < 2;
    }
  };

  r.observe(() => {
    const home = document.querySelector(HOME);
    if (!home) return;
    header(home);
    headings(home);
  });
});
