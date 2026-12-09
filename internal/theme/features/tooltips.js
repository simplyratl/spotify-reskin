// One clean tooltip instead of a box in a box. Spotify wraps each tooltip's
// text in several boxes, some with their own background. This marks the box
// that holds the text (data-reskin-tip) and the boxes around it
// (data-reskin-tipwrap); the theme draws only the first and clears the rest.
r.define("tooltips", (r) => {
  // Real tooltips only. Spotify's submenus use the same popup library as
  // its tooltips (data-tippy-root), so those roots are left out, and so is
  // anything you can click or type in.
  const ROOT = "[role=tooltip], .encore-tooltip, [data-encore-id=tooltip]";
  r.observe(() => {
    for (const root of document.querySelectorAll(ROOT)) {
      // The outermost of the set only.
      if (root.parentElement?.closest(ROOT)) continue;
      if (root.closest("#context-menu, [data-tippy-root]:has([role=menu], [role=menuitem])") || root.querySelector("button, a, input, [role=menu], [role=menuitem], li")) continue;
      const text = root.textContent.trim();
      if (!text || root.getAttribute("data-reskin-tiptext") === text) continue;
      root.setAttribute("data-reskin-tiptext", text);
      // The deepest box that still holds all the text.
      let tip = root;
      for (let n = root; n; ) {
        const next = [...n.children].find((c) => c.textContent.trim() === text);
        if (!next) break;
        tip = n = next;
      }
      // Text that sits in an inline span gets its parent box instead, so the
      // label is drawn as a box and not as a highlighted run of text.
      if (tip !== root && getComputedStyle(tip).display === "inline" && tip.parentElement) tip = tip.parentElement;
      for (const el of [root, ...root.querySelectorAll("*")]) {
        el.removeAttribute("data-reskin-tip");
        el.removeAttribute("data-reskin-tipwrap");
      }
      for (let n = tip.parentElement; n && root.contains(n); n = n.parentElement) n.setAttribute("data-reskin-tipwrap", "");
      // Boxes inside the label (other than small keys like shortcuts) too.
      for (const el of tip.querySelectorAll("div, span")) if (!el.matches("kbd, kbd *")) el.setAttribute("data-reskin-tipwrap", "");
      tip.setAttribute("data-reskin-tip", "");
    }
  });
});

