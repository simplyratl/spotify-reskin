import { PALETTE_KEYS, type Palette, type PaletteKey, type Theme, type ThemeFile, type ThemeItem } from "./types";

const or = (v: string | undefined, fallback: string) => (v && v.trim() ? v : fallback);
const mix = (a: string, pct: number, b: string) => `color-mix(in srgb, ${a} ${pct}%, ${b})`;

/** Fills empty palette slots exactly like the Go generator does (theme.resolved). */
export function resolvePalette(c: Palette): Required<Palette> {
  const background = or(c.background, "#121212");
  const text = or(c.text, "#ffffff");
  const accent = or(c.accent, "#1ed760");
  const subtext = or(c.subtext, mix(text, 70, background));
  return {
    background,
    text,
    accent,
    frame: or(c.frame, mix(background, 55, "#000")),
    library: or(c.library, background),
    surface: or(c.surface, mix(background, 90, text)),
    highlight: or(c.highlight, mix(background, 92, text)),
    press: or(c.press, mix(background, 70, "#000")),
    subtext,
    border: or(c.border, mix(background, 85, text)),
    accentHighlight: or(c.accentHighlight, mix(accent, 85, "#fff")),
    accentPress: or(c.accentPress, mix(accent, 85, "#000")),
    accentText: or(c.accentText, "#000000"),
    negative: or(c.negative, "#f3727f"),
    warning: or(c.warning, "#ffa42b"),
    positive: or(c.positive, accent),
    announcement: or(c.announcement, "#539df5"),
  };
}

export const PALETTE_LABELS: Record<PaletteKey, { label: string; hint: string }> = {
  background: { label: "Background", hint: "Main view and panels" },
  frame: { label: "Frame", hint: "Window edge, top bar, player bar" },
  library: { label: "Library", hint: "Library sidebar" },
  surface: { label: "Surface", hint: "Menus, popups, cards" },
  highlight: { label: "Hover", hint: "Hovered rows and cards" },
  press: { label: "Pressed", hint: "Pressed rows" },
  text: { label: "Text", hint: "Titles, icons" },
  subtext: { label: "Secondary text", hint: "Artists, descriptions" },
  border: { label: "Dividers", hint: "Lines and outlines" },
  accent: { label: "Accent", hint: "Play button, active items, progress" },
  accentHighlight: { label: "Accent hover", hint: "" },
  accentPress: { label: "Accent pressed", hint: "" },
  accentText: { label: "Text on accent", hint: "Icon on the play button" },
  negative: { label: "Error", hint: "" },
  warning: { label: "Warning", hint: "" },
  positive: { label: "Success", hint: "" },
  announcement: { label: "Info", hint: "" },
};

export const PRIMARY_KEYS: PaletteKey[] = ["background", "text", "accent"];

export function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/[\s_]+/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 48) || "theme"
  );
}

export function uniqueId(base: string, taken: Set<string>) {
  const id = slugify(base);
  if (!taken.has(id)) return id;
  for (let i = 2; ; i++) if (!taken.has(`${id}-${i}`)) return `${id}-${i}`;
}

/** The editable theme held in the studio. userCss is kept separately from theme.css. */
export type Draft = Theme & { userCss: string };

export function draftFrom(item: ThemeItem): Draft {
  return {
    name: item.name,
    description: item.description ?? "",
    author: item.author ?? "",
    scheme: item.scheme || "dark",
    colors: { ...item.colors },
    variables: { ...(item.variables ?? {}) },
    hide: [...(item.hide ?? [])],
    features: [...(item.features ?? [])],
    layout: { ...item.layout },
    css: item.css ?? "",
    userCss: item.userCss ?? "",
  };
}

/** Removes empty values so saved and exported files stay small. */
export function clean(d: Draft): Draft {
  const colors: Palette = {};
  for (const k of PALETTE_KEYS) if (d.colors[k]?.trim()) colors[k] = d.colors[k]!.trim();
  const layout = Object.fromEntries(
    Object.entries(d.layout).filter(([, v]) => v !== undefined && v !== "" && v !== false && v !== null),
  );
  return { ...d, colors, layout };
}

export function toExportFile(d: Draft): ThemeFile {
  const c = clean(d);
  const css = [c.css, c.userCss].filter((s) => s && s.trim()).join("\n\n");
  const out: ThemeFile = { format: "spotify-reskin/1", name: c.name, description: c.description, author: c.author, scheme: c.scheme, colors: c.colors, layout: c.layout };
  if (c.hide?.length) out.hide = c.hide;
  if (c.features?.length) out.features = c.features;
  if (c.variables && Object.keys(c.variables).length) out.variables = c.variables;
  if (css) out.css = css;
  return out;
}

/** Parses an imported file: a reskin export or a plain theme.json. */
export function parseImport(text: string, fallbackName: string): Draft {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("This file is not valid JSON. Import a .json theme exported from reskin, or a theme.json.");
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("This file does not contain a theme.");
  const t = raw as Partial<ThemeFile> & { userCss?: string };
  const colors = t.colors && typeof t.colors === "object" ? t.colors : {};
  if (!t.colors && !t.layout && !t.hide && !t.css) {
    throw new Error("No colours, layout or CSS found. Is this a spotify-reskin theme?");
  }
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  return {
    name: str(t.name) || fallbackName,
    description: str(t.description),
    author: str(t.author),
    scheme: t.scheme === "light" ? "light" : "dark",
    colors: Object.fromEntries(Object.entries(colors).filter(([k, v]) => (PALETTE_KEYS as readonly string[]).includes(k) && typeof v === "string")),
    variables: t.variables && typeof t.variables === "object" ? (t.variables as Record<string, string>) : {},
    hide: Array.isArray(t.hide) ? t.hide.filter((x): x is string => typeof x === "string") : [],
    // Only ids: a theme switches built-in features on, it never carries code.
    features: Array.isArray(t.features) ? t.features.filter((x): x is string => typeof x === "string" && /^[a-z-]{1,40}$/.test(x)) : [],
    layout: t.layout && typeof t.layout === "object" ? t.layout : {},
    css: str(t.css),
    userCss: str(t.userCss),
  };
}

/** Downscales an image file to a JPEG data URL so themes stay small enough to share. */
export async function imageToDataUrl(file: File, maxSide = 1920): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export const BLANK_DRAFT: Draft = {
  name: "Untitled",
  description: "",
  author: "",
  scheme: "dark",
  colors: { background: "#16161d", text: "#ececf1", accent: "#f2a900", accentText: "#16161d" },
  variables: {},
  hide: [],
  features: [],
  layout: {},
  css: "",
  userCss: "",
};
