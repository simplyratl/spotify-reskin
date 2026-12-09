// Adds tabs to artist pages: Overview, Albums, Singles and EPs,
// Compilations and Appears on, each opening Spotify's own page for it.
r.define("artist-tabs", (r) => {
  const tabs = [
    ["Overview", ""],
    ["Albums", "/discography/album"],
    ["Singles and EPs", "/discography/single"],
    ["Compilations", "/discography/compilation"],
    ["Appears on", "/appears-on"],
  ];
  r.style(
    "artist-tabs",
    `.reskin-artist-tabs {
  display: flex; gap: 4px; flex-wrap: wrap; padding: 4px var(--content-spacing, 24px) 20px; margin: 0;
  border-bottom: 1px solid color-mix(in srgb, var(--reskin-text, #fff) 10%, transparent); margin-bottom: 20px;
}
.reskin-artist-tabs button {
  font: 600 14px/1 var(--encore-body-font-stack, sans-serif); color: var(--reskin-subtext, #b3b3b3); cursor: pointer;
  padding: 9px 14px; border-radius: 999px; border: 0; background: transparent;
}
.reskin-artist-tabs button:hover { color: var(--reskin-text, #fff); background: color-mix(in srgb, var(--reskin-text, #fff) 8%, transparent); }
.reskin-artist-tabs button[aria-current=page] { color: var(--reskin-text, #fff); background: color-mix(in srgb, var(--reskin-text, #fff) 14%, transparent); }
.reskin-artist-tabs button:focus-visible { outline: 2px solid var(--reskin-accent, #1ed760); outline-offset: 2px; }`,
  );

  r.observe(() => {
    const m = /^\/artist\/([A-Za-z0-9]+)(\/.*)?$/.exec(r.path());
    const page = document.querySelector("#main-view [data-testid=artist-page]");
    if (!m || !page) return;
    const base = "/artist/" + m[1];
    const rest = (m[2] || "").replace(/\/all$/, "");
    // The overview has its content under the action bar; the other pages
    // start with a header row (the artist's name), and the tabs go under it.
    const anchor =
      page.querySelector("div:has(> div > [data-testid=action-bar]) ~ .contentSpacing") ||
      page.firstElementChild?.nextElementSibling;
    if (!anchor) return;
    const sig = base + rest;
    let nav = page.querySelector(".reskin-artist-tabs");
    if (nav && nav.dataset.sig === sig && nav.nextElementSibling === anchor) return;
    nav?.remove();
    nav = document.createElement("nav");
    nav.className = "reskin-artist-tabs";
    nav.dataset.sig = sig;
    for (const [label, suffix] of tabs) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      if (rest === suffix) b.setAttribute("aria-current", "page");
      b.addEventListener("click", () => r.navigate(base + suffix));
      nav.appendChild(b);
    }
    anchor.parentElement.insertBefore(nav, anchor);
  });
});
