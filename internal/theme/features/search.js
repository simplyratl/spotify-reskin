// A nicer search: a quiet, rounded search field; the dropdown under it
// (recent searches and suggestions) becomes a dark glass panel with quiet
// headings and rounded rows; and the Browse all tiles are darkened and
// rounded to match the theme.
r.define("search", (r) => {
  const NAV = "#global-nav-bar";
  r.style(
    "search",
    `/* The field: a quiet, rounded, macOS-like search field. */
${NAV} form[role=search] { max-width: 520px !important; margin-inline: auto !important; }
${NAV} form[role=search] input {
  height: 40px !important; min-height: 0 !important; border-radius: 12px !important; border: 0 !important;
  background: rgba(255,255,255,.065) !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.05) !important;
  font-size: 14px !important; font-weight: 450 !important; color: var(--reskin-text, #f5f5f7) !important;
  backdrop-filter: none !important; -webkit-backdrop-filter: none !important;
  transition: background-color .12s, box-shadow .12s !important;
}
${NAV} form[role=search] input::placeholder { color: var(--reskin-subtext, #8e8e93) !important; }
${NAV} form[role=search] input:hover { background: rgba(255,255,255,.085) !important; }
${NAV} form[role=search] input:focus {
  background: rgba(255,255,255,.1) !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.14) !important; outline: none !important;
}
${NAV} form[role=search] svg { color: var(--reskin-subtext, #8e8e93) !important; }
${NAV} form[role=search] :is(button, div):has(> svg):not(:has(input)) { opacity: .8; }

/* The dropdown: the same glass panel as menus. */
[data-reskin-searchpop] {
  background: rgba(20,20,23,.9) !important; backdrop-filter: blur(22px) saturate(140%) !important; -webkit-backdrop-filter: blur(22px) saturate(140%) !important;
  border: 1px solid rgba(255,255,255,.07) !important; border-radius: 14px !important; padding: 6px !important; margin-top: 6px !important;
  box-shadow: 0 24px 60px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.05) !important; overflow: hidden auto !important;
  animation: reskin-searchpop .16s cubic-bezier(.2,.8,.2,1);
}
/* Spotify draws its own grey box inside; only our panel should show. */
[data-reskin-searchpop] :is(div, ul, ol, section, nav):not([data-reskin-searchrow]):not([data-reskin-searchrow] *) {
  background-color: transparent !important; box-shadow: none !important; border-color: transparent !important;
}
/* The keyboard hint in the field ("⌘ L") sat on a fading patch that no
   longer matches the field; it goes. */
${NAV} form[role=search] :is(div, span):has(> kbd), ${NAV} form[role=search] kbd { display: none !important; }
[data-reskin-searchpop] h2, [data-reskin-searchpop] h3 {
  font-size: 12px !important; font-weight: 650 !important; letter-spacing: .02em !important; text-transform: uppercase;
  color: var(--reskin-subtext, #8e8e93) !important; margin: 10px 12px 6px !important;
}
[data-reskin-searchpop] [data-reskin-searchrow] { border-radius: 12px !important; transition: background-color .1s ease-out !important; }
[data-reskin-searchpop] [data-reskin-searchrow]:hover { background-color: rgba(255,255,255,.07) !important; }
[data-reskin-searchpop] [data-reskin-searchrow] img { border-radius: 8px; }
/* Browse all: the category tiles are darkened and rounded to match the
   theme instead of shouting in full colour. */
[data-reskin-tile] {
  background-image: linear-gradient(160deg, rgba(12,12,14,.25), rgba(12,12,14,.55)) !important;
  border-radius: 16px !important; overflow: hidden !important; transition: filter .12s ease-out !important;
}
[data-reskin-tile]:hover { filter: brightness(1.12); }
[data-reskin-tile] :is(span, h2, h3, p) { letter-spacing: -.02em; }
@keyframes reskin-searchpop { from { opacity: 0; translate: 0 -4px; } }
@media (prefers-reduced-motion: reduce) { [data-reskin-searchpop] { animation: none; } }`,
  );

  // The dropdown: the floating box near the search field that lists things
  // with pictures. Its rows: each link or option inside it.
  const mark = () => {
    const form = document.querySelector(`${NAV} form[role=search]`);
    if (!form) return;
    const scope = form.parentElement?.parentElement || form;
    for (const el of scope.querySelectorAll("div, ul, [role=listbox]")) {
      if (el.hasAttribute("data-reskin-searchpop") || el.contains(form) || el.closest("[data-reskin-searchpop]")) continue;
      const pos = getComputedStyle(el).position;
      if ((pos === "absolute" || pos === "fixed") && el.offsetHeight > 120 && el.querySelector("img")) {
        el.setAttribute("data-reskin-searchpop", "");
      }
    }
    for (const pop of document.querySelectorAll("[data-reskin-searchpop]")) {
      for (const row of pop.querySelectorAll("[role=option], [role=row], li, a[href]:has(img)")) {
        if (!row.closest("[data-reskin-searchrow]") && !row.hasAttribute("data-reskin-searchrow")) row.setAttribute("data-reskin-searchrow", "");
      }
    }
  };
  // On the search page: the big coloured tiles (an inline background colour
  // and a picture).
  const tiles = () => {
    if (!r.path().startsWith("/search")) return;
    for (const el of document.querySelectorAll('#main-view [style*="background-color"]:not([data-reskin-tile])')) {
      if (el.offsetHeight > 80 && el.querySelector("img")) el.setAttribute("data-reskin-tile", "");
    }
  };
  r.observe(() => (mark(), tiles()));
  document.addEventListener("focusin", (e) => e.target.closest?.(`${NAV} form[role=search]`) && setTimeout(mark, 120));
});
