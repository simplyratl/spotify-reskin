// Playlist and album pages, redesigned: the header drops the cover's colour
// and becomes the cover beside a smaller title, a quiet kind label and two
// lines of description at most; the button row is one tidy line (no
// download button),
// and the song list gets more air, rounder rows, a clear "playing now" and a
// readable selected row. The colour bar that follows you down the page is
// darkened to match.
r.define("playlist-tools", (r) => {
  const ease = "cubic-bezier(.2, .8, .2, 1)";
  const PAGE = "#main-view main > section:has(> [data-testid=entity-header]):not([data-testid=artist-page])";
  const HEAD = `${PAGE} > [data-testid=entity-header]`;
  // The line under the title (owner, saves, songs, length): a list whose
  // separators are their own spans.
  const META = `${HEAD} :has(> [data-separator])`;
  r.style(
    "playlist-tools",
    `/* ---- Header: no coloured card, just the cover and the words ---- */
${PAGE} { overflow-x: clip !important; }
/* The same gap above it as beside it, and corners a little tighter than the
   panel around it, so the two curves run parallel. */
${HEAD} {
  --reskin-hero-radius: max(calc(var(--reskin-panel-radius, 16px) - 4px), 6px);
  margin: 12px 12px 0 !important; width: auto !important; max-width: calc(100% - 24px) !important; box-sizing: border-box !important;
  min-height: 0 !important; height: auto !important; padding: 36px 28px 30px !important; background: #0c0c0e !important;
  position: relative !important; border-radius: var(--reskin-hero-radius) !important; overflow: hidden !important; isolation: isolate;
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.06);
}
/* The banner fills the card; the cover and words sit on it. */
${HEAD} > :last-child { position: relative; z-index: 1; }
${HEAD} > [data-reskin-layer] { display: none !important; }
/* A playlist with a header image (Daily Mixes and the like): Spotify draws
   that image and a colour wash outside the header, behind the page, where
   they show as a band around the card. */
[data-reskin-backdrop-off] { display: none !important; }
/* Room for the banner's video cards on the right, and height for them. */
${HEAD}:has(> .reskin-banner) { min-height: clamp(270px, 24vw, 330px) !important; display: flex !important; align-items: center !important; }
${HEAD}:has(> .reskin-banner .deck[data-on]) > :last-child { padding-right: min(380px, 36%) !important; box-sizing: border-box; }
/* The cover's colour behind the header and the gradient that runs on below
   it: gone, so the page reads as one calm surface. */
${PAGE} > div:has(> div > div > [data-testid=action-bar]) > div:first-child,
${PAGE} > div:nth-child(2):not(:has(*)) { display: none !important; }
/* The bar that follows you down the page (play button and title) takes the
   cover's colour at full strength. It becomes glass instead: a trace of that
   colour on the left fading into the dark page, blurred behind, with the
   cover beside the title. */
[data-reskin-mute] {
  background-image: linear-gradient(90deg, rgba(14,14,16,.5), rgba(14,14,16,.86) 55%, rgba(14,14,16,.92)) !important;
  backdrop-filter: blur(20px) saturate(160%); box-shadow: inset 0 -1px 0 rgba(255,255,255,.06);
}
.reskin-bar-cover { width: 34px; height: 34px; border-radius: 7px; object-fit: cover; flex: none; margin: 0 2px 0 10px; box-shadow: 0 4px 14px rgba(0,0,0,.4); }
[data-testid=topbar-content] :is(span, h1, h2)[data-encore-id=text] { font-size: 18px !important; font-weight: 700 !important; letter-spacing: -.015em; }
${HEAD} :is([data-testid=entity-image], img[data-testid=entity-image]) {
  width: clamp(150px, 15vw, 210px) !important; height: clamp(150px, 15vw, 210px) !important; min-width: 0 !important;
  border-radius: max(calc(var(--reskin-hero-radius) - 4px), 4px) !important; box-shadow: 0 18px 44px rgba(0,0,0,.45), 0 0 0 1px rgba(255,255,255,.06) !important;
}
${HEAD} h1 {
  font-size: clamp(30px, 3.4vw, 52px) !important; font-weight: 750 !important; letter-spacing: -.03em !important;
  line-height: 1.05 !important; text-wrap: balance; margin-block: 6px 10px !important;
}
${HEAD} :is(span, div, a)[data-encore-id=text]:not(:has(h1)) { letter-spacing: 0; }
/* Description: two quiet lines at most. */
${HEAD} [data-encore-id=text]:not(:has(h1, a, span)):not(h1) {
  color: var(--reskin-subtext, #8e8e93) !important; font-size: 14px !important; line-height: 1.45 !important;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; max-width: 720px;
}
/* The kind ("Playlist", "Album") as a small label over the title. */
${HEAD} [data-encore-id=text]:has(+ h1, + span h1), ${HEAD} [data-encore-id=text]:has(+ [data-testid=entityTitle]) {
  font-size: 12px !important; font-weight: 600 !important; letter-spacing: .06em !important; text-transform: uppercase; color: var(--reskin-subtext, #8e8e93) !important;
}
/* The line under the title: names and links in white, the rest quiet,
   and no separator dots left over from things that went. */
${HEAD} [data-encore-id=text]:not(:has(h1)):not(h1) { color: var(--reskin-subtext, #8e8e93) !important; }
${HEAD} a, ${HEAD} a [data-encore-id=text] { color: var(--reskin-text, #fff) !important; }
${HEAD} [data-reskin-dot] { display: none !important; }
/* Spotify spaces that line with a column gap and item margins, hides its
   separator spans and paints dots in the gap; one item we hide leaves two.
   All of that goes: one dot, the same space each side, between the items
   that show (marked by tidyDots). */
${META} { column-gap: 0 !important; align-items: center !important; }
${META} > * { margin-inline: 0 !important; }
${META} > *::before { content: none !important; }
${META} > [data-separator] { display: none !important; }
${META} > [data-reskin-sep]::before {
  content: "•" !important; position: static !important; display: inline-block !important; inset: auto !important;
  margin: 0 8px !important; color: var(--reskin-subtext, #8e8e93) !important; font-weight: 400 !important;
}
/* The "about recommendations" note and other text-only buttons go. */
${HEAD} a[href*="support.spotify"],
${HEAD} button:not([data-testid]):not(:has(svg, img, h1, [data-testid])) { display: none !important; }

/* ---- Button row: one tidy line ---- */
${PAGE} [data-testid=action-bar] { padding-block: 12px 14px !important; background: none !important; }
${PAGE} [data-testid=action-bar] :is(button[aria-label^="Download"], [data-testid=download-button]) { display: none !important; }
${PAGE} [data-testid=action-bar] [data-testid=play-button] { transform: scale(.9); transition: transform .15s ${ease} !important; }
${PAGE} [data-testid=action-bar] [data-testid=play-button]:hover { transform: scale(.96); }
${PAGE} [data-testid=action-bar] button:not([data-testid=play-button]) {
  opacity: .62; transition: opacity .12s, transform .12s ${ease} !important;
}
${PAGE} [data-testid=action-bar] button:not([data-testid=play-button]):hover { opacity: 1; }

/* Suggestion chips as small, quiet pills. */
${PAGE} [data-encore-id=chip] {
  height: 30px !important; min-height: 0 !important; padding: 0 13px !important; border-radius: 999px !important; border: 0 !important;
  font-size: 13px !important; font-weight: 500 !important; box-shadow: none !important;
  background: rgba(255,255,255,.06) !important; color: var(--reskin-subtext, #a1a1a8) !important; transition: background-color .12s, color .12s !important;
}
${PAGE} [data-encore-id=chip] > span { background: none !important; padding: 0 !important; min-height: 0 !important; box-shadow: none !important; color: inherit !important; }
${PAGE} [data-encore-id=chip]:hover { background: rgba(255,255,255,.12) !important; color: var(--reskin-text, #fff) !important; }
${PAGE} [data-encore-id=chip][aria-checked=true], ${PAGE} [data-encore-id=chip][aria-pressed=true] { background: var(--reskin-text, #fff) !important; color: #000 !important; }

/* ---- Song list: more air, quiet header, clear playing row ---- */
${PAGE} [role=grid] [role=row][aria-rowindex="1"] {
  font-size: 11px !important; text-transform: uppercase; letter-spacing: .08em; color: var(--reskin-subtext, #8e8e93) !important;
}
${PAGE} [role=grid] [role=row][aria-rowindex="1"] > div { border-bottom-color: rgba(255,255,255,.06) !important; }
${PAGE} [data-testid=tracklist-row] { border-radius: 12px !important; position: relative; }
${PAGE} [data-testid=tracklist-row] img { border-radius: 7px !important; }
${PAGE} [data-testid=tracklist-row] [aria-colindex="1"] { font-variant-numeric: tabular-nums; color: var(--reskin-subtext, #8e8e93); }
${PAGE} [data-testid=tracklist-row] [aria-colindex]:not([aria-colindex="1"]):not([aria-colindex="2"]) { color: var(--reskin-subtext, #8e8e93); }
${PAGE} [data-testid=tracklist-row][data-reskin-now] {
  background: color-mix(in srgb, var(--reskin-accent, #1ed760) 9%, transparent) !important;
  box-shadow: inset 2px 0 0 var(--reskin-accent, #1ed760);
}

/* A clicked (selected) row: a clear, readable tint instead of light grey. */
${PAGE} [role=row][aria-selected=true] [data-testid=tracklist-row],
${PAGE} [data-testid=tracklist-row][aria-selected=true] {
  background: color-mix(in srgb, var(--reskin-accent, #1ed760) 16%, rgba(255,255,255,.04)) !important;
}
${PAGE} [role=row][aria-selected=true] [data-testid=tracklist-row] :is(a, span, div),
${PAGE} [data-testid=tracklist-row][aria-selected=true] :is(a, span, div) { color: var(--reskin-text, #fff); }`,
  );

  const player = () => r.service("PlayerAPI");
  const idOf = (uri) => (uri || "").split(":").pop();

  // Colour bars at the top of the page (outside the header, which has its
  // own treatment), marked so the stylesheet can darken them.
  const muteBars = () => {
    for (const el of document.querySelectorAll('#main-view [style*="background-color"]:not([data-reskin-mute])')) {
      if (el.closest(HEAD) || el.closest("[data-encore-id=card]") || el.closest(".reskin-banner")) continue;
      const box = el.getBoundingClientRect();
      if (box.height && box.height < 140 && box.top < 160) el.setAttribute("data-reskin-mute", "");
    }
  };

  // The playing song's row. Rows come and go as you scroll, so this runs
  // again after every change.
  const markPlaying = () => {
    const st = player()?.getState?.() ?? player()?._state;
    const now = idOf(st?.item?.uri);
    for (const row of document.querySelectorAll(`${PAGE} [data-testid=tracklist-row]`)) {
      const track = row.querySelector('a[href^="/track/"]')?.getAttribute("href")?.split("/")[2];
      const playing = !!now && track === now;
      if (playing !== row.hasAttribute("data-reskin-now")) row.toggleAttribute("data-reskin-now", playing);
    }
  };

  // The banner: the page's own songs (their videos) and covers, made once
  // per page, when its first rows are there (or after a short wait).
  let waitFrom = 0;
  const banner = () => {
    const head = document.querySelector(HEAD);
    const path = r.path();
    if (!head || !/^\/(playlist|album)\//.test(path)) return;
    if (head.querySelector(":scope > .reskin-banner")?.dataset.path === path) return;
    // Spotify's colour layers behind the header (everything but its last
    // child, the cover and words) give way to the banner.
    for (const c of head.children) if (c !== head.lastElementChild && !c.classList.contains("reskin-banner")) c.setAttribute("data-reskin-layer", "");
    const page = document.querySelector(PAGE);
    const onPage = page ? r.songsOn(page) : [];
    if (onPage.length < 4 && Date.now() - (waitFrom ||= Date.now()) < 1200) return;
    waitFrom = 0;
    head.querySelector(":scope > .reskin-banner")?.remove();
    // Rows on screen first; Spotify's list of the page's songs when they
    // give too few (album rows carry no song links).
    const [, type, id] = path.split("/");
    const tracks = onPage.length >= 4 ? onPage : r.songsOf(`spotify:${type}:${id}`).then((x) => (x.length ? x : onPage));
    const covers = [...document.querySelectorAll(`${PAGE} [data-testid=tracklist-row] img`)].map((i) => i.currentSrc || i.src);
    const cover = head.querySelector("img[data-testid=entity-image], [data-testid=entity-image] img, img")?.src || "";
    const node = r.banner({ tracks, covers, cover });
    node.dataset.path = path;
    head.prepend(node);
  };

  // Spotify's header image for this page, drawn behind the page (outside
  // the header, so the stylesheet can't reach it by place): marked to hide.
  const hideBackdrop = () => {
    for (const el of document.querySelectorAll("[data-testid=overscroll-background], [data-testid=background-image]")) {
      if (el.closest("[data-testid=entity-header], .reskin-banner")) continue;
      const box = el.matches("[data-testid=background-image]") ? el.parentElement : el;
      if (box && !box.hasAttribute("data-reskin-backdrop-off")) box.setAttribute("data-reskin-backdrop-off", "");
    }
  };

  // Separator dots whose neighbour went (or that start or end the line) go
  // too. The header's words are read in order, as you see them.
  const tidyDots = () => {
    const head = document.querySelector(HEAD);
    if (!head) return;
    for (const d of head.querySelectorAll("[data-reskin-dot]")) d.removeAttribute("data-reskin-dot");
    const words = [];
    const walk = document.createTreeWalker(head, NodeFilter.SHOW_TEXT);
    for (let t = walk.nextNode(); t; t = walk.nextNode()) {
      const text = t.textContent.trim();
      if (text && t.parentElement.getClientRects().length && !t.parentElement.closest(".reskin-banner")) words.push({ t, dot: /^[•·]$/.test(text) });
    }
    let prev = null;
    words.forEach((w, i) => {
      if (!w.dot) return void (prev = w);
      const next = words.slice(i + 1).find((x) => !x.dot);
      if (!prev || prev.dot || !next) {
        const box = w.t.parentElement;
        if (box.textContent.trim() === w.t.textContent.trim() && box !== head) box.setAttribute("data-reskin-dot", "");
        return;
      }
      prev = w;
    });
    // The meta line: a dot before every item that shows, but the first.
    // Groups that hold separators of their own are read through.
    const shows = (el) => !el.hasAttribute("data-invisible") && !!el.getClientRects().length &&!!(el.textContent.trim() || el.querySelector("img, svg"));
    const items = (list) => [...list.children].flatMap((c) =>
      c.matches("[data-separator]") ? [] : c.matches(":has(> [data-separator])") ? items(c) : shows(c) ? [c] : []);
    for (const list of head.querySelectorAll(":has(> [data-separator])")) {
      if (list.parentElement.closest(":has(> [data-separator])")) continue;
      const want = new Set(items(list).slice(1));
      for (const el of list.querySelectorAll("[data-reskin-sep]")) if (!want.has(el)) el.removeAttribute("data-reskin-sep");
      for (const el of want) if (!el.hasAttribute("data-reskin-sep")) el.setAttribute("data-reskin-sep", "");
    }
  };

  // The cover beside the title in the bar that follows you down.
  const barCover = () => {
    const content = document.querySelector("#main-view [data-testid=topbar-content]");
    if (!content) return;
    const src = document.querySelector(`${HEAD} img`)?.src || document.querySelector("#main-view [data-testid=entity-header] img")?.src || "";
    let img = content.querySelector(".reskin-bar-cover");
    if (!src) return img?.remove();
    if (!img) {
      img = r.el("img", { class: "reskin-bar-cover", alt: "" });
      const play = [...content.children].find((c) => c.querySelector("[data-testid=play-button]"));
      play ? play.after(img) : content.prepend(img);
    }
    if (img.getAttribute("src") !== src) img.src = src;
  };

  r.observe(() => {
    muteBars();
    barCover();
    if (document.querySelector(PAGE)) {
      markPlaying();
      hideBackdrop();
      banner();
      tidyDots();
    } else {
      // Other pages (an artist's photo) keep theirs.
      for (const el of document.querySelectorAll("[data-reskin-backdrop-off]")) el.removeAttribute("data-reskin-backdrop-off");
    }
  });
  r.every(1500, () => document.querySelector(PAGE) && markPlaying());
});
