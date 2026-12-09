// Replaces the library sidebar with a short, quiet list of links (Home,
// Discover, Search, then the parts of your library), and gives each part of
// the library a page of its own in the main view: Recents, Playlists, Albums,
// Artists and Podcasts. Liked Songs and Episodes open Spotify's own pages.
// Pinned items and your playlists fold out under their own rows.
r.define("library-nav", (r) => {
  const base = "/reskin/library/";
  const { el } = r;
  // Library filter ids, as Spotify's LibraryAPI numbers them.
  const parts = {
    recents: { title: "Recents", filter: null },
    playlists: { title: "Playlists", filter: "2" },
    albums: { title: "Albums", filter: "0" },
    artists: { title: "Artists", filter: "1" },
    podcasts: { title: "Podcasts", filter: "3" },
  };
  const sorts = [
    ["6", "Recents"],
    ["1", "Recently added"],
    ["0", "A–Z"],
  ];
  const links = [
    ["Home", "/", "home"],
    r.has("discover") ? ["Discover", "/reskin/discover", "discover"] : null,
    ["Search", "/search", "search"],
    "Library",
    ["Pins", null, "pin", "pins"],
    ["Recents", base + "recents", "recents"],
    ["Liked Songs", "/collection/tracks", "liked"],
    ["Playlists", base + "playlists", "playlists", "playlists"],
    ["Albums", base + "albums", "albums"],
    ["Artists", base + "artists", "artists"],
    ["Podcasts", base + "podcasts", "podcasts"],
    ["Episodes", "/collection/your-episodes", "episodes"],
  ].filter(Boolean);
  const open = r.load("library-nav-open", { playlists: false, pins: true });

  r.style(
    "library-nav",
    `/* Home lives in the sidebar now, so the top bar's Home button goes. */
[data-testid=home-button], #global-nav-bar :is(div, span):has(> [data-testid=home-button]):not(:has(form)) { display: none !important; }
#Desktop_LeftSidebar_Id > nav > :not(.reskin-libnav) { display: none !important; }
#Desktop_LeftSidebar_Id > nav { display: flex !important; flex-direction: column; }
.reskin-libnav {
  --ease: cubic-bezier(.2, .8, .2, 1);
  container: reskin-libnav / inline-size; position: relative; flex: 1; overflow-y: auto; padding: 14px 12px 24px;
  display: flex; flex-direction: column; gap: 1px; font-family: var(--encore-body-font-stack, sans-serif);
}
.reskin-libnav .label {
  margin: 22px 12px 6px; font-size: 12px; font-weight: 600; letter-spacing: .01em;
  color: color-mix(in srgb, var(--reskin-subtext, #a1a1a8) 80%, transparent);
}
.reskin-libnav .row { position: relative; display: flex; align-items: center; }
.reskin-libnav .link {
  position: relative; z-index: 1; flex: 1; min-width: 0; display: flex; align-items: center; gap: 13px; height: 36px; padding: 0 12px;
  border: 0; border-radius: 9px; background: transparent; color: var(--reskin-subtext, #a1a1a8);
  font-family: inherit; font-size: 14px; font-weight: 500; letter-spacing: -.005em; text-align: left;
  cursor: pointer; white-space: nowrap; -webkit-app-region: no-drag;
  transition: color .12s var(--ease), transform .12s var(--ease);
}
.reskin-libnav .link span { overflow: hidden; text-overflow: ellipsis; }
.reskin-libnav .link svg { flex: 0 0 20px; transition: color .12s var(--ease); }
.reskin-libnav .link:hover, .reskin-libnav .link[aria-current=page] { color: var(--reskin-text, #fff); }
.reskin-libnav .link:active { transform: scale(.98); }
.reskin-libnav .link[aria-current=page] svg { color: var(--reskin-accent, #1ed760); }
.reskin-libnav .link:focus-visible, .reskin-libnav .fold:focus-visible { outline: 2px solid var(--reskin-accent, #1ed760); outline-offset: -2px; }
.reskin-libnav .fold {
  position: absolute; right: 4px; z-index: 2; width: 28px; height: 28px; display: grid; place-items: center;
  border: 0; border-radius: 7px; background: transparent; color: var(--reskin-subtext, #a1a1a8); cursor: pointer; -webkit-app-region: no-drag;
  transition: color .12s, background-color .12s;
}
.reskin-libnav .fold:hover { color: var(--reskin-text, #fff); background: color-mix(in srgb, var(--reskin-text, #fff) 8%, transparent); }
.reskin-libnav .fold svg { transition: transform .2s var(--ease); }
.reskin-libnav .row[data-open] .fold svg { transform: rotate(90deg); }
/* The highlight slides from one link to the next. */
.reskin-libnav .marker {
  position: absolute; left: 12px; right: 12px; top: 0; height: 36px; border-radius: 9px; pointer-events: none; opacity: 0;
  background: color-mix(in srgb, var(--reskin-text, #fff) 8%, transparent);
  transition: transform .24s var(--ease), opacity .12s, height .15s;
}
.reskin-libnav .hover {
  position: absolute; left: 12px; right: 12px; top: 0; height: 36px; border-radius: 9px; pointer-events: none; opacity: 0;
  background: color-mix(in srgb, var(--reskin-text, #fff) 4%, transparent);
  transition: transform .14s var(--ease), opacity .12s;
}
/* Folding lists: pinned items, your playlists. */
.reskin-libnav .sub {
  display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows .26s var(--ease), opacity .18s;
}
.reskin-libnav .sub[data-open] { grid-template-rows: 1fr; opacity: 1; }
.reskin-libnav .sub > div { overflow: hidden; display: flex; flex-direction: column; gap: 2px; padding: 2px 0 6px 14px; }
.reskin-libnav .sub .link { height: 44px; gap: 12px; font-size: 14px; font-weight: 450; padding: 0 10px; }
.reskin-libnav .sub .art {
  flex: 0 0 32px; height: 32px; border-radius: 6px; box-shadow: 0 2px 6px rgba(0,0,0,.3); background: color-mix(in srgb, var(--reskin-text, #fff) 10%, transparent) center / cover;
}
.reskin-libnav .sub .art[data-type=artist] { border-radius: 50%; }
.reskin-libnav .sub .art.liked { background-image: linear-gradient(135deg, #450af5, #8e8ee5 60%, #c4efd9); }
.reskin-libnav .sub .more { color: color-mix(in srgb, var(--reskin-subtext, #a1a1a8) 75%, transparent); font-size: 13px; height: 36px; }
@container reskin-libnav (max-width: 140px) {
  .reskin-libnav .link { justify-content: center; padding: 0; }
  .reskin-libnav .link span, .reskin-libnav .label, .reskin-libnav .fold, .reskin-libnav .sub { display: none; }
}
@media (prefers-reduced-motion: reduce) { .reskin-libnav * { transition: none !important; } }

.reskin-libpage { padding: 72px var(--content-spacing, 32px) 140px; font-family: var(--encore-body-font-stack, sans-serif); color: var(--reskin-text, #fff); }
.reskin-libpage header { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 28px; }
.reskin-libpage h1 { margin: 0; font-size: 34px; font-weight: 700; letter-spacing: -.025em; line-height: 1.1; }
.reskin-libpage header p { margin: 6px 0 0; color: var(--reskin-subtext, #a1a1a8); font-size: 13px; }
.reskin-libpage .tools { display: flex; align-items: center; gap: 2px; padding: 3px; border-radius: 999px; background: color-mix(in srgb, var(--reskin-text, #fff) 6%, transparent); }
.reskin-libpage .tools button {
  border: 0; border-radius: 999px; padding: 6px 13px; font-family: inherit; font-size: 12px; font-weight: 600; cursor: pointer;
  background: transparent; color: var(--reskin-subtext, #a1a1a8); transition: background-color .12s, color .12s;
}
.reskin-libpage .tools button:hover { color: var(--reskin-text, #fff); }
.reskin-libpage .tools button[aria-pressed=true] { background: color-mix(in srgb, var(--reskin-text, #fff) 14%, transparent); color: var(--reskin-text, #fff); }
.reskin-libpage .tools input {
  height: 28px; width: 150px; margin-left: 4px; padding: 0 12px; border-radius: 999px; font-family: inherit; font-size: 13px;
  border: 0; background: transparent; color: inherit; outline: none;
}
.reskin-libpage .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(164px, 1fr)); gap: 6px 10px; }
.reskin-libpage .card {
  position: relative; display: flex; flex-direction: column; gap: 3px; padding: 10px; border-radius: 12px; cursor: pointer;
  border: 0; background: transparent; color: inherit; text-align: left; font: inherit; min-width: 0;
  transition: background-color .12s;
}
.reskin-libpage .card:hover { background: color-mix(in srgb, var(--reskin-text, #fff) 5%, transparent); }
.reskin-libpage .card:focus-visible { outline: 2px solid var(--reskin-accent, #1ed760); }
.reskin-libpage .art {
  position: relative; aspect-ratio: 1; width: 100%; margin-bottom: 9px; border-radius: 8px; overflow: hidden;
  background: color-mix(in srgb, var(--reskin-text, #fff) 8%, transparent) center / cover no-repeat;
  box-shadow: 0 6px 20px rgba(0,0,0,.3); transition: transform .22s cubic-bezier(.2,.8,.2,1), box-shadow .22s;
}
.reskin-libpage .card:hover .art { transform: translateY(-3px); box-shadow: 0 14px 34px rgba(0,0,0,.45); }
.reskin-libpage .art.liked { background-image: linear-gradient(135deg, #450af5, #8e8ee5 60%, #c4efd9); }
.reskin-libpage .card[data-type=artist] .art { border-radius: 50%; }
.reskin-libpage .name { font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.reskin-libpage .sub { font-size: 12.5px; color: var(--reskin-subtext, #a1a1a8); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.reskin-libpage .play {
  position: absolute; right: 18px; top: calc(100% - 104px); width: 42px; height: 42px; border-radius: 50%; border: 0;
  display: grid; place-items: center; cursor: pointer; opacity: 0; transform: translateY(6px) scale(.9);
  transition: opacity .12s, transform .2s cubic-bezier(.3,1.4,.5,1);
  background: var(--reskin-text, #fff); color: #000; box-shadow: 0 8px 18px rgba(0,0,0,.4);
}
.reskin-libpage .card:hover .play, .reskin-libpage .play:focus-visible { opacity: 1; transform: none; }
.reskin-libpage .play:active { transform: scale(.92); }
.reskin-libpage .empty { color: var(--reskin-subtext, #a1a1a8); padding: 40px 0; }`,
  );

  const subtitleOf = (item) => {
    switch (item.type) {
      case "playlist":
        return item.madeForName ? "For " + item.madeForName : item.owner?.name || "Playlist";
      case "album":
        return (item.artists || []).map((a) => a.name).join(", ");
      case "artist":
        return "Artist";
      case "show":
        return item.publisher || "Podcast";
      default:
        return item.type ? item.type[0].toUpperCase() + item.type.slice(1) : "";
    }
  };
  const isLiked = (item) => item.type === "collection" || /:collection$/.test(item.uri);

  async function loadAll(filter, sort, max = 2000) {
    const lib = r.service("LibraryAPI");
    if (!lib) throw new Error("library not available");
    const items = [];
    for (let offset = 0; offset < max; offset += 200) {
      const res = await lib.getContents({ filters: filter ? [filter] : [], sortOrder: sort, offset, limit: 200 });
      items.push(...(res.items || []));
      if (items.length >= (res.totalLength ?? 0) || !res.items?.length) break;
    }
    return items.filter((i) => i.type !== "folder" && i.canView !== false);
  }

  function card(item, i) {
    const art = el("div", { class: "art" + (isLiked(item) ? " liked" : "") });
    const img = r.image(item.images?.[0]?.url);
    if (img) art.style.backgroundImage = `url("${img.replace(/"/g, "")}")`;
    const play = el("button", {
      type: "button",
      class: "play",
      "aria-label": "Play " + item.name,
      html: r.icon("play", 20),
      on: { click: (e) => (e.stopPropagation(), r.play(item.uri, "your_library")) },
    });
    const c = el(
      "div",
      { class: "card", role: "link", tabindex: "0", "data-type": item.type, "data-reskin-rise": "", on: {
        click: () => r.navigate(r.pathOf(item.uri)),
        keydown: (e) => e.key === "Enter" && r.navigate(r.pathOf(item.uri)),
      } },
      art,
      el("div", { class: "name", title: item.name }, item.name),
      el("div", { class: "sub" }, subtitleOf(item)),
      play,
    );
    c.style.setProperty("--i", Math.min(i, 24));
    return c;
  }

  let page = null; // { key, node, sort, query, items }
  async function render(key) {
    const part = parts[key];
    const node = el("section", { class: "reskin-libpage", "data-part": key });
    page = { key, node, sort: r.load("library-sort:" + key, "6"), query: "", items: [] };
    const count = el("p");
    const grid = el("div", { class: "grid" });
    const draw = () => {
      const q = page.query.trim().toLowerCase();
      const shown = q ? page.items.filter((i) => (i.name + " " + subtitleOf(i)).toLowerCase().includes(q)) : page.items;
      grid.replaceChildren(...(shown.length ? shown.map(card) : [el("div", { class: "empty" }, page.items.length ? "Nothing matches." : "Nothing here yet.")]));
      count.textContent = page.items.length === 1 ? "1 item" : page.items.length + " items";
    };
    const sortButtons = sorts.map(([id, label]) =>
      el("button", { type: "button", "aria-pressed": String(id === page.sort), on: { click: async () => {
        page.sort = id;
        r.save("library-sort:" + key, id);
        sortButtons.forEach((b, i) => b.setAttribute("aria-pressed", String(sorts[i][0] === id)));
        page.items = await loadAll(part.filter, id);
        draw();
      } } }, label),
    );
    const search = el("input", { type: "search", placeholder: "Filter", "aria-label": "Filter " + part.title, on: {
      input: (e) => { page.query = e.target.value; draw(); },
    } });
    node.append(
      el("header", {}, el("div", {}, el("h1", {}, part.title), count), el("div", { class: "tools" }, ...sortButtons, search)),
      grid,
    );
    try {
      page.items = await loadAll(part.filter, page.sort);
    } catch (e) {
      console.warn("[reskin]", e);
    }
    if (page?.node === node) draw();
  }

  // The folding lists under Pins and Playlists, filled from the library.
  const folds = {};
  async function fillFolds() {
    let all = [];
    let playlists = [];
    try {
      [all, playlists] = await Promise.all([loadAll(null, "6", 400), loadAll("2", "6", 400)]);
    } catch (e) {
      return console.warn("[reskin]", e);
    }
    const pins = all.filter((i) => i.pinned);
    const fill = (id, items, limit) => {
      const box = folds[id];
      if (!box) return;
      const kids = items.slice(0, limit).map((item) => {
        const art = el("span", { class: "art" + (isLiked(item) ? " liked" : ""), "data-type": item.type });
        const img = r.image(item.images?.[0]?.url);
        if (img) art.style.backgroundImage = `url("${img.replace(/"/g, "")}")`;
        const to = r.pathOf(item.uri);
        const b = el("button", { type: "button", class: "link", "data-to": to, title: item.name, on: { click: () => r.navigate(to) } }, art, el("span", {}, item.name));
        return b;
      });
      if (items.length > limit && id === "playlists") {
        kids.push(el("button", { type: "button", class: "link more", "data-to": base + "playlists", on: { click: () => r.navigate(base + "playlists") } }, el("span", {}, `All ${items.length} playlists`)));
      }
      box.firstChild.replaceChildren(...kids);
      box.closest(".group").hidden = !items.length;
    };
    fill("pins", pins, 12);
    fill("playlists", playlists, 14);
  }

  function buildNav() {
    const list = el("div", { class: "reskin-libnav", role: "navigation", "aria-label": "Main" });
    const marker = el("div", { class: "marker", "aria-hidden": "true" });
    const hover = el("div", { class: "hover", "aria-hidden": "true" });
    list.append(hover, marker);
    for (const link of links) {
      if (typeof link === "string") {
        list.append(el("div", { class: "label" }, link));
        continue;
      }
      const [label, to, ic, fold] = link;
      const row = el("div", { class: "row" });
      const box = fold ? el("div", { class: "sub" }, el("div")) : null;
      const toggle = () => {
        open[fold] = !open[fold];
        r.save("library-nav-open", open);
        row.toggleAttribute("data-open", open[fold]);
        box.toggleAttribute("data-open", open[fold]);
        chev.setAttribute("aria-label", (open[fold] ? "Hide " : "Show ") + label);
        chev.setAttribute("aria-expanded", String(!!open[fold]));
        setTimeout(place, 380);
      };
      const btn = el("button", { type: "button", class: "link", "data-to": to || "", html: r.icon(ic) + `<span>${label}</span>`, on: { click: () => (to ? r.navigate(to) : toggle()) } });
      row.append(btn);
      if (!fold) {
        list.append(row);
        continue;
      }
      folds[fold] = box;
      const chev = el("button", { type: "button", class: "fold", "aria-expanded": String(!!open[fold]), "aria-label": (open[fold] ? "Hide " : "Show ") + label, html: r.icon("chevron", 16), on: { click: (e) => (e.stopPropagation(), toggle()) } });
      row.append(chev);
      row.toggleAttribute("data-open", !!open[fold]);
      box.toggleAttribute("data-open", !!open[fold]);
      list.append(el("div", { class: "group", hidden: fold === "pins" ? "" : null }, row, box));
    }
    list.addEventListener("pointerover", (e) => {
      const b = e.target.closest(".link");
      if (!b) return (hover.style.opacity = "0");
      hover.style.transform = `translateY(${b.offsetTop + rowTop(b)}px)`;
      hover.style.height = b.offsetHeight + "px";
      hover.style.left = b.getBoundingClientRect().left - list.getBoundingClientRect().left + "px";
      hover.style.opacity = "1";
    });
    list.addEventListener("pointerleave", () => (hover.style.opacity = "0"));
    fillFolds();
    // The library changes when you save or remove something.
    r.service("LibraryAPI")?.getEvents?.()?.addListener?.("update", () => setTimeout(fillFolds, 300));
    return list;
  }
  // offsetTop is relative to the nearest positioned ancestor (.row); add the
  // row's own offset within the list.
  const rowTop = (b) => {
    let y = 0;
    for (let n = b.offsetParent; n && !n.classList.contains("reskin-libnav"); n = n.offsetParent) y += n.offsetTop;
    return y;
  };
  let list = null;
  const place = () => {
    const marker = list?.querySelector(".marker");
    const cur = list?.querySelector(".link[aria-current=page]");
    if (!marker) return;
    if (!cur || !cur.offsetParent) return (marker.style.opacity = "0");
    const x = cur.getBoundingClientRect().left - list.getBoundingClientRect().left;
    marker.style.transform = `translateY(${cur.offsetTop + rowTop(cur)}px)`;
    marker.style.left = x + "px";
    marker.style.height = cur.offsetHeight + "px";
    marker.style.opacity = "1";
  };

  let lastPath = null;
  r.observe(() => {
    const path = r.path();
    const nav = document.querySelector("#Desktop_LeftSidebar_Id > nav");
    if (nav) {
      list = nav.querySelector(":scope > .reskin-libnav");
      if (!list) {
        list = buildNav();
        nav.append(list);
        lastPath = null;
      }
      if (path !== lastPath) {
        lastPath = path;
        // The most specific link wins: a playlist under Playlists marks the
        // playlist, not the Playlists row.
        let best = null;
        for (const b of list.querySelectorAll(".link[data-to]")) {
          const to = b.dataset.to;
          if (!to) continue;
          const on = to === "/" ? path === "/" : path === to || path.startsWith(to + "/");
          if (on && b.offsetParent && (!best || to.length > best.dataset.to.length)) best = b;
        }
        for (const b of list.querySelectorAll(".link[aria-current]")) if (b !== best) b.removeAttribute("aria-current");
        best?.setAttribute("aria-current", "page");
        place();
      }
    }
    // The library pages.
    const key = path.startsWith(base) ? path.slice(base.length).split("/")[0] : null;
    const main = document.querySelector("#main-view main");
    if (!key || !parts[key] || !main) {
      if (page) {
        page.node.remove();
        page = null;
      }
      return;
    }
    if (!page || page.key !== key) {
      page?.node.remove();
      render(key);
    }
    if (page.node.parentElement !== main) main.append(page.node);
  });
  window.addEventListener("resize", place);
});
