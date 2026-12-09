// Gentle motion everywhere: pages fade in as you open them (not Home), menus pop
// open, buttons give under the pointer and the player eases from one song to the next. Nothing is hidden
// by the stylesheet, so if a Spotify update breaks a selector the page simply
// shows without the animation. Off when the system asks for reduced motion.
r.define("motion", (r) => {
  const ease = "cubic-bezier(.2, .8, .2, 1)";
  const spring = "cubic-bezier(.3, 1.35, .5, 1)";
  r.style(
    "motion",
    `/* scale and translate, never transform: Spotify places menus and dialogs
   with a transform, and animating transform threw them in from the corner. */
@keyframes reskin-pop { from { opacity: 0; scale: .97; translate: 0 -4px; } }
@keyframes reskin-fade { from { opacity: 0; } }
@media (prefers-reduced-motion: no-preference) {
  #context-menu [role=menu]:not([role=menu] [role=menu]) { animation: reskin-pop .18s ${ease}; transform-origin: top center; }
  [role=dialog] { animation: reskin-pop .26s ${ease}; }

  /* Cards lift a little under the pointer; their cover leads. */
  [data-encore-id=card] { transition: background-color .12s ease-out !important; }
  [data-encore-id=card] [data-testid=card-image],
  [data-encore-id=card] div:has(> div > [data-testid=card-image]) { transition: transform .22s ${ease}, box-shadow .22s ${ease} !important; }
  [data-encore-id=card]:hover div:has(> div > [data-testid=card-image]) { transform: translateY(-4px); box-shadow: 0 16px 36px rgba(0,0,0,.45); }
  [data-encore-id=card] [data-testid=play-button] { transition: transform .2s ${spring}, opacity .12s !important; }

  /* Buttons give a little when pressed. */
  #main-view button, [data-testid=now-playing-bar] button, #global-nav-bar button { transition: transform .12s ${ease}, color .1s, background-color .1s, opacity .1s; }
  #main-view button:active, [data-testid=now-playing-bar] button:active, #global-nav-bar button:active { transform: scale(.94); }
  [data-testid=control-button-playpause]:hover { transform: scale(1.06); }
  [data-testid=control-button-playpause]:active { transform: scale(.92); }

  /* Track rows and shortcuts fade their hover instead of snapping. */
  [data-testid=tracklist-row], [data-testid=shortcut-background], [data-encore-id=listRow] { transition: background-color .1s ease-out !important; }
}
/* Home loads its rows in pieces; anything fading them in as they arrive
   stutters while the page is still being built, so Home just appears. */
[data-testid=home-page] :is(section, [data-testid=component-shelf], [data-encore-id=card], [data-testid=grid-container] > *, [data-testid=shortcut-background]) {
  animation: none !important;

}`,
  );
  if (r.reducedMotion()) return;

  // Pages: a short fade up whenever the page changes.
  // Nothing animates on scroll: Spotify recreates track rows and cards as
  // you scroll, and animating them made scrolling stutter. Only the page
  // itself fades in, once, with transform and opacity (cheap to animate).
  let path = null;
  let cover = "";
  r.observe(() => {
    const now = r.path();
    if (now !== path) {
      const first = path === null;
      path = now;
      // Home is skipped: it builds itself in pieces and a fade on top of
      // that stutters. Elsewhere it is opacity only, the cheapest to draw.
      const main = document.querySelector("#main-view main");
      if (main && !first && now !== "/" && !main.querySelector("[data-testid=home-page]")) {
        main.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: ease });
      }
    }

    // A song title that doesn't fit fades out at its end; one that fits shows
    // whole (the fade is drawn only where this marks it).
    for (const link of document.querySelectorAll("[data-testid=now-playing-widget-v2] [data-testid=context-item-link]")) {
      const clip = link.parentElement?.parentElement?.parentElement;
      if (!clip) continue;
      const over = clip.scrollWidth > clip.clientWidth + 1 || link.scrollWidth > link.clientWidth + 1 ||
        link.getBoundingClientRect().width > clip.getBoundingClientRect().width + 1;
      if (over !== clip.hasAttribute("data-reskin-clip")) clip.toggleAttribute("data-reskin-clip", over);
    }

    // The song in the player eases in when it changes.
    const img = document.querySelector("[data-testid=now-playing-bar] [data-testid=cover-art-image]");
    const src = img?.getAttribute("src") || "";
    if (src && src !== cover) {
      const had = cover;
      cover = src;
      const widget = document.querySelector("[data-testid=now-playing-widget-v2]");
      if (had && widget) {
        widget.animate(
          [{ opacity: 0, transform: "translateX(-8px)" }, { opacity: 1, transform: "none" }],
          { duration: 480, easing: ease },
        );
      }
    }
  });
});
