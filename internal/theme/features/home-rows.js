// Lets you reorder and hide the rows on the home page. Edit opens a small
// panel listing the rows by name: drag one, or use its arrows, to move it,
// and its switch to show or hide it. Home changes behind the panel as you
// go. Rows are only ever reordered and hidden with CSS, so Spotify's own
// page is never rearranged. Kept on this computer.
r.define("home-rows", (r) => {
  const { el } = r;
  const SHELF = "[data-testid=component-shelf]";
  const state = r.load("home-rows", { order: [], hidden: [], names: {} });
  state.names ||= {};
  let panel = null;

  const keyOf = (s) => {
    const a = s.querySelector('a[href^="/section/"]');
    if (a) return "section:" + a.getAttribute("href").slice("/section/".length);
    const label = s.getAttribute("aria-label");
    return label ? "label:" + label.trim() : null;
  };
  // A row's name as its heading reads ("Made For Rażna", "Recents").
  const nameOf = (s) => {
    const parts = [...s.querySelectorAll("[data-reskin-kicker], [data-reskin-title], h2")].map((e) => e.textContent.trim()).filter(Boolean);
    return [...new Set(parts)].join(" ") || s.getAttribute("aria-label") || "Row";
  };
  const selectorOf = (k) =>
    k.startsWith("section:")
      ? `${SHELF}:has(a[href=${r.quote("/section/" + k.slice(8))}])`
      : `${SHELF}[aria-label=${r.quote(k.slice(6))}]`;

  const render = () => {
    let css = `${SHELF} { order: 10000; }
#reskin-home-edit {
  position: fixed; z-index: 40; padding: 7px 14px; -webkit-app-region: no-drag; border-radius: 999px; font: 600 13px/1 var(--encore-body-font-stack, sans-serif);
  color: var(--reskin-text, #fff); background: color-mix(in srgb, var(--reskin-surface, #2a2a2a) 70%, transparent);
  border: 1px solid color-mix(in srgb, var(--reskin-text, #fff) 14%, transparent); backdrop-filter: blur(24px) saturate(170%); cursor: pointer;
}
#reskin-home-head #reskin-home-edit { position: static; backdrop-filter: none; border: 0; }
#reskin-home-edit:focus-visible, .reskin-rows-panel button:focus-visible { outline: 2px solid var(--reskin-accent, #1ed760); outline-offset: 2px; }

.reskin-rows-panel {
  position: fixed; z-index: 60; width: 320px; max-height: min(560px, 70vh); display: flex; flex-direction: column;
  border-radius: 16px; overflow: hidden; color: var(--reskin-text, #fff); font: 500 13px/1.3 var(--encore-body-font-stack, sans-serif);
  background: color-mix(in srgb, var(--reskin-surface, #1c1c1f) 88%, transparent); backdrop-filter: blur(30px) saturate(170%);
  border: 1px solid color-mix(in srgb, var(--reskin-text, #fff) 10%, transparent); box-shadow: 0 24px 60px rgba(0,0,0,.5);
  transform-origin: top right; animation: reskin-rows-in .22s cubic-bezier(.2,.8,.2,1);
}
@keyframes reskin-rows-in { from { opacity: 0; transform: translateY(-6px) scale(.97); } }
@media (prefers-reduced-motion: reduce) { .reskin-rows-panel { animation: none; } }
.reskin-rows-panel header { display: flex; align-items: center; justify-content: space-between; padding: 14px 14px 8px 16px; }
.reskin-rows-panel header b { font-size: 14px; font-weight: 650; }
.reskin-rows-panel header button { border: 0; background: none; color: var(--reskin-subtext, #8e8e93); font: inherit; font-weight: 600; cursor: pointer; padding: 4px 6px; border-radius: 6px; }
.reskin-rows-panel header button:hover { color: var(--reskin-text, #fff); }
.reskin-rows-panel ol { list-style: none; margin: 0; padding: 0 6px 8px; overflow-y: auto; }
.reskin-rows-panel li {
  display: flex; align-items: center; gap: 6px; height: 40px; padding: 0 6px 0 4px; border-radius: 10px; cursor: grab;
  transition: background-color .15s, opacity .2s;
}
.reskin-rows-panel li:hover { background: color-mix(in srgb, var(--reskin-text, #fff) 6%, transparent); }
.reskin-rows-panel li[data-dragging] { opacity: .4; }
.reskin-rows-panel li[data-over=above] { box-shadow: inset 0 2px 0 var(--reskin-accent, #1ed760); }
.reskin-rows-panel li[data-over=below] { box-shadow: inset 0 -2px 0 var(--reskin-accent, #1ed760); }
.reskin-rows-panel li .grip { width: 14px; color: var(--reskin-subtext, #8e8e93); opacity: .6; font-size: 12px; letter-spacing: -2px; text-align: center; }
.reskin-rows-panel li span { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.reskin-rows-panel li[data-hidden] span { color: var(--reskin-subtext, #8e8e93); }
.reskin-rows-panel li button { border: 0; background: none; padding: 0; cursor: pointer; color: var(--reskin-subtext, #8e8e93); display: grid; place-items: center; width: 26px; height: 26px; border-radius: 8px; }
.reskin-rows-panel li button:hover:not(:disabled) { color: var(--reskin-text, #fff); background: color-mix(in srgb, var(--reskin-text, #fff) 8%, transparent); }
.reskin-rows-panel li button:disabled { opacity: .25; cursor: default; }
.reskin-rows-panel li .move { opacity: 0; }
.reskin-rows-panel li:hover .move, .reskin-rows-panel li .move:focus-visible { opacity: 1; }
.reskin-rows-panel li .switch { width: 30px; }
.reskin-rows-panel li .switch i { position: relative; width: 26px; height: 15px; border-radius: 99px; background: color-mix(in srgb, var(--reskin-text, #fff) 22%, transparent); transition: background-color .2s; }
.reskin-rows-panel li .switch i::after { content: ""; position: absolute; top: 2px; left: 2px; width: 11px; height: 11px; border-radius: 50%; background: #fff; transition: transform .25s cubic-bezier(.2,.8,.2,1); }
.reskin-rows-panel li .switch[aria-checked=true] i { background: var(--reskin-accent, #1ed760); }
.reskin-rows-panel li .switch[aria-checked=true] i::after { transform: translateX(11px); }
`;
    state.order.forEach((k, i) => {
      css += `${selectorOf(k)} { order: ${i}; }\n`;
    });
    if (state.hidden.length) css += `:is(${state.hidden.map(selectorOf).join(",\n")}) { display: none !important; }\n`;
    r.style("home-rows", css);
  };

  // Every row Home has, in the order they are shown now, with names.
  const rows = () => {
    const shelves = [...document.querySelectorAll("[data-testid=home-page] " + SHELF)].filter((s) => !s.hasAttribute("data-reskin-moved"));
    const rank = (k) => (state.order.includes(k) ? state.order.indexOf(k) : 10000);
    const seen = new Set();
    return shelves
      .map((s, i) => ({ k: keyOf(s), i, s }))
      .filter((x) => x.k && !seen.has(x.k) && seen.add(x.k))
      .sort((a, b) => rank(a.k) - rank(b.k) || a.i - b.i)
      .map((x) => {
        // Hidden rows show no heading, so their names are remembered.
        if (!state.hidden.includes(x.k)) state.names[x.k] = nameOf(x.s);
        return { k: x.k, name: state.names[x.k] || nameOf(x.s) };
      });
  };
  const commit = () => {
    r.save("home-rows", state);
    render();
    fill();
  };
  const move = (k, to) => {
    const keys = rows().map((x) => x.k).filter((x) => x !== k);
    keys.splice(Math.max(0, Math.min(to, keys.length)), 0, k);
    state.order = keys;
    commit();
  };

  // ---- The panel -----------------------------------------------------------
  const iconButton = (cls, icon, label, fn) =>
    el("button", { type: "button", class: cls, "aria-label": label, title: label, html: r.icon(icon, 16), on: { click: (e) => (e.stopPropagation(), fn()) } });
  let dragging = null;
  const fill = () => {
    if (!panel) return;
    const list = panel.querySelector("ol");
    const all = rows();
    list.replaceChildren(...all.map(({ k, name }, i) => {
      const hidden = state.hidden.includes(k);
      const sw = el("button", { type: "button", class: "switch", role: "switch", "aria-checked": String(!hidden), "aria-label": (hidden ? "Show " : "Hide ") + name, on: { click: () => {
        state.hidden = hidden ? state.hidden.filter((x) => x !== k) : [...state.hidden, k];
        commit();
      } } }, el("i"));
      const up = iconButton("move", "up", "Move up", () => move(k, i - 1));
      const down = iconButton("move", "down", "Move down", () => move(k, i + 1));
      up.disabled = i === 0;
      down.disabled = i === all.length - 1;
      const li = el("li", { draggable: "true", ...(hidden ? { "data-hidden": "" } : {}), on: {
        dragstart: (e) => {
          dragging = k;
          li.setAttribute("data-dragging", "");
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", name);
        },
        dragend: () => {
          dragging = null;
          for (const x of list.children) x.removeAttribute("data-over"), x.removeAttribute("data-dragging");
        },
        dragover: (e) => {
          if (!dragging || dragging === k) return;
          e.preventDefault();
          const box = li.getBoundingClientRect();
          for (const x of list.children) if (x !== li) x.removeAttribute("data-over");
          li.setAttribute("data-over", e.clientY < box.top + box.height / 2 ? "above" : "below");
        },
        dragleave: () => li.removeAttribute("data-over"),
        drop: (e) => {
          e.preventDefault();
          const from = dragging;
          if (!from || from === k) return;
          const keys = all.map((x) => x.k).filter((x) => x !== from);
          keys.splice(keys.indexOf(k) + (li.getAttribute("data-over") === "below" ? 1 : 0), 0, from);
          state.order = keys;
          commit();
        },
      } }, el("b", { class: "grip", "aria-hidden": "true" }, "⋮⋮"), el("span", { title: name }, name), up, down, sw);
      return li;
    }));
  };
  const place = () => {
    const edit = document.getElementById("reskin-home-edit");
    if (!panel || !edit) return;
    const b = edit.getBoundingClientRect();
    panel.style.top = b.bottom + 8 + "px";
    panel.style.right = Math.max(12, window.innerWidth - b.right) + "px";
  };
  const close = () => {
    panel?.remove();
    panel = null;
    document.getElementById("reskin-home-edit")?.setAttribute("aria-expanded", "false");
  };
  const open = () => {
    const reset = el("button", { type: "button", on: { click: () => {
      state.order = [];
      state.hidden = [];
      commit();
    } } }, "Reset");
    const done = el("button", { type: "button", on: { click: close } }, "Done");
    panel = el("div", { class: "reskin-rows-panel", role: "dialog", "aria-label": "Edit home" },
      el("header", {}, el("b", {}, "Home rows"), el("div", {}, reset, done)), el("ol"));
    document.body.append(panel);
    document.getElementById("reskin-home-edit")?.setAttribute("aria-expanded", "true");
    fill();
    place();
  };
  document.addEventListener("pointerdown", (e) => {
    if (panel && !panel.contains(e.target) && e.target.id !== "reskin-home-edit") close();
  }, true);
  document.addEventListener("keydown", (e) => e.key === "Escape" && panel && close());

  // ---- The Edit button -------------------------------------------------------
  // In Home's own header when the home feature is on; otherwise in the top
  // bar, next to the profile button. The top bar is a native window-drag
  // strip, which swallows clicks unless the button is marked no-drag.
  const sync = () => {
    let edit = document.getElementById("reskin-home-edit");
    const home = document.querySelector("[data-testid=home-page]");
    const main = document.getElementById("main-view");
    if (!home || !main) {
      edit?.remove();
      close();
      return;
    }
    if (!edit) {
      edit = el("button", { type: "button", id: "reskin-home-edit", title: "Reorder or hide home rows", "aria-expanded": "false", on: { click: () => (panel ? close() : open()) } });
    }
    const slot = document.querySelector("#reskin-home-head .tools");
    if (slot) {
      if (edit.parentElement !== slot) slot.append(edit);
      edit.classList.add("quiet");
      if (edit.textContent !== "Edit") edit.textContent = "Edit";
      edit.style.top = edit.style.right = "";
    } else {
      if (edit.parentElement !== document.body) document.body.append(edit);
      edit.classList.remove("quiet");
      if (edit.textContent !== "Edit home") edit.textContent = "Edit home";
      const avatar = document.querySelector("[data-testid=user-widget-link]")?.getBoundingClientRect();
      const box = main.getBoundingClientRect();
      edit.style.top = (avatar?.width ? avatar.top + avatar.height / 2 - edit.offsetHeight / 2 : box.top + 12) + "px";
      edit.style.right = (avatar?.width ? window.innerWidth - avatar.left + 12 : window.innerWidth - box.right + 20) + "px";
    }
    place();
  };

  render();
  r.observe(sync);
  window.addEventListener("resize", sync);
});
