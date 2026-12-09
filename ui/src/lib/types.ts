// Mirrors the Go theme format (internal/theme). Every field is optional:
// an empty value keeps Spotify's own look.

export const PALETTE_KEYS = [
  "background",
  "frame",
  "library",
  "surface",
  "highlight",
  "press",
  "text",
  "subtext",
  "border",
  "accent",
  "accentHighlight",
  "accentPress",
  "accentText",
  "negative",
  "warning",
  "positive",
  "announcement",
] as const;

export type PaletteKey = (typeof PALETTE_KEYS)[number];
export type Palette = Partial<Record<PaletteKey, string>>;

export type Layout = {
  librarySide?: "left" | "right";
  playerPosition?: "bottom" | "top";
  navPosition?: "top" | "bottom";
  playerInfoSide?: "left" | "right";
  playerStyle?: "docked" | "floating";
  glass?: boolean;
  ambientGlow?: number;
  typeCues?: boolean;
  pageLayout?: "classic" | "split";
  pageTint?: boolean;
  libraryFilters?: "chips" | "list";
  libraryRows?: "default" | "compact";
  searchAlign?: "center" | "left";
  performance?: "auto" | "lite" | "full";
  panelGap?: number;
  panelRadius?: number;
  panelBorder?: number;
  coverRadius?: number;
  buttonRadius?: number;
  playerHeight?: number;
  progressHeight?: number;
  font?: string;
  titleFont?: string;
  backgroundImage?: string;
  backgroundBlur?: number;
  backgroundDim?: number;
  panelOpacity?: number;
  shadows?: boolean;
  hideScrollbars?: boolean;
  reduceMotion?: boolean;
};

export type Theme = {
  name: string;
  description?: string;
  author?: string;
  scheme?: "dark" | "light" | "";
  colors: Palette;
  variables?: Record<string, string>;
  hide?: string[];
  features?: string[];
  layout: Layout;
  css?: string;
};

/** A theme as listed by `reskin list --json`. */
export type ThemeItem = Theme & {
  id: string;
  builtin: boolean;
  dir?: string;
  applied: boolean;
  userCss: string;
};

export type HideElement = { id: string; group: string; label: string; selector: string };

export type Status = {
  found: boolean;
  error?: string;
  version?: string;
  kind?: string;
  appsDir?: string;
  readOnly: boolean;
  patched: boolean;
  state?: { theme: string; spotifyVersion: string; appliedAt: string };
  dataDir: string;
  themeDir: string;
};

/** A built-in behaviour change, as listed by `reskin features --json`. */
export type Feature = { id: string; label: string; description: string };

export type StudioState = { status: Status; themes: ThemeItem[]; elements: HideElement[]; features: Feature[] };

/** The single-file format used for export and import. */
export type ThemeFile = Theme & { $schema?: string; format?: "spotify-reskin/1" };
