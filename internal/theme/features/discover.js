// Discover, at /reskin/discover: one pick per screen, in a vertical feed
// you scroll like short videos. Each pick fills the view with its own colour,
// a big cover (a fan of covers for a mix) and a few actions on the side:
// play, preview, save and, for playlists, their track feed. Scroll, swipe or use the arrow keys to move
// one at a time. Preview plays short clips of a few songs from the pick
// without touching your queue: whatever was playing pauses and picks up again
// when the preview ends. With Auto-preview on, each pick previews as it comes
// into view. Spotify's "Made for you" mixes with video move here from Home
// and play their video in the card.
// The picks come from what Home shows (read whenever Home is open, and kept
// on this computer) and your library, so it needs no access of its own.
r.define("discover", (r) => {
  const PATH = "/reskin/discover";
  const { el } = r;
  const ease = "cubic-bezier(.2, .8, .2, 1)";
  const CSS = `.reskin-feed {
  position: relative; height: var(--feed-h, 100vh); overflow-y: auto; scroll-snap-type: y mandatory; scrollbar-width: none;
  overscroll-behavior: contain; color: #fff; font-family: var(--encore-body-font-stack, sans-serif); outline: none;
}
.reskin-feed::-webkit-scrollbar { display: none; }
#main-view main:has(> .reskin-feed) > :not(.reskin-feed) { display: none !important; }
/* The video mixes row is read on Home but shown in Discover: it is kept on
   the page (so its videos still load) but out of sight and out of the way. */
[data-testid=home-page] [data-reskin-moved] {
  position: fixed !important; top: 0 !important; left: 0 !important; width: 960px !important; max-height: 70vh !important;
  overflow: hidden !important; opacity: 0 !important; pointer-events: none !important; z-index: -1 !important; margin: 0 !important;
}
.main-view-container__scroll-node > [data-overlayscrollbars-viewport]:has(.reskin-feed) { padding-bottom: 0 !important; overflow: hidden !important; }

.reskin-reel {
  --art: none; position: relative; isolation: isolate; overflow: hidden; height: 100%; scroll-snap-align: start; scroll-snap-stop: always;
  display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 28px;
  padding: 54px 28px var(--feed-bottom, 110px); box-sizing: border-box;
}
.reskin-reel::before {
  content: ""; position: absolute; inset: -80px; z-index: -2; background: var(--art) center / cover no-repeat;
  filter: blur(80px) saturate(1.6) brightness(.42); transform: scale(1.15);
}
.reskin-reel::after {
  content: ""; position: absolute; inset: 0; z-index: -1;
  background: radial-gradient(120% 80% at 50% 40%, transparent, rgba(0,0,0,.55)), linear-gradient(180deg, rgba(0,0,0,.25), transparent 25%, transparent 70%, rgba(0,0,0,.45));
}

/* The card in the middle, sized to the screen like a phone-shaped video:
   9:16, the shape of Spotify's canvas videos, so a video fills it uncropped. */
.reskin-reel .card {
  grid-column: 2; position: relative; height: 100%; max-height: 900px; aspect-ratio: 9 / 16; max-width: min(520px, 62vw);
  display: flex; flex-direction: column; justify-content: flex-end; gap: 14px; padding: 26px; box-sizing: border-box;
  border-radius: 26px; overflow: hidden; cursor: pointer; isolation: isolate;
  background: linear-gradient(180deg, rgba(255,255,255,.06), rgba(255,255,255,.02)), rgba(14,14,16,.35);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.08), 0 40px 90px rgba(0,0,0,.55);
  transform: scale(.94); opacity: .5; transition: transform .7s ${ease}, opacity .6s ${ease};
}
.reskin-reel[data-active] .card { transform: none; opacity: 1; }
.reskin-reel .stage { position: absolute; inset: 0 0 34% 0; display: grid; place-items: center; }
.reskin-reel .stage i {
  position: absolute; width: 58%; aspect-ratio: 1; border-radius: 14px; background: center / cover no-repeat;
  box-shadow: 0 26px 60px rgba(0,0,0,.55); transition: transform 1s ${ease} .1s, opacity .8s .1s;
}
.reskin-reel .stage i:nth-child(1), .reskin-reel .stage i:nth-child(2) { opacity: 0; transform: scale(.8); }
.reskin-reel .stage i:nth-child(3) { z-index: 1; width: 64%; }
.reskin-reel[data-kind=mix][data-active] .stage i:nth-child(1) { opacity: .75; transform: translateX(-30%) rotate(-9deg) scale(.82); }
.reskin-reel[data-kind=mix][data-active] .stage i:nth-child(2) { opacity: .75; transform: translateX(30%) rotate(9deg) scale(.82); }
.reskin-reel[data-kind=one] .stage i:nth-child(3) { width: 78%; }
.reskin-reel .card:hover .stage i:nth-child(3) { transform: translateY(-6px) scale(1.02); }
.reskin-reel .label { font-size: 12px; font-weight: 600; letter-spacing: .02em; color: rgba(255,255,255,.65); }
.reskin-reel h2 { margin: 0; font-size: clamp(26px, 3vw, 38px) !important; font-weight: 700 !important; letter-spacing: -.025em; line-height: 1.16 !important;
  padding-bottom: .08em; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; flex: none; }
.reskin-reel .desc, .reskin-reel .desc * { font-size: 14.5px !important; line-height: 21px !important; }
.reskin-reel .desc { color: rgba(255,255,255,.85); max-height: 42px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; flex: none; }
.reskin-reel .label, .reskin-reel .now { flex: none; }
.reskin-reel .desc span { color: rgba(255,255,255,.55); }
.reskin-reel .card > :not(.stage, .head, .film) { position: relative; transform: translateY(14px); opacity: 0; transition: transform .7s ${ease}, opacity .6s; }
.reskin-reel[data-active] .card > :not(.stage, .head, .film) { transform: none; opacity: 1; }
.reskin-reel[data-active] .card > .label { transition-delay: .08s; }
.reskin-reel[data-active] .card > h2 { transition-delay: .14s; }
.reskin-reel[data-active] .card > .desc { transition-delay: .2s; }

/* The side rail: round actions with a small caption under each. */
.reskin-reel .rail { grid-column: 3; justify-self: start; display: flex; flex-direction: column; gap: 18px; }
.reskin-reel .rail button {
  display: flex; flex-direction: column; align-items: center; gap: 6px; border: 0; padding: 0; background: none; cursor: pointer;
  color: #fff; font-family: inherit; font-size: 11px; font-weight: 600; opacity: 0; transform: translateX(-10px);
  transition: opacity .5s, transform .6s ${ease};
}
.reskin-reel[data-active] .rail button { opacity: 1; transform: none; }
.reskin-reel[data-active] .rail button:nth-child(2) { transition-delay: .06s; }
.reskin-reel[data-active] .rail button:nth-child(3) { transition-delay: .12s; }
.reskin-reel[data-active] .rail button:nth-child(4) { transition-delay: .18s; }
.reskin-reel[data-active] .rail button:nth-child(5) { transition-delay: .24s; }
.reskin-reel .rail b {
  width: 50px; height: 50px; border-radius: 50%; display: grid; place-items: center;
  background: rgba(255,255,255,.12); backdrop-filter: blur(20px); box-shadow: inset 0 0 0 1px rgba(255,255,255,.1);
  transition: transform .35s cubic-bezier(.3,1.35,.5,1), background-color .25s;
}
.reskin-reel .rail button:hover b { background: rgba(255,255,255,.2); transform: scale(1.06); }
.reskin-reel .rail button:active b { transform: scale(.9); }
.reskin-reel .rail .play b { background: #fff; color: #000; width: 58px; height: 58px; }
.reskin-reel .rail .save[aria-pressed=true] b { color: var(--reskin-accent, #1ed760); }
.reskin-reel .rail .save[aria-pressed=true] b svg { animation: reskin-beat .45s cubic-bezier(.3,1.6,.5,1); }
@keyframes reskin-beat { 40% { transform: scale(1.3); } }
.reskin-feed button:focus-visible, .reskin-reel .card:focus-visible { outline: 2px solid var(--reskin-accent, #1ed760); outline-offset: 3px; }

/* Fixed chrome over the feed: title, auto-preview, position and arrows. */
.reskin-feed-chrome { position: sticky; top: 0; height: 0; z-index: 5; }
.reskin-feed-chrome .bar { position: absolute; top: 12px; left: 28px; right: 28px; display: flex; align-items: center; justify-content: space-between; pointer-events: none; }
.reskin-feed-chrome h1 { margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -.02em; }
.reskin-feed-chrome .toggle {
  pointer-events: auto; display: flex; align-items: center; gap: 9px; height: 32px; padding: 0 12px 0 14px; border: 0; border-radius: 999px; cursor: pointer;
  font-family: inherit; font-size: 12.5px; font-weight: 600; color: #fff; background: rgba(255,255,255,.1); backdrop-filter: blur(20px);
}
.reskin-feed-chrome .toggle i { position: relative; width: 28px; height: 16px; border-radius: 99px; background: rgba(255,255,255,.25); transition: background-color .25s; }
.reskin-feed-chrome .toggle i::after { content: ""; position: absolute; top: 2px; left: 2px; width: 12px; height: 12px; border-radius: 50%; background: #fff; transition: transform .3s ${ease}; }
.reskin-feed-chrome .toggle[aria-pressed=true] i { background: var(--reskin-accent, #1ed760); }
.reskin-feed-chrome .toggle[aria-pressed=true] i::after { transform: translateX(12px); }
.reskin-feed-chrome .nav { position: absolute; right: 22px; top: calc(var(--feed-h, 100vh) / 2 - 70px); display: flex; flex-direction: column; align-items: center; gap: 8px; }
.reskin-feed-chrome .nav button {
  width: 36px; height: 36px; border-radius: 50%; border: 0; display: grid; place-items: center; cursor: pointer; color: #fff;
  background: rgba(255,255,255,.1); backdrop-filter: blur(20px); transition: background-color .2s, opacity .2s;
}
.reskin-feed-chrome .nav button:hover { background: rgba(255,255,255,.2); }
.reskin-feed-chrome .nav button:disabled { opacity: .25; cursor: default; }
.reskin-feed-chrome .dots { display: flex; flex-direction: column; gap: 5px; padding: 6px 0; }
.reskin-feed-chrome .dots span { width: 4px; height: 4px; border-radius: 99px; background: rgba(255,255,255,.3); transition: height .4s ${ease}, background-color .3s; }
.reskin-feed-chrome .dots span[data-on] { height: 16px; background: #fff; }
/* Video mixes: the video fills the card, the cover and title sit on top. */
.reskin-reel .film { position: absolute; z-index: -1; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity .6s ease; pointer-events: none; }
.reskin-reel[data-film] .film { opacity: 1; }
.reskin-reel .stage { transition: opacity .6s ease; }
.reskin-reel[data-film] .stage { opacity: 0; }
.reskin-reel[data-film] .card { background: #000; }
.reskin-reel[data-film] .card::before {
  content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none;
  background: linear-gradient(180deg, rgba(0,0,0,.45), transparent 30%, transparent 55%, rgba(0,0,0,.75));
}
.reskin-reel .head { display: none; position: absolute; top: 22px; left: 22px; right: 22px; z-index: 1; align-items: center; gap: 14px; }
.reskin-reel[data-film] .head { display: flex; }
.reskin-reel .head i { flex: 0 0 64px; height: 64px; border-radius: 10px; background: center / cover; box-shadow: 0 8px 22px rgba(0,0,0,.5); }
.reskin-reel .head i { flex-basis: 56px; height: 56px; }

/* Preview: a ring that fills as the clip plays, and what is playing. */
.reskin-reel .rail .preview b { position: relative; }
.reskin-reel .rail .preview b::after {
  content: ""; position: absolute; inset: -3px; border-radius: 50%; pointer-events: none; opacity: 0; transition: opacity .3s;
  background: conic-gradient(#fff calc(var(--p, 0) * 1turn), rgba(255,255,255,.15) 0);
  -webkit-mask: radial-gradient(circle, transparent 26px, #000 26.5px);
}
.reskin-reel .rail .preview[aria-pressed=true] b { background: rgba(255,255,255,.22); }
.reskin-reel .rail .preview[aria-pressed=true] b::after { opacity: 1; }
.reskin-reel .rail .preview[data-none] { opacity: .45 !important; }
.reskin-reel .now {
  display: flex; align-items: center; gap: 9px; min-height: 18px; font-size: 12.5px; color: rgba(255,255,255,.8);
  opacity: 0 !important; transform: translateY(6px) !important; transition: opacity .35s, transform .45s ${ease} !important;
}
.reskin-reel:is([data-previewing], [data-note]) .now { opacity: 1 !important; transform: none !important; }
.reskin-reel[data-note]:not([data-previewing]) .eq { display: none; }
.reskin-reel .now span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.reskin-reel .eq { display: flex; align-items: flex-end; gap: 2px; height: 12px; flex: 0 0 auto; }
.reskin-reel .eq i { width: 2.5px; height: 30%; border-radius: 2px; background: var(--reskin-accent, #1ed760); animation: reskin-eq .9s ease-in-out infinite alternate; }
.reskin-reel .eq i:nth-child(2) { animation-delay: -.3s; }
.reskin-reel .eq i:nth-child(3) { animation-delay: -.6s; }
@keyframes reskin-eq { to { height: 100%; } }
.reskin-feed .hint { height: 100%; display: grid; place-items: center; color: var(--reskin-subtext, #a1a1a8); font-size: 15px; text-align: center; padding: 0 40px; }
@container reskin-main (max-width: 760px) {
  .reskin-reel { grid-template-columns: minmax(0, 1fr) auto; }
  .reskin-reel .card { grid-column: 1; justify-self: center; }
  .reskin-reel .rail { grid-column: 2; }
}
@media (prefers-reduced-motion: reduce) { .reskin-feed *, .reskin-feed *::before { transition: none !important; animation: none !important; } }`;

  r.style("discover", CSS);

  // ---- What home shows, read while home is open --------------------------

  const URI = /spotify:(playlist|album|artist|show|episode|audiobook|collection|user):[A-Za-z0-9:_-]+/;
  const isMix = (uri) => /^spotify:playlist:37i9dQZ/.test(uri); // made by Spotify
  let harvest = r.load("discover-home", { at: 0, shelves: [] });

  const readCard = (card) => {
    const ids = (card.getAttribute("aria-labelledby") || "").split(/\s+/);
    const m = ids.join(" ").match(URI);
    if (!m) return null;
    const uri = m[0].replace(/-\d+$/, "");
    const text = (id) => (id && document.getElementById(id)?.textContent?.trim()) || "";
    const img = card.querySelector("img[data-testid=card-image], img");
    return {
      uri,
      type: uri.split(":")[1],
      name: text(ids[0]) || card.querySelector("[data-encore-id=cardTitle], a")?.textContent?.trim() || "",
      sub: text(ids[1]) || card.querySelector("[data-encore-id=cardSubtitle]")?.textContent?.trim() || "",
      img: img?.currentSrc || img?.src || "",
    };
  };
  let lastHarvest = "";
  let homeReport = "";
  let reportAt = 0;
  const readHome = () => {
    const home = document.querySelector("[data-testid=home-page]");
    if (!home) return;
    readVideos(home);
    // A snapshot of Home for the report, taken while Home is open (Discover
    // can't see Home's rows once you've left it).
    if (Date.now() - reportAt > 4000) {
      reportAt = Date.now();
      try { homeReport = report(); } catch (e) { homeReport = "report failed: " + e; }
    }
    const shelves = [];
    for (const s of home.querySelectorAll("[data-testid=component-shelf]:not([data-reskin-moved])")) {
      const items = [...s.querySelectorAll("[data-encore-id=card]")].map(readCard).filter((i) => i && i.name);
      if (items.length) shelves.push({ title: s.getAttribute("aria-label") || "", items });
    }
    const sig = JSON.stringify(shelves);
    if (!shelves.length || sig === lastHarvest) return;
    lastHarvest = sig;
    harvest = { at: Date.now(), shelves };
    r.save("discover-home", harvest);
  };

  // The "Made for you" row with videos: each card's playlist, cover and
  // video, kept (newest first) for the feed. The row itself is moved out of
  // sight on Home.
  // (Entries without a picture were links misread as cards by an earlier
  // version; they're dropped.)
  let videos = r.load("discover-videos", []).filter((v) => v.img);
  // Spotify streams these videos through a blob: URL that dies with the
  // page, so the real address is looked up in the card's React props.
  const VIDEO = /^https:\/\/[^\s"']+\.(mp4|webm|m4v|mov)(\?[^\s"']*)?$/i;
  const VIDEOISH = /^https:\/\/[^\s"']*(video|canvaz|canvas)[^\s"']*$/i;
  // Looks through the React props around an element (and the elements it
  // sits in) for a playable video address.
  const videoURL = (start) => {
    const v = start.matches?.("video") ? start : start.querySelector?.("video");
    const own = v ? v.currentSrc || v.src || v.querySelector("source")?.src || "" : "";
    if (/^https:\/\//.test(own)) return own;
    let best = "";
    const seen = new Set();
    let budget = 6000;
    const walk = (o, depth) => {
      if (best && VIDEO.test(best)) return;
      if (typeof o === "string") {
        if (VIDEO.test(o)) best = o;
        else if (!best && VIDEOISH.test(o) && !/\.(m3u8|mpd|jpe?g|png|webp)(\?|$)/i.test(o)) best = o;
        return;
      }
      if (!o || typeof o !== "object" || depth > 7 || seen.has(o) || --budget < 0) return;
      if (o.$$typeof || o instanceof Node || o === window) return;
      seen.add(o);
      for (const k in o) {
        if (k === "children" || k === "_owner" || (k.startsWith("_") && k !== "__typename")) continue;
        try { walk(o[k], depth + 1); } catch {}
      }
    };
    const from = [v, start, ...(start.querySelectorAll?.("*") || [])].filter(Boolean).slice(0, 40);
    for (const el0 of from) {
      let n = el0;
      for (let i = 0; n && i < (el0 === v ? 12 : 3) && !(best && VIDEO.test(best)); i++, n = n.parentElement) {
        const key = Object.keys(n).find((k) => k.startsWith("__reactFiber$"));
        for (let f = key ? n[key] : null, j = 0; f && j < 6; f = f.return, j++) walk(f.memoizedProps, 0);
      }
      if (best && VIDEO.test(best)) break;
    }
    return best;
  };

  // The cards of a row, whatever they are built from: Spotify's cards, or
  // anything holding a link to a playlist or album.
  const cardsIn = (row) => {
    const out = new Map();
    // Spotify's big "Made for you" cards: a box with the playlist in
    // data-uri, its cover, its title, a line of related mixes (links to
    // other playlists, which are not cards) and a carousel of song covers.
    for (const box of row.querySelectorAll("[data-encore-id=box]:has([data-uri])")) {
      const uri = box.querySelector("[data-uri]").getAttribute("data-uri");
      if (!/^spotify:(playlist|album):/.test(uri) || out.has(uri)) continue;
      const name = box.querySelector("h2, h3")?.textContent?.trim() || "";
      const cover = box.querySelector("[data-testid=card-image]");
      const covers = [...new Set([...box.querySelectorAll("[data-testid=carousel-scroller] img")].map((i) => i.currentSrc || i.src).filter((u) => /^https:/.test(u)))];
      if (!name) continue;
      out.set(uri, {
        uri, type: uri.split(":")[1], name, node: box, covers,
        sub: box.querySelector("footer span")?.textContent?.trim() || "",
        img: cover?.currentSrc || cover?.src || covers[0] || "",
      });
    }
    if (out.size) return [...out.values()];
    for (const card of row.querySelectorAll("[data-encore-id=card]")) {
      const it = readCard(card);
      if (it?.uri && it.name && !out.has(it.uri)) out.set(it.uri, { ...it, node: card });
    }
    for (const a of row.querySelectorAll('a[href^="/playlist/"], a[href^="/album/"]')) {
      const m = /^\/(playlist|album)\/([A-Za-z0-9]+)/.exec(a.getAttribute("href"));
      if (!m) continue;
      const uri = `spotify:${m[1]}:${m[2]}`;
      if (out.has(uri)) continue;
      // The card is the biggest box around the link that holds no other card.
      let node = a;
      while (node.parentElement && node.parentElement !== row &&
        ![...node.parentElement.querySelectorAll('a[href^="/playlist/"], a[href^="/album/"]')].some((x) => !x.getAttribute("href").includes(m[2]))) {
        node = node.parentElement;
      }
      const img = node.querySelector("img");
      const name = (node.querySelector("h1, h2, h3, [data-encore-id=cardTitle]") || a).textContent.trim();
      if (!name) continue;
      out.set(uri, {
        uri, type: m[1], name, node,
        sub: node.querySelector("[data-encore-id=cardSubtitle], p")?.textContent?.trim() || "",
        img: img?.currentSrc || img?.src || "",
      });
    }
    return [...out.values()];
  };

  // Cards whose video isn't loaded get a pretend pointer, one at a time, so
  // Spotify loads it and its address can be kept; then the pointer leaves.
  const tried = new Set();
  let warming = false;
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  const pointer = (node, kind) => {
    const opts = { bubbles: true, cancelable: true, relatedTarget: document.body, view: window };
    const types = kind === "in" ? ["pointerover", "pointerenter", "mouseover", "mouseenter"] : ["pointerout", "pointerleave", "mouseout", "mouseleave"];
    for (const t of types) node.dispatchEvent(t.startsWith("pointer") ? new PointerEvent(t, opts) : new MouseEvent(t, opts));
  };
  async function warmUp(row) {
    if (warming) return;
    warming = true;
    try {
      for (const { node, uri } of cardsIn(row)) {
        if (tried.has(uri) || videos.find((v) => v.uri === uri)?.video) continue;
        tried.add(uri);
        const target = node.matches("[data-encore-id=card]") ? node : node.querySelector("[data-encore-id=card]") || node;
        pointer(target, "in");
        let url = "";
        for (let i = 0; i < 8 && !url && row.isConnected; i++) {
          await sleep(300);
          url = videoURL(node);
        }
        const v = node.querySelector("video");
        const poster = /^https:/.test(v?.poster || "") ? v.poster : "";
        v?.pause?.();
        pointer(target, "out");
        const item = videos.find((x) => x.uri === uri);
        if (url && item) {
          item.video = url;
          if (poster) item.poster = poster;
          r.save("discover-videos", videos);
        }
        if (!row.isConnected) break;
      }
    } finally {
      warming = false;
    }
  }

  // Only a row of several playlists is the video mixes row: a music video
  // (one single, with its own preview toggle) stays on Home.
  const mixRow = (row) => !row.hasAttribute("data-reskin-hero") && cardsIn(row).filter((c) => c.type === "playlist").length >= 2;
  const readVideos = (home) => {
    // The row: any row on Home with a video in it.
    for (const v of home.querySelectorAll("video")) {
      const row = v.closest("[data-testid=component-shelf], section");
      if (row && row !== home && !row.contains(home) && !row.querySelector("[data-testid=component-shelf]") && !row.hasAttribute("data-reskin-moved") && mixRow(row)) {
        row.setAttribute("data-reskin-moved", "");
      }
    }
    // Spotify mounts these videos only while a card is in view or under the
    // pointer. Its video cards carry a preview toggle, so a row with one is
    // the video row; failing that, a row where most cards are video mixes
    // seen before.
    if (!home.querySelector("[data-reskin-moved]")) {
      for (const toggle of home.querySelectorAll("[data-testid=big-card-toggle-preview-button]")) {
        const sec = toggle.closest("[data-testid=component-shelf]");
        if (sec && mixRow(sec)) {
          sec.setAttribute("data-reskin-moved", "");
          break;
        }
      }
    }
    if (!home.querySelector("[data-reskin-moved]") && videos.length) {
      const known = new Set(videos.map((v) => v.uri));
      for (const sec of home.querySelectorAll("[data-testid=component-shelf]")) {
        // Only while it still shows videos: a plain "Made For" row stays on Home.
        if (!sec.querySelector("video, [data-testid=big-card-toggle-preview-button]")) continue;
        const uris = cardsIn(sec).map((c) => c.uri);
        const hits = uris.filter((u) => known.has(u)).length;
        if (hits >= Math.min(2, known.size) && hits * 2 >= uris.length) {
          sec.setAttribute("data-reskin-moved", "");
          break;
        }
      }
    }
    const row = home.querySelector("[data-reskin-moved]");
    if (!row) return;
    // Every card in it, not just the one whose video happens to be loaded.
    const items = cardsIn(row).map(({ node, ...it }) => {
      const old = videos.find((x) => x.uri === it.uri);
      return { ...it, img: it.img || old?.img || "", covers: it.covers?.length ? it.covers : old?.covers || [] };
    }).filter((it) => it.img);
    // Out of sight, so nothing there should spend anything playing.
    for (const v of row.querySelectorAll("video")) v.pause?.();
    if (!items.length) return;
    const sig = JSON.stringify(items);
    if (sig === JSON.stringify(videos)) return;
    videos = items.slice(0, 16);
    r.save("discover-videos", videos);
  };

  // ---- The feed --------------------------------------------------------

  const uniq = (items) => {
    const seen = new Set();
    return items.filter((i) => i && !seen.has(i.uri) && seen.add(i.uri));
  };
  const homeItems = () => harvest.shelves.flatMap((s) => s.items);

  // A few covers from inside a mix, for the fan behind its own cover.
  const coverCache = new Map();
  function coversOf(uri, n = 2) {
    const key = uri + "|" + n;
    if (coverCache.has(key)) return coverCache.get(key);
    const job = (async () => {
      const api = r.service("PlaylistAPI");
      if (!api) return [];
      const res = await api.getContents(uri, { offset: 0, limit: Math.max(12, n * 3) });
      const urls = [];
      for (const t of res?.items || []) {
        const imgs = t.album?.images || t.images || [];
        const u = r.image((imgs.find((i) => (i.width || 300) >= 250) || imgs[0])?.url);
        if (u && !urls.includes(u)) urls.push(u);
        if (urls.length === n) break;
      }
      return urls;
    })().catch(() => []);
    coverCache.set(key, job);
    return job;
  }

  async function libraryPicks() {
    const lib = r.service("LibraryAPI");
    const res = lib && (await lib.getContents({ filters: [], sortOrder: "6", offset: 0, limit: 40 }).catch(() => null));
    return (res?.items || [])
      .filter((i) => i.type === "album" || i.type === "playlist")
      .map((i) => ({
        uri: i.uri, type: i.type, name: i.name, img: r.image(i.images?.[0]?.url), from: "library",
        sub: i.type === "album" ? (i.artists || []).map((a) => a.name).join(", ") : i.owner?.name || "",
      }));
  }

  // The feed: mixes made for you, then new releases and other picks from
  // home, with a few things from your library woven in so it never runs dry.
  async function picks() {
    const home = homeItems().filter((i) => i.type === "playlist" || i.type === "album");
    const mixes = home.filter((i) => isMix(i.uri));
    const albums = home.filter((i) => i.type === "album");
    const other = home.filter((i) => !isMix(i.uri) && i.type !== "album");
    const mine = (await libraryPicks()).sort(() => Math.random() - 0.5).slice(0, 6);
    // Video mixes lead the feed.
    const out = videos.map((v) => ({ ...v, kind: "video" }));
    const lanes = [mixes, albums, other, mine];
    for (let i = 0; out.length < 40 && lanes.some((l) => l.length); i++) {
      const lane = lanes[i % lanes.length];
      // Mixes lead: two of them for every one of anything else.
      if (lane.length) out.push(lane.shift());
      if (i % lanes.length === 0 && mixes.length) out.push(mixes.shift());
    }
    return uniq(out);
  }

  const bg = (url) => (url ? `url("${String(url).replace(/"/g, "")}")` : "none");
  const go = (uri) => r.navigate(r.pathOf(uri));
  const labelOf = (item) =>
    isMix(item.uri) || item.kind === "video" ? "Made for you" : item.from === "library" ? "From your library" : item.type === "album" ? "New for you" : "Picked for you";

  // ---- Previews ---------------------------------------------------------
  // A few seconds from each of the first songs in a pick. Whatever Spotify
  // was playing pauses for the preview and picks up again after it, at the
  // same song and moment. Where Spotify still offers a preview clip it plays
  // in the page itself, so the queue is never touched; most songs no longer
  // have one, so otherwise the preview plays through Spotify's own player
  // and puts your song back afterwards.

  const CLIP = 15; // seconds of each song
  const SONGS = 3; // songs per preview
  const audio = new Audio();
  audio.preload = "auto";
  let preview = null; // { node, button, mode, songs, at, prev }
  // What went wrong with recent previews, for the report.
  const previewLog = [];
  const logPreview = (p, what, extra = {}) => {
    previewLog.push({ at: new Date().toTimeString().slice(0, 8), pick: p.node._item.name, uri: p.node._item.uri, mode: p.mode, what, ...extra });
    if (previewLog.length > 40) previewLog.shift();
    console.warn("[reskin] preview:", what, p.node._item.uri, extra);
  };

  // Every track in an API answer, wherever it sits in the object.
  const tracksIn = (obj, out = [], seen = new Set()) => {
    if (!obj || typeof obj !== "object" || seen.has(obj) || out.length > 40) return out;
    seen.add(obj);
    if (typeof obj.uri === "string" && obj.uri.startsWith("spotify:track:") && obj.name) out.push(obj);
    for (const v of Array.isArray(obj) ? obj : Object.values(obj)) if (v && typeof v === "object") tracksIn(v, out, seen);
    return out;
  };
  // A preview clip's address, wherever it sits in a track object.
  const clipIn = (obj, depth = 0) => {
    if (!obj || depth > 5) return "";
    if (typeof obj === "string") return /^https:\/\/p\.scdn\.co\/mp3-preview\//.test(obj) ? obj : "";
    if (typeof obj !== "object") return "";
    for (const v of Object.values(obj)) {
      const u = clipIn(v, depth + 1);
      if (u) return u;
    }
    return "";
  };
  const token = async () => {
    const auth = r.service("AuthorizationAPI");
    const st = auth?.getState?.();
    return st?.token?.accessToken || (await auth?.getToken?.())?.accessToken || "";
  };
  const webAPI = async (path) => {
    const t = await token();
    if (!t) return null;
    const res = await fetch("https://api.spotify.com/v1/" + path, { headers: { Authorization: "Bearer " + t } });
    return res.ok ? res.json() : null;
  };

  // Preview clips for songs, from the query Spotify's Preview buttons use.
  async function clipsFor(uris) {
    const out = new Map();
    if (!uris.length) return out;
    const data = await r.query("trackPreview", "fc26ffc7a1a4f93bd4c2d705649f7dba1de34005b3dc2915549847a9959405d8", { uris });
    for (const x of data?.lookup || []) {
      const url = x?.data?.previews?.audioPreviewsV2?.items?.[0]?.url;
      if (x?.data?.uri && url) out.set(x.data.uri, url);
    }
    return out;
  }

  // The first songs of a pick, each with its clip when there is one.
  const songCache = new Map();
  function songsOf(item) {
    if (songCache.has(item.uri)) return songCache.get(item.uri);
    const job = (async () => {
      let tracks = [];
      const id = item.uri.split(":")[2];
      if (item.type === "playlist") {
        tracks = tracksIn(await r.service("PlaylistAPI")?.getContents(item.uri, { offset: 0, limit: 20 }).catch(() => null));
        if (!tracks.length) tracks = tracksIn(await webAPI(`playlists/${id}/tracks?limit=20`).catch(() => null));
      } else if (item.type === "album") {
        const api = r.service("AlbumAPI");
        tracks = tracksIn(await Promise.resolve(api?.getAlbum?.(item.uri) ?? api?.getContents?.(item.uri)).catch(() => null));
        if (!tracks.length) tracks = tracksIn(await webAPI(`albums/${id}/tracks?limit=20`).catch(() => null));
      }
      const seen = new Set();
      const songs = tracks.filter((t) => !seen.has(t.uri) && seen.add(t.uri)).slice(0, SONGS).map((t, index) => ({
        uri: t.uri, uid: t.uid, index,
        name: t.name,
        artist: (t.artists || []).map((a) => a.name).join(", "),
        dur: t.duration?.milliseconds ?? t.duration_ms ?? (typeof t.duration === "number" ? t.duration : 0),
        clip: clipIn(t),
      }));
      // Spotify's own preview clips, the ones its Preview buttons play.
      const clips = await clipsFor(songs.map((x) => x.uri));
      for (const x of songs) x.clip ||= clips.get(x.uri) || "";
      songs.more = [...seen].slice(0, 10);
      return songs;
    })().catch(() => []);
    songCache.set(item.uri, job);
    return job;
  }

  const player = () => r.service("PlayerAPI");
  const pstate = () => player()?.getState?.() ?? player()?._state ?? null;
  const spotifyPlaying = () => {
    const st = pstate();
    if (st && "isPaused" in st) return !!st.item && !st.isPaused;
    return document.documentElement.hasAttribute("data-reskin-playing");
  };
  const position = (st) =>
    Math.max(0, (st?.positionAsOfTimestamp ?? st?.position ?? 0) + (st && !st.isPaused && st.timestamp ? Date.now() - st.timestamp : 0));
  const pauseSpotify = () => (player()?.pause ? player().pause() : document.querySelector("[data-testid=control-button-playpause]")?.click());
  const resumeSpotify = () => (player()?.resume ? player().resume() : document.querySelector("[data-testid=control-button-playpause]")?.click());
  const later = (ms) => new Promise((res) => setTimeout(res, ms));

  // What Spotify had on before the preview, to put it back exactly.
  const snapshot = () => {
    const st = pstate();
    if (!st?.item) return null;
    return {
      ctx: st.context?.uri || "", url: st.context?.url || "", index: st.index,
      uri: st.item.uri, uid: st.item.uid, pos: position(st), playing: !!st.item && !st.isPaused,
    };
  };
  async function restore(prev) {
    const api = player();
    if (!prev) return api?.pause?.();
    try {
      // Back into the whole playlist (or album, or Liked Songs) at the same
      // song, so it carries on after it instead of stopping.
      const at = prev.index && typeof prev.index === "object" ? { ...(prev.index.pageIndex != null ? { pageIndex: prev.index.pageIndex } : {}), ...(prev.index.itemIndex != null ? { index: prev.index.itemIndex } : {}) } : {};
      const skip = { skipTo: { uri: prev.uri, ...(prev.uid ? { uid: prev.uid } : {}), ...at }, seekTo: prev.pos };
      const ctx = { uri: prev.ctx, ...(prev.url ? { url: prev.url } : {}) };
      await (prev.ctx ? api.play(ctx, { featureIdentifier: "discover" }, skip) : api.play({ uri: prev.uri }, { featureIdentifier: "discover" }, { seekTo: prev.pos }));
      await later(700);
      if (Math.abs(position(pstate()) - prev.pos) > 4000) await api.seekTo?.(prev.pos);
      if (!prev.playing) await api.pause?.();
    } catch (e) {
      console.warn("[reskin]", e);
    }
  }

  const fade = (to, ms) =>
    new Promise((done) => {
      const from = audio.volume;
      const t0 = performance.now();
      const tick = (t) => {
        const k = Math.min(1, (t - t0) / ms);
        audio.volume = from + (to - from) * k;
        k < 1 ? requestAnimationFrame(tick) : done();
      };
      requestAnimationFrame(tick);
    });

  const ring = (p, k) => p.button.querySelector("b").style.setProperty("--p", ((p.at + Math.min(1, k)) / p.count).toFixed(3));
  const nowLine = (p, name, artist) => (p.node.querySelector(".now span").textContent = artist ? `${name} — ${artist}` : name || "");

  // stopPreview ends the preview. Spotify goes back to what it was playing
  // unless keep says something else is about to play (or you took over).
  async function stopPreview(keep = false) {
    const p = preview;
    if (!p) return;
    preview = null;
    clearInterval(p.timer);
    p.node.removeAttribute("data-previewing");
    p.button.setAttribute("aria-pressed", "false");
    p.button.lastChild.textContent = "Preview";
    p.button.querySelector("b").style.removeProperty("--p");
    if (p.mode === "clip") {
      await fade(0, 250);
      if (preview?.mode === "clip") return; // another clip preview took over the audio
      audio.pause();
      // A preview through the player came before this one: put the song back.
      if (!keep && p.touched) await restore(p.prev);
      else if (!keep && p.prev?.playing) resumeSpotify();
    } else if (!keep) {
      await restore(p.prev);
    }
  }

  async function startPreview(node) {
    const item = node._item;
    const button = node.querySelector(".preview");
    button.setAttribute("aria-pressed", "true");
    button.lastChild.textContent = "Stop";
    const songs = await songsOf(item);
    // What to come back to: carried over when one preview follows another.
    const prev = preview ? preview.prev : snapshot();
    const touched = !!preview && (preview.touched || preview.mode === "player");
    if (preview) await stopPreview(true);
    const clips = songs.filter((x) => x.clip);
    const mode = clips.length ? "clip" : "player";
    const p = { node, button, mode, prev, touched, all: songs, songs: mode === "clip" ? clips : songs, at: 0, count: mode === "clip" ? clips.length : Math.max(1, Math.min(SONGS, songs.length || SONGS)) };
    node.removeAttribute("data-note");
    if (!songs.length) logPreview(p, "no songs found");
    p.since = Date.now();
    preview = p;
    node.setAttribute("data-previewing", "");
    if (mode === "clip") {
      if (spotifyPlaying()) pauseSpotify();
      playClip(p);
    } else {
      playThrough(p);
    }
    return true;
  }

  // ---- Clip mode: in the page.
  // when resolves true once the audio fires ev, or false after ms.
  const when = (ev, ms) =>
    new Promise((done) => {
      const yes = () => (clearTimeout(t), done(true));
      const t = setTimeout(() => (audio.removeEventListener(ev, yes), done(false)), ms);
      audio.addEventListener(ev, yes, { once: true });
    });
  async function playClip(p) {
    const song = p.songs[p.at];
    const current = () => preview === p && p.mode === "clip" && p.songs[p.at] === song;
    nowLine(p, song.name, song.artist);
    p.from = null;
    audio.pause();
    audio.volume = 0;
    audio.src = song.clip;
    // The clip is loaded and moved into place before it plays. Seeking a
    // clip that is still downloading (the first time it is asked for)
    // used to leave it stuck there, silent, while the card said it played.
    if (!(await when("loadedmetadata", 5000))) return current() && toPlayer(p, "clip did not load");
    if (!current()) return;
    // Start a little into the song, where it usually gets going; from the
    // top if that part isn't there yet.
    if (audio.duration > CLIP + 6) {
      audio.currentTime = Math.min(8, audio.duration - CLIP);
      if (!(await when("seeked", 2500))) audio.currentTime = 0;
      if (!current()) return;
    }
    try {
      await audio.play();
    } catch (e) {
      return current() && toPlayer(p, "clip refused", e);
    }
    if (!current()) return;
    p.from = audio.currentTime;
    fade(0.9, 450);
    // A clip that never gets going is as good as silent: Spotify's player
    // takes over.
    const t0 = Date.now();
    const watch = () => {
      if (!current()) return;
      if (audio.currentTime - p.from >= 0.3) return;
      if (Date.now() - t0 < 6000) return setTimeout(watch, 1000);
      toPlayer(p, "clip stalled", { ready: audio.readyState, seeking: audio.seeking });
    };
    setTimeout(watch, 1500);
  }
  // toPlayer moves a clip preview over to Spotify's player, from its first song.
  function toPlayer(p, why, e) {
    logPreview(p, why, { clip: (p.songs[p.at]?.clip || "").slice(0, 80), error: e instanceof Error || typeof e === "string" ? String(e?.message || e) : e });
    if (preview !== p) return;
    audio.pause();
    p.mode = "player";
    p.touched = true;
    p.songs = p.all;
    p.at = 0;
    p.count = Math.max(1, Math.min(SONGS, p.all.length || SONGS));
    return playThrough(p);
  }
  audio.addEventListener("timeupdate", () => {
    const p = preview;
    if (!p || p.mode !== "clip") return;
    // Spotify started playing on its own (you pressed play): step aside.
    if (Date.now() - p.since > 1500 && spotifyPlaying()) return ((p.prev = null), stopPreview(true));
    if (p.from == null) return; // still getting the clip ready
    const done = Math.max(0, audio.currentTime - p.from) / CLIP;
    ring(p, done);
    if (done >= 1 && !p.next) {
      p.next = true;
      fade(0, 400).then(() => {
        if (preview !== p) return;
        p.next = false;
        if (++p.at < p.songs.length) playClip(p);
        else stopPreview();
      });
    }
  });
  audio.addEventListener("ended", () => preview?.mode === "clip" && (++preview.at < preview.songs.length ? playClip(preview) : stopPreview()));

  // ---- Player mode: through Spotify, from about a third into each song.
  // Each song is asked for a few ways (by its place in the pick, by position
  // only, then on its own) and only counts once Spotify really plays it. A
  // song that won't start is skipped; when none will, the card says so.
  const playingNow = () => {
    const st = pstate();
    return st?.item && !st.isPaused ? st : null;
  };
  async function started(expect, ms = 3000, max = 9000) {
    for (let t = 0; t < max; t += 150) {
      const st = pstate();
      const on = st?.item && (expect.uris.includes(st.item.uri) || expect.uris.includes(st.item.linkedFrom?.uri) || (!expect.uris.length && st.context?.uri === expect.ctx));
      if (on && !st.isPaused) return st;
      // Past the usual wait, keep waiting only while Spotify is getting
      // there (the pick's list is loading, or the song is but hasn't begun).
      if (t >= ms && !on && st?.context?.uri !== expect.ctx) return null;
      await later(150);
    }
    return null;
  }
  async function playThrough(p) {
    const api = player();
    if (!api?.play) return fail(p, "no player");
    const uri = p.node._item.uri;
    const song = p.songs[p.at];
    const from = song?.dur > 60000 ? Math.round(song.dur * 0.33) : 0;
    const seek = from ? { seekTo: from } : {};
    const ways = song
      ? [
          [{ uri }, { skipTo: { uri: song.uri, ...(song.uid ? { uid: song.uid } : {}), index: song.index }, ...seek }, [song.uri]],
          [{ uri }, { skipTo: { index: song.index }, ...seek }, []],
          [{ uri: song.uri }, seek, [song.uri]],
        ]
      : [[{ uri }, { skipTo: { index: p.at } }, []]];
    let st = null;
    for (const [ctx, opts, uris] of ways) {
      if (preview !== p) return;
      try {
        await api.play(ctx, { featureIdentifier: "discover" }, opts);
      } catch (e) {
        logPreview(p, "play refused", { ctx: ctx.uri, error: String(e?.message || e) });
        continue;
      }
      st = await started({ uris, ctx: ctx.uri });
      if (st) break;
      const now = pstate();
      logPreview(p, "did not start", { ctx: ctx.uri, song: song?.uri, now: { ctx: now?.context?.uri, item: now?.item?.uri, paused: now?.isPaused } });
    }
    if (preview !== p) return;
    if (!st) {
      if (song && p.at + 1 < p.count) return (p.at++, playThrough(p));
      return fail(p, "nothing played");
    }
    p.track = st.item.uri;
    p.ctx = st.context?.uri || "";
    p.played = true;
    nowLine(p, st.item.name, (st.item.artists || []).map((a) => a.name).join(", "));
    // When its length wasn't known up front, move it a third in, once.
    const dur = st.duration || st.item.duration?.milliseconds || 0;
    if (!from && dur > 60000 && position(st) < 10000) api.seekTo?.(Math.round(dur * 0.33));
    p.started = Date.now();
    clearInterval(p.timer);
    p.timer = setInterval(() => {
      if (preview !== p) return clearInterval(p.timer);
      const now = pstate();
      const elapsed = (Date.now() - p.started) / 1000;
      // You played something else meanwhile: the preview steps aside and
      // leaves your choice playing.
      if (elapsed > 1.5 && now?.item && (now.context?.uri !== p.ctx || now.item.uri !== p.track)) {
        p.prev = null;
        return stopPreview(true);
      }
      ring(p, elapsed / CLIP);
      if (elapsed >= CLIP) {
        clearInterval(p.timer);
        if (++p.at < p.count) playThrough(p);
        else stopPreview();
      }
    }, 250);
  }

  // fail ends a preview that couldn't play anything, puts back what was
  // playing, and says so on the card instead of staying silent.
  async function fail(p, why) {
    if (why) logPreview(p, why);
    if (preview !== p) return;
    const node = p.node;
    const none = !p.played;
    await stopPreview();
    if (!none) return;
    node.querySelector(".now span").textContent = "No preview for this one";
    node.setAttribute("data-note", "");
    clearTimeout(node._note);
    node._note = setTimeout(() => node.removeAttribute("data-note"), 2800);
  }

  // ---- Spotify's track feed ----------------------------------------------
  // Playlists have a button next to Play that opens Spotify's own feed of
  // track previews (the song's canvas video, scrolled one at a time). Tracks
  // opens that feed for a pick: it goes to the playlist, presses the button,
  // and brings you back here, to the same pick, when you close the feed.
  localStorage.removeItem("reskin:discover-canvases"); // H.264 addresses an older version kept
  let resumeAt = null;
  const filmErrors = r.canvas.errors;
  const nap = (ms) => new Promise((res) => setTimeout(res, ms));
  const feedButton = () => {
    const bar = document.querySelector("#main-view [data-testid=action-bar]");
    return bar && [...bar.querySelectorAll("button")].find((b) => !b.matches("[data-testid=play-button]") && b.querySelector("img, video"));
  };
  async function openFeed(item) {
    stopPreview();
    resumeAt = item.uri;
    const path = r.pathOf(item.uri);
    r.navigate(path);
    let btn = null;
    for (let i = 0; i < 40 && !btn; i++) {
      await nap(150);
      if (r.path() !== path) return;
      btn = feedButton();
    }
    if (!btn) return; // no feed for this one: you stay on its page
    const OVER = "[role=dialog], [aria-modal=true]";
    const before = new Set(document.querySelectorAll(OVER));
    const vids = new Set(document.querySelectorAll("video"));
    btn.click();
    // The feed: a new dialog, or else the box around a new video.
    let overlay = null;
    for (let i = 0; i < 30 && !overlay; i++) {
      await nap(150);
      overlay = [...document.querySelectorAll(OVER)].find((d) => !before.has(d)) || null;
      if (!overlay) {
        const v = [...document.querySelectorAll("video")].find((x) => !vids.has(x));
        let n = v;
        for (let k = 0; n && k < 6; k++) n = n.parentElement;
        overlay = n || null;
      }
    }
    if (!overlay) return;
    const watch = setInterval(() => {
      if (overlay.isConnected && r.path() === path) return;
      clearInterval(watch);
      if (r.path() === path) r.navigate(PATH);
    }, 400);
  }
  // ---- Canvas videos ---------------------------------------------------
  // Songs' canvas videos, through the shared player in the runtime.
  const { of: canvasOf, bytes: canvasBytes, mount } = r.canvas;
  // Up to three canvases from a pick's first songs.
  async function canvasesFor(item) {
    const songs = await songsOf(item);
    const found = await Promise.all((songs.more || songs.map((x) => x.uri)).slice(0, 8).map(canvasOf));
    return [...new Set([...found, item.video].filter(Boolean))].slice(0, 3);
  }
  // ---- Reels -------------------------------------------------------------

  function reel(item) {
    const mix = item.type === "playlist";
    const kind = mix ? "mix" : "one";
    const stage = el("div", { class: "stage", "aria-hidden": "true" }, el("i"), el("i"), el("i"));
    const [a, b, c] = stage.children;
    c.style.backgroundImage = bg(item.img);
    const desc = el("div", { class: "desc" });
    // Spotify's "A, B, C and more" reads best with the "and more" quieter.
    const more = (item.sub || "").match(/^(.*?)(\s+and more)$/);
    if (more) desc.append(more[1], el("span", {}, more[2]));
    else desc.textContent = item.sub || "";
    // The pick's songs' canvas videos play full-card while it's on screen.
    // Only real videos: until one plays (or when none of its songs has one)
    // the card shows its covers, still.
    const film = el("video", { class: "film", muted: "", playsinline: "", "aria-hidden": "true" });
    film.muted = true;
    const head = el("div", { class: "head", "aria-hidden": "true" }, el("i", { style: `background-image:${bg(item.img)}` }));
    const card = el("div", { class: "card", role: "link", tabindex: "0", "aria-label": item.name, on: {
      click: () => go(item.uri),
      keydown: (e) => e.key === "Enter" && go(item.uri),
    } }, film, stage, head,
      el("div", { class: "label" }, labelOf(item) + " • " + (mix ? "Playlist" : "Album")),
      el("h2", {}, item.name),
      desc,
      el("div", { class: "now", "aria-live": "polite" }, el("div", { class: "eq", "aria-hidden": "true" }, el("i"), el("i"), el("i")), el("span")));

    const action = (cls, icon, text, fn) =>
      el("button", { type: "button", class: cls, "aria-label": text, on: { click: (e) => (e.stopPropagation(), fn(e.currentTarget)) } },
        el("b", { html: r.icon(icon, cls === "play" ? 26 : 22) }), text);
    const save = action("save", "liked", "Save", async (btn) => {
      const lib = r.service("LibraryAPI");
      const on = btn.getAttribute("aria-pressed") === "true";
      try {
        await (on ? lib.remove({ uris: [item.uri] }) : lib.add({ uris: [item.uri] }));
        setSaved(btn, !on);
      } catch (e) {
        console.warn("[reskin]", e);
      }
    });
    const rail = el("div", { class: "rail" },
      action("play", "play", "Play", () => {
        stopPreview(true);
        r.play(item.uri, "discover");
      }),
      action("preview", "preview", "Preview", () => (preview?.node === node ? stopPreview() : startPreview(node))),
      save,
      ...(mix ? [action("tracks", "playlists", "Tracks", () => openFeed(item))] : []),
    );
    const node = el("section", { class: "reskin-reel", "data-kind": kind, "aria-label": item.name }, card, rail);
    node.style.setProperty("--art", bg(item.img));
    node._item = item;
    node._wake = () => {
      if (node._woken) return;
      node._woken = true;
      // Start downloading its first canvas, so it's ready when you get there.
      canvasesFor(item).then((list) => list[0] && canvasBytes(list[0])).catch(() => {});
      if (mix) coversOf(item.uri).then((urls) => {
        a.style.backgroundImage = bg(urls[0] || item.img);
        b.style.backgroundImage = bg(urls[1] || urls[0] || item.img);
      });
      Promise.resolve(r.service("LibraryAPI")?.contains?.(item.uri))
        .then((res) => setSaved(save, Array.isArray(res) ? !!res[0] : !!res))
        .catch(() => {});
    };
    // Films: each canvas plays twice, then the next one.
    let films = null;
    let at = 0;
    let plays = 0;
    const active = () => node.hasAttribute("data-active");
    const loadFilms = async () => {
      if (films) return;
      films = [];
      films = await canvasesFor(item).catch(() => []);
      for (at = 0; at < films.length; at++) if (await mount(film, films[at])) break;
      if (at >= films.length) return;
      if (active()) film.play().catch(() => {});
    };
    film.addEventListener("playing", () => node.setAttribute("data-film", ""));
    film.addEventListener("error", () => filmErrors.push({ uri: item.uri, code: film.error?.code, message: film.error?.message }));
    film.addEventListener("ended", async () => {
      if (++plays < 2 || films.length < 2) {
        film.currentTime = 0;
        if (active()) film.play().catch(() => {});
        return;
      }
      plays = 0;
      at = (at + 1) % films.length;
      if (await mount(film, films[at]) && active()) film.play().catch(() => {});
    });
    // The film runs only while the pick is on screen.
    node._show = (on) => {
      if (on) {
        loadFilms();
        if (film.readyState >= 2) film.play().catch(() => {});
      } else {
        film.pause();
      }
    };
    return node;
  }
  const setSaved = (btn, on) => {
    btn.setAttribute("aria-pressed", String(on));
    btn.querySelector("b").innerHTML = r.icon(on ? "likedFill" : "liked", 22);
    btn.lastChild.textContent = on ? "Saved" : "Save";
  };

  let page = null;
  function render() {
    const feed = el("div", { class: "reskin-feed", tabindex: "-1" });
    const auto = { on: r.load("discover-autopreview", false) };
    const toggle = el("button", { type: "button", class: "toggle", "aria-pressed": String(auto.on), title: "Preview each pick as it comes into view", on: { click: () => {
      auto.on = !auto.on;
      r.save("discover-autopreview", auto.on);
      toggle.setAttribute("aria-pressed", String(auto.on));
      if (auto.on && current) startPreview(current);
      else if (!auto.on) stopPreview();
    } } }, "Auto-preview", el("i"));
    const prev = el("button", { type: "button", "aria-label": "Previous pick", html: r.icon("up", 18), on: { click: () => step(-1) } });
    const next = el("button", { type: "button", "aria-label": "Next pick", html: r.icon("down", 18), on: { click: () => step(1) } });
    const dots = el("div", { class: "dots", "aria-hidden": "true" });
    const chrome = el("div", { class: "reskin-feed-chrome" },
      el("div", { class: "bar" }, el("h1", {}, "Discover"), toggle),
      el("div", { class: "nav" }, prev, dots, next),
    );
    feed.append(chrome);
    page = { node: feed };

    let reels = [];
    let current = null;
    let timer = 0;
    const step = (dir) => {
      const i = reels.indexOf(current) + dir;
      reels[Math.max(0, Math.min(reels.length - 1, i))]?.scrollIntoView({ behavior: r.reducedMotion() ? "auto" : "smooth" });
    };
    const activate = (node) => {
      if (node === current) return;
      current?.removeAttribute("data-active");
      current?._show(false);
      current = node;
      node.setAttribute("data-active", "");
      node._wake();
      node._show(true);
      reels[reels.indexOf(node) + 1]?._wake();
      const i = reels.indexOf(node);
      prev.disabled = i <= 0;
      next.disabled = i >= reels.length - 1;
      // Ten dots at most, sliding along with you.
      const from = Math.max(0, Math.min(i - 4, reels.length - 10));
      dots.replaceChildren(...reels.slice(from, from + 10).map((_, k) => el("span", from + k === i ? { "data-on": "" } : {})));
      clearTimeout(timer);
      if (auto.on) {
        // Wait until you stop on a pick, so flicking past doesn't start one.
        timer = setTimeout(() => current === node && startPreview(node).then((ok) => ok || stopPreview()), 600);
      } else if (preview && preview.node !== node) {
        stopPreview();
      }
    };
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) activate(e.target);
    }, { root: feed, threshold: 0.6 });
    feed.addEventListener("keydown", (e) => {
      if (e.target.closest("input, textarea")) return;
      if (["ArrowDown", "PageDown", "j"].includes(e.key)) (e.preventDefault(), step(1));
      if (["ArrowUp", "PageUp", "k"].includes(e.key)) (e.preventDefault(), step(-1));
      if (e.key === "p" && current) preview?.node === current ? stopPreview() : startPreview(current);
    });
    page.leave = () => {
      clearTimeout(timer);
      current?._show(false);
      stopPreview();
    };

    picks().then((items) => {
      if (page?.node !== feed) return;
      if (!items.length) {
        feed.append(el("div", { class: "hint" }, "Open Home once and Discover fills in with the mixes Spotify made for you."));
        return;
      }
      reels = items.map(reel);
      feed.append(...reels);
      reels.forEach((n) => io.observe(n));
      // Back from a track feed: the same pick, not the first.
      const back = resumeAt && reels.find((n) => n._item.uri === resumeAt);
      resumeAt = null;
      if (back) {
        back.scrollIntoView({ behavior: "auto" });
        activate(back);
      } else {
        activate(reels[0]);
      }
      feed.focus({ preventScroll: true });
    });
  }

  // The feed is exactly as tall as the visible part of the main view, so
  // each pick fills it; the floating player keeps its room at the bottom.
  const size = () => {
    const view = document.querySelector(".main-view-container__scroll-node > [data-overlayscrollbars-viewport]") || document.getElementById("main-view");
    const player = document.querySelector("div:has(> [data-testid=now-playing-bar])");
    if (!page || !view) return;
    const box = view.getBoundingClientRect();
    page.node.style.setProperty("--feed-h", box.height + "px");
    const p = player?.getBoundingClientRect();
    const floats = p && p.top < box.bottom && p.bottom > box.top;
    page.node.style.setProperty("--feed-bottom", (floats ? box.bottom - p.top + 24 : 40) + "px");
  };
  window.addEventListener("resize", size);

  // ---- Report ------------------------------------------------------------
  // Ctrl+Shift+Option+D (or Ctrl+Shift+Cmd+D) copies what Discover sees (on Home: the rows, the video
  // row's markup and the video's data) so a broken selector can be fixed
  // from facts instead of guesses. Nothing leaves the computer.
  const report = () => {
    const home = document.querySelector("[data-testid=home-page]");
    const trim = (html) => html.replace(/<path[^>]*>/g, "").replace(/<svg[\s\S]*?<\/svg>/g, "<svg/>").replace(/\s(class|style)="[^"]*"/g, "").slice(0, 9000);
    const out = {
      path: r.path(),
      stored: { videos: videos.map((v) => ({ uri: v.uri, name: v.name, video: v.video ? v.video.slice(0, 160) : "", poster: !!v.poster })), shelves: harvest.shelves.length },
      player: (() => {
        const names = new Set();
        for (let o = player(); o && o !== Object.prototype; o = Object.getPrototypeOf(o)) for (const k of Object.getOwnPropertyNames(o)) names.add(k);
        return [...names].filter((k) => k !== "constructor" && typeof player()?.[k] === "function").slice(0, 80);
      })(),
      // What the page is made of (for views like Discover Weekly's feed).
      testids: [...new Set([...document.querySelectorAll("#main [data-testid]")].map((e) => e.getAttribute("data-testid")))].slice(0, 120),
      // The page's outline: what holds what, by test id and heading, so a
      // page can be restyled from facts. Long lists show their first items.
      outline: (() => {
        const lines = [];
        const walk = (e, d) => {
          if (lines.length > 260 || d > 9) return;
          const id = e.getAttribute("data-testid");
          const label = e.getAttribute("aria-label");
          const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ").slice(0, 40);
          const head = /^H[1-3]$/.test(e.tagName) ? e.textContent.trim().slice(0, 50) : "";
          const st = getComputedStyle(e);
          lines.push(" ".repeat(d) + e.tagName.toLowerCase() + (id ? "#" + id : "") + (label ? `[${label.slice(0, 40)}]` : "") +
            (st.display === "flex" || st.display === "grid" ? " {" + st.display + (st.flexDirection === "column" ? " col" : "") + "}" : "") +
            ` ${Math.round(e.getBoundingClientRect().height)}px` + (head || own ? ` "${head || own}"` : "") + (e.children.length ? ` (${e.children.length})` : ""));
          const kids = [...e.children].filter((k) => !["svg", "path", "script", "style"].includes(k.tagName.toLowerCase()));
          const many = kids.length > 6 && !id?.match(/page|header|action-bar/);
          (many ? kids.slice(0, 3) : kids).forEach((k) => walk(k, d + 1));
          if (many) lines.push(" ".repeat(d + 1) + `… ${kids.length - 3} more`);
        };
        const main = document.querySelector("#main-view main");
        if (main) walk(main, 0);
        return lines.join("\n");
      })(),
      previewLog,
      filmErrors,
      canvasErrors: r.canvas.errors,
      liveVideos: [...document.querySelectorAll("video")].filter((v) => !v.closest(".reskin-banner, .reskin-reel")).map((v) => ({
        testid: v.closest("[data-testid]")?.getAttribute("data-testid"), ready: v.readyState, w: v.videoWidth, h: v.videoHeight,
        paused: v.paused, drm: !!v.mediaKeys, capture: typeof v.captureStream,
      })),
      films: [...document.querySelectorAll(".reskin-reel .film")].map((f) => ({
        reel: f.closest(".reskin-reel")?.getAttribute("aria-label"), src: (f.currentSrc || f.src || "").slice(0, 100),
        ready: f.readyState, network: f.networkState, paused: f.paused, shown: f.hasAttribute("data-ready"), error: f.error?.code ?? null,
      })),
      videos: [...document.querySelectorAll("video")].map((v) => ({ src: (v.currentSrc || v.src || "").slice(0, 160), testid: v.closest("[data-testid]")?.getAttribute("data-testid") })),
      state: (() => { const st = pstate(); return st ? { keys: Object.keys(st), context: st.context?.uri, item: st.item?.uri, isPaused: st.isPaused } : null; })(),
    };
    if (home) {
      out.videosOnHome = [...home.querySelectorAll("video")].map((v) => ({
        src: (v.currentSrc || v.src || "").slice(0, 120), poster: (v.poster || "").slice(0, 120),
        row: v.closest("[data-testid=component-shelf], section")?.getAttribute("aria-label") || v.closest("section")?.tagName || "",
        attrs: [...v.attributes].map((a) => a.name + "=" + a.value.slice(0, 60)),
        fiber: (() => {
          const urls = [];
          const seen = new Set();
          const walk = (o, d) => {
            if (typeof o === "string") return /^https?:|^spotify:/.test(o) && urls.length < 40 && !urls.includes(o) && urls.push(o.slice(0, 140));
            if (!o || typeof o !== "object" || d > 5 || seen.has(o) || o instanceof Node || o.$$typeof) return;
            seen.add(o);
            for (const k in o) if (k !== "children" && k !== "_owner") try { walk(o[k], d + 1); } catch {}
          };
          for (let n = v, i = 0; n && i < 10; n = n.parentElement, i++) {
            const key = Object.keys(n).find((k) => k.startsWith("__reactFiber$"));
            for (let f = key ? n[key] : null, j = 0; f && j < 4; f = f.return, j++) walk(f.memoizedProps, 0);
          }
          return urls;
        })(),
      }));
      out.rows = [...home.querySelectorAll("section, [data-testid=component-shelf]")].slice(0, 30).map((sec) => ({
        tag: sec.tagName, testid: sec.getAttribute("data-testid"), label: sec.getAttribute("aria-label"),
        moved: sec.hasAttribute("data-reskin-moved"), videos: sec.querySelectorAll("video").length,
        cards: sec.querySelectorAll("[data-encore-id=card]").length, links: sec.querySelectorAll('a[href^="/playlist/"], a[href^="/album/"]').length,
      }));
      const row = home.querySelector("[data-reskin-moved]") || home.querySelector("video")?.closest("section");
      out.movedRowItems = row ? cardsIn(row).map(({ node, ...it }) => it) : null;
      out.movedRowHTML = row ? trim(row.outerHTML) : null;
    }
    return JSON.stringify(out, null, 1);
  };
  // Ctrl+Shift+D, with Option or Cmd as well (either works). Listened for on
  // the window, before Spotify's own shortcuts can swallow it.
  window.addEventListener("keydown", async (e) => {
    if (!(e.ctrlKey && e.shiftKey && (e.altKey || e.metaKey) && (e.code === "KeyD" || e.key?.toLowerCase() === "d"))) return;
    e.preventDefault();
    e.stopPropagation();
    share(report() + (homeReport && !document.querySelector("[data-testid=home-page]") ? "\n\nFROM HOME:\n" + homeReport : ""));
  }, true);
  async function share(text) {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      const ta = Object.assign(document.createElement("textarea"), { value: text });
      document.body.append(ta);
      ta.select();
      ok = document.execCommand("copy");
      ta.remove();
    }
    if (ok) {
      const toast = el("div", { style: "position:fixed;z-index:9999;left:50%;top:24px;translate:-50% 0;padding:10px 16px;border-radius:12px;background:#1c1c1f;color:#fff;font:600 13px system-ui;box-shadow:0 10px 30px rgba(0,0,0,.5)" },
        "Reskin report copied — paste it to Claude");
      document.body.append(toast);
      setTimeout(() => toast.remove(), 2500);
      return;
    }
    // Copying was refused: show it, selected, to copy by hand (Cmd+C).
    const box = el("textarea", { readonly: "", style: "width:100%;height:60vh;background:#0c0c0d;color:#ddd;border:0;border-radius:10px;padding:10px;font:12px ui-monospace,monospace" });
    box.value = text;
    const shade = el("div", { style: "position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(0,0,0,.6)", on: { click: (ev) => ev.target === shade && shade.remove() } },
      el("div", { style: "width:min(760px,90vw);padding:16px;border-radius:16px;background:#1c1c1f;color:#fff;font:600 13px system-ui;display:grid;gap:10px" },
        "Copy this (Cmd+C), paste it to Claude, then click outside to close.", box));
    document.body.append(shade);
    box.focus();
    box.select();
  }

  r.observe(() => {
    readHome();
    const main = document.querySelector("#main-view main");
    if (r.path() !== PATH || !main) {
      if (page) {
        page.leave?.();
        page.node.remove();
        page = null;
      }
      return;
    }
    if (!page) render();
    if (page.node.parentElement !== main) main.append(page.node);
    main.closest("#main-view")?.style.setProperty("container", "reskin-main / inline-size");
    size();
  });
});
