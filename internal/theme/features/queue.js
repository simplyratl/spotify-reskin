// A calmer queue: the Queue / Recently played tabs become a small segmented
// control, section headings quiet down, rows get compact and rounded, and
// promotion cards (like the invitation to start a Jam) are hidden.
r.define("queue", (r) => {
  const P = "#Desktop_PanelContainer_Id";
  const ease = "cubic-bezier(.2, .8, .2, 1)";
  r.style(
    "queue",
    `/* Tabs: a segmented control instead of underlined words. */
${P} [role=tablist] {
  display: inline-flex !important; gap: 2px !important; padding: 3px !important; border-radius: 999px !important;
  background: rgba(255,255,255,.06) !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.05) !important; border: 0 !important;
}
${P} [role=tablist] [role=tab] {
  height: 28px !important; min-height: 0 !important; padding: 0 14px !important; border-radius: 999px !important; border: 0 !important;
  font-size: 13px !important; font-weight: 600 !important; color: var(--reskin-subtext, #8e8e93) !important; box-shadow: none !important;
  background: transparent !important; transition: background-color .12s, color .12s !important;
}
${P} [role=tablist] [role=tab] *, ${P} [role=tablist] [role=tab]::after, ${P} [role=tablist] [role=tab]::before { border: 0 !important; box-shadow: none !important; }
${P} [role=tablist] [role=tab]::after, ${P} [role=tablist] [role=tab]::before { display: none !important; }
${P} [role=tablist] [role=tab]:hover { color: var(--reskin-text, #fff) !important; }
${P} [role=tablist] [role=tab][aria-selected=true] { background: rgba(255,255,255,.14) !important; color: var(--reskin-text, #fff) !important; }

/* Section headings: small and quiet. */
${P} h2 { font-size: 13px !important; font-weight: 650 !important; letter-spacing: .01em !important; color: var(--reskin-subtext, #8e8e93) !important; }
${P} h2 * { color: inherit !important; font: inherit !important; }

/* Rows: compact and rounded, with a quick hover. */
${P} :is([data-testid=tracklist-row], [data-encore-id=listRow]) {
  border-radius: 10px !important; transition: background-color .1s ease-out !important;
}
${P} :is([data-testid=tracklist-row], [data-encore-id=listRow]) img { border-radius: 6px !important; }
${P} :is([data-testid=tracklist-row], [data-encore-id=listRow]) :is(a, span, div)[data-encore-id=text] { letter-spacing: 0 !important; }

/* Promotions go. */
${P} [data-reskin-promo] { display: none !important; }
@media (prefers-reduced-motion: reduce) { ${P} * { transition: none !important; } }`,
  );

  // A promotion: a box with its own background holding a big primary
  // button (like "Start a Jam") and no songs.
  r.observe(() => {
    const panel = document.querySelector(P);
    if (!panel) return;
    for (const btn of panel.querySelectorAll("[data-encore-id=buttonPrimary]:not([data-testid=play-button])")) {
      for (let n = btn.parentElement, i = 0; n && n !== panel && i < 6; n = n.parentElement, i++) {
        if (n.querySelector("[role=row], [data-testid=tracklist-row], [data-encore-id=listRow], [role=tablist]")) break;
        const bg = getComputedStyle(n).backgroundColor;
        if (bg && bg !== "transparent" && !/rgba\(.*,\s*0\)$/.test(bg)) {
          n.setAttribute("data-reskin-promo", "");
          break;
        }
      }
    }
  });
});
