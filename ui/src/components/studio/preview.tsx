import {
  Bell,
  ChevronLeft,
  ChevronRight,
  CirclePlus,
  House,
  LayoutGrid,
  ListMusic,
  Maximize2,
  MicVocal,
  MonitorSpeaker,
  PictureInPicture2,
  Play,
  Plus,
  Repeat,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Users,
  Volume2,
} from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";

import { resolvePalette, type Draft } from "@/lib/theme";

const W = 1280;
const H = 780;

type PickCtx = {
  hidden: Set<string>;
  pick: boolean;
  hovered: string | null;
  labels: Record<string, string>;
  toggle: (id: string) => void;
};
const Ctx = createContext<PickCtx>({ hidden: new Set(), pick: false, hovered: null, labels: {}, toggle: () => {} });

/** A part of Spotify a theme can hide. Ids match the Go element registry. */
function El({ id, as: Tag = "div", className, style, children }: { id: string; as?: ElementType; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const { hidden, pick, hovered, labels, toggle } = useContext(Ctx);
  const isHidden = hidden.has(id);
  if (isHidden && !pick) return null;
  const pickStyle: CSSProperties = pick
    ? {
        cursor: "pointer",
        outline: hovered === id ? "2px solid #f2a900" : isHidden ? "1px dashed rgba(242,169,0,.8)" : undefined,
        outlineOffset: 2,
        opacity: isHidden ? 0.28 : undefined,
      }
    : {};
  return (
    <Tag
      data-el={id}
      title={pick ? `${isHidden ? "Show" : "Hide"}: ${labels[id] ?? id}` : undefined}
      className={className}
      style={{ ...style, ...pickStyle }}
      onClick={
        pick
          ? (e: React.MouseEvent) => {
              e.preventDefault();
              e.stopPropagation();
              toggle(id);
            }
          : undefined
      }
    >
      {children}
    </Tag>
  );
}

const LIBRARY = [
  { name: "Liked songs", meta: "Playlist · 812 songs", hue: 255 },
  { name: "Late shift", meta: "Playlist · you", hue: 320 },
  { name: "Sunday dishes", meta: "Playlist · you", hue: 28 },
  { name: "Run club 170", meta: "Playlist · you", hue: 140 },
  { name: "Orla Pike", meta: "Artist", hue: 200, round: true },
  { name: "Night ferry", meta: "Album · Harbour Lights", hue: 220 },
  { name: "Slow mornings", meta: "Playlist · you", hue: 45 },
  { name: "Static bloom", meta: "Album · The Lanterns", hue: 290 },
];
const SHORTCUTS = ["Late shift", "Orla Pike", "Run club 170", "Night ferry", "Sunday dishes", "Static bloom", "Slow mornings", "Daily mix 2"];
const CARDS: { name: string; meta: string; hue: number; kind: "playlist" | "album" | "show" }[] = [
  { name: "Daily mix 1", meta: "Orla Pike, Juno Vale and more", hue: 12, kind: "playlist" },
  { name: "Discover", meta: "New picks every Monday", hue: 170, kind: "playlist" },
  { name: "Night ferry", meta: "2024 · Album", hue: 300, kind: "album" },
  { name: "Daily mix 2", meta: "The Lanterns, Marlow and more", hue: 90, kind: "playlist" },
  { name: "Slow radio", meta: "Podcast · Weekly", hue: 230, kind: "show" },
];

const art = (hue: number) => `linear-gradient(135deg, hsl(${hue} 70% 58%), hsl(${(hue + 50) % 360} 65% 32%))`;

export function Preview({
  draft,
  labels,
  pick,
  onToggleHide,
}: {
  draft: Draft;
  labels: Record<string, string>;
  pick: boolean;
  onToggleHide: (id: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.6);
  const [hovered, setHovered] = useState<string | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setScale(Math.min(width / W, height / H));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const c = resolvePalette(draft.colors);
  const l = draft.layout;
  const hidden = new Set(draft.hide ?? []);
  const gap = l.panelGap ?? 8;
  const radius = l.panelRadius ?? 8;
  const cover = l.coverRadius ?? 4;
  const btn = l.buttonRadius ?? 999;
  const hasImage = !!l.backgroundImage;
  const opacity = l.panelOpacity ?? (hasImage ? 80 : 100);
  const panelBg = (color: string) => (opacity < 100 ? `color-mix(in srgb, ${color} ${opacity}%, transparent)` : color);
  const font = l.font ? `${l.font}, system-ui, sans-serif` : "var(--font-preview), system-ui, sans-serif";
  const titleFont = l.titleFont ? `${l.titleFont}, system-ui, sans-serif` : font;
  const showLibrary = !hidden.has("library") || pick;
  const showRight = !(hidden.has("right-panel") || hidden.has("now-playing-view")) || pick;

  const rows: string[] = [];
  const rowSizes: string[] = [];
  const cols = l.librarySide === "right" ? ["right", "main", "library"] : ["library", "main", "right"];
  const content = `"${cols.join(" ")}"`;
  const push = (area: string, size: string) => {
    rows.push(area);
    rowSizes.push(size);
  };
  if (l.navPosition !== "bottom") push(`"nav nav nav"`, "56px");
  const docked = l.playerStyle !== "floating";
  if (docked && l.playerPosition === "top") push(`"player player player"`, `${l.playerHeight ?? 72}px`);
  push(content, "1fr");
  if (docked && l.playerPosition !== "top") push(`"player player player"`, `${l.playerHeight ?? 72}px`);
  if (l.navPosition === "bottom") push(`"nav nav nav"`, "56px");
  // The floating pill is centred over the main view, as in Spotify.
  const nearW = (l.librarySide === "right" ? showRight : showLibrary) ? 300 + gap : gap;
  const farW = (l.librarySide === "right" ? showLibrary : showRight) ? 300 + gap : gap;
  const pillWidth = Math.min(820, W - nearW - farW - 40);
  const pillCenter = nearW + (W - nearW - farW) / 2;
  const colSize = (k: string) => (k === "main" ? "1fr" : k === "library" ? (showLibrary ? "300px" : "0px") : showRight ? "300px" : "0px");

  const panel: CSSProperties = {
    borderRadius: radius,
    overflow: "hidden",
    boxShadow: [l.panelBorder ? `inset 0 0 0 ${l.panelBorder}px ${c.border}` : "", l.shadows ? "0 8px 24px rgba(0,0,0,.45)" : ""].filter(Boolean).join(", ") || undefined,
    backdropFilter: opacity < 100 ? "blur(24px)" : undefined,
  };

  const progress = l.progressHeight ?? 4;
  const feature = (id: string) => (draft.features ?? []).includes(id);
  const floating = l.playerStyle === "floating";
  const playerH = l.playerHeight ?? (floating ? 64 : 72);
  // Mirrors glass() in internal/theme/layout.go.
  const glass = (tint: number, r: number): CSSProperties => ({
    background: `linear-gradient(180deg, ${mixc(c.text, 4)}, transparent 60%), ${mixc(c.background, tint)}`,
    backdropFilter: "blur(32px) saturate(140%)",
    border: `1px solid ${mixc(c.text, 7)}`,
    boxShadow: "inset 0 1px 0 rgba(255,255,255,.07), 0 18px 48px rgba(0,0,0,.5), 0 2px 8px rgba(0,0,0,.3)",
    borderRadius: r,
  });
  const pill = (r: number): CSSProperties => (l.glass ? { ...glass(70, r), background: mixc(c.text, 6), borderColor: "transparent", boxShadow: "none" } : { background: c.surface });
  const glow = l.ambientGlow && !hasImage
    ? `radial-gradient(70% 55% at 0% 0%, ${mixc(c.accent, Math.floor((l.ambientGlow * 35) / 100))}, transparent), radial-gradient(60% 50% at 100% 100%, ${mixc(c.accent, Math.floor((l.ambientGlow * 20) / 100))}, transparent), `
    : "";

  return (
    <div
      ref={box}
      className="relative h-full w-full overflow-hidden"
      onMouseOver={(e) => setHovered(((e.target as HTMLElement).closest("[data-el]") as HTMLElement | null)?.dataset.el ?? null)}
      onMouseLeave={() => setHovered(null)}
    >
      <Ctx.Provider value={{ hidden, pick, hovered, labels, toggle: onToggleHide }}>
        <div
          aria-label="Preview of Spotify with this theme"
          className="absolute top-1/2 left-1/2 overflow-hidden"
          style={{
            width: W,
            height: H,
            transform: `translate(-50%, -50%) scale(${scale})`,
            borderRadius: 14,
            boxShadow: "0 30px 80px -20px rgba(20,22,18,.55), 0 0 0 1px rgba(0,0,0,.25)",
            fontFamily: font,
            color: c.text,
            colorScheme: draft.scheme === "light" ? "light" : "dark",
          }}
        >
          {/* frame and optional background image */}
          <div className="absolute inset-0" style={{ background: hasImage ? "#000" : `${glow}${c.frame}` }} />
          {hasImage && (
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: `url("${l.backgroundImage}")`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                filter: `blur(${l.backgroundBlur ?? 0}px) brightness(${100 - (l.backgroundDim ?? 40)}%)`,
                transform: (l.backgroundBlur ?? 0) > 0 ? "scale(1.08)" : undefined,
              }}
            />
          )}

          <div
            className="relative grid h-full"
            style={{
              gridTemplateAreas: rows.join(" "),
              gridTemplateRows: rowSizes.join(" "),
              gridTemplateColumns: cols.map(colSize).join(" "),
              columnGap: gap,
              rowGap: gap,
              paddingTop: l.navPosition === "bottom" ? gap : 0,
              paddingRight: gap,
              paddingBottom: gap,
              paddingLeft: gap,
            }}
          >
            {/* top bar */}
            <div className="flex items-center justify-between px-2" style={{ gridArea: "nav" }}>
              <div className="flex w-56 items-center gap-1 pl-14">
                <El id="nav-arrows" className="flex gap-1" style={{ color: c.subtext }}>
                  <ChevronLeft size={22} />
                  <ChevronRight size={22} />
                </El>
              </div>
              <div className="flex items-center gap-2">
                <El id="home-button" className="grid size-11 place-items-center rounded-full" style={pill(999)}>
                  <House size={22} />
                </El>
                <El id="search" className="flex h-11 w-[420px] items-center gap-3 rounded-full px-3.5" style={{ ...pill(999), color: c.subtext }}>
                  <Search size={22} />
                  <span className="flex-1 text-[15px]">What do you want to play?</span>
                  <El id="browse-button" className="border-l pl-3" style={{ borderColor: c.subtext }}>
                    <LayoutGrid size={20} />
                  </El>
                </El>
              </div>
              <div className="flex w-56 items-center justify-end gap-4 pr-1" style={{ color: c.subtext }}>
                {feature("home-rows") && (
                  <span className="rounded-full px-3 py-1.5 text-[12px] font-semibold" style={{ ...pill(999), color: c.text }}>
                    Edit home
                  </span>
                )}
                <El id="whats-new">
                  <Bell size={18} />
                </El>
                <El id="friend-activity">
                  <Users size={18} />
                </El>
                <div className="size-9 rounded-full p-1" style={{ background: c.surface }}>
                  <div className="size-full rounded-full" style={{ background: art(18) }} />
                </div>
              </div>
            </div>

            {/* library */}
            {showLibrary && (
              <El id="library" className="flex min-h-0 flex-col" style={{ gridArea: "library", ...panel, background: l.glass ? mixc(c.library, 90) : panelBg(c.library), ...(l.glass ? { backdropFilter: "blur(40px) saturate(140%)", boxShadow: `inset -1px 0 0 ${mixc(c.text, 8)}` } : {}) }}>
                <div className="flex items-center justify-between px-4 pt-4 pb-2">
                  <span className="text-[15px] font-bold" style={{ fontFamily: titleFont }}>
                    Your Library
                  </span>
                  <span className="flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-bold" style={{ background: c.surface }}>
                    <Plus size={16} /> Create
                  </span>
                </div>
                <El id="library-filters" className="flex gap-2 px-4 py-2">
                  {["Playlists", "Artists", "Albums"].map((x) => (
                    <span key={x} className="rounded-full px-3 py-1 text-[13px]" style={{ background: c.surface }}>
                      {x}
                    </span>
                  ))}
                </El>
                <El id="library-search-sort" className="flex items-center justify-between px-4 py-1 text-[13px]" style={{ color: c.subtext }}>
                  <Search size={16} />
                  <span>Recents</span>
                </El>
                <div className="flex-1 overflow-hidden px-2 pt-1">
                  {LIBRARY.map((it, i) => (
                    <div key={it.name} className="flex items-center gap-3 rounded-md p-2" style={{ background: i === 1 ? c.highlight : undefined }}>
                      <div className="size-12 shrink-0" style={{ background: art(it.hue), borderRadius: it.round ? 999 : cover }} />
                      <div className="min-w-0">
                        <div className="truncate text-[15px]" style={{ color: i === 1 ? c.accent : c.text }}>
                          {it.name}
                        </div>
                        <div className="truncate text-[13px]" style={{ color: c.subtext }}>
                          {it.meta}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <El id="library-footer" className="px-4 py-3 text-[11px]" style={{ color: c.subtext }}>
                  Legal · Privacy · Cookies
                </El>
              </El>
            )}

            {/* main view */}
            <div className="min-h-0 overflow-hidden" style={{ gridArea: "main", ...panel, background: panelBg(c.background) }}>
              <div className="px-6 pt-5" style={{ background: `linear-gradient(${mixc(c.accent, 22)}, transparent 260px)` }}>
                <El id="home-chips" className="flex gap-2 pb-4">
                  {["All", "Music", "Podcasts"].map((x, i) => (
                    <span key={x} className="rounded-full px-3.5 py-1.5 text-[14px]" style={i === 0 ? { background: c.text, color: c.background } : { background: c.surface }}>
                      {x}
                    </span>
                  ))}
                </El>
                <El id="home-ads" className="mb-5 flex h-[120px] items-center gap-5 rounded-lg p-4" style={{ background: c.surface }}>
                  <div className="h-full w-[200px] rounded-md" style={{ background: art(350) }} />
                  <div>
                    <div className="text-[13px]" style={{ color: c.subtext }}>
                      Sponsored
                    </div>
                    <div className="text-[22px] font-bold" style={{ fontFamily: titleFont }}>
                      Winter sessions are here
                    </div>
                    <span className="mt-2 inline-block px-4 py-1.5 text-[14px] font-bold" style={{ background: c.accent, color: c.accentText, borderRadius: btn }}>
                      Listen now
                    </span>
                  </div>
                </El>
                <El id="home-shortcuts" className="grid grid-cols-4 gap-2 pb-6">
                  {SHORTCUTS.map((s, i) => (
                    <div key={s} className="flex h-12 items-center gap-3 overflow-hidden rounded" style={{ background: mixc(c.text, 10) }}>
                      <div className="size-12 shrink-0" style={{ background: art(i * 45), borderRadius: Math.min(cover, 6) }} />
                      <span className="truncate text-[13px] font-bold">{s}</span>
                    </div>
                  ))}
                </El>
              </div>
              <div className="px-6">
                <div className="mb-3 flex items-end justify-between">
                  <span className="text-[22px] font-bold" style={{ fontFamily: titleFont }}>
                    Made for you
                  </span>
                  <span className="text-[13px] font-bold" style={{ color: c.subtext }}>
                    Show all
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-3">
                  {CARDS.map((card, i) => (
                    <div key={card.name} className="rounded-md p-2" style={{ background: i === 1 ? c.highlight : undefined }}>
                      <div
                        className="relative isolate aspect-square"
                        style={{
                          background: l.typeCues && card.kind === "album" ? undefined : art(card.hue),
                          borderRadius: l.typeCues && card.kind === "show" ? 18 : cover,
                          boxShadow: l.typeCues && card.kind === "playlist" ? `0 -5px 0 -3px ${mixc(c.text, 26)}, 0 -10px 0 -6px ${mixc(c.text, 12)}` : undefined,
                        }}
                      >
                        {l.typeCues && card.kind === "album" && (
                          <div
                            aria-hidden
                            className="absolute inset-y-[5%] right-0 aspect-square rounded-full"
                            style={{
                              transform: "translateX(13%)",
                              background: `radial-gradient(circle, ${c.accent} 0 13%, #0b0b0c 13.5% 15%, transparent 15.5%), repeating-radial-gradient(circle, #1b1b1e 0 1.5px, #2a2a2f 1.5px 3px)`,
                              boxShadow: "0 0 0 1px rgba(255,255,255,.08), 0 4px 14px rgba(0,0,0,.5)",
                            }}
                          />
                        )}
                        {l.typeCues && card.kind === "album" && <div aria-hidden className="absolute inset-0" style={{ background: art(card.hue), borderRadius: cover }} />}
                        {i === 1 && (
                          <El id="card-play-buttons" className="absolute right-2 bottom-2 grid size-11 place-items-center shadow-lg" style={{ background: c.accent, color: c.accentText, borderRadius: btn }}>
                            <Play size={20} fill="currentColor" />
                          </El>
                        )}
                      </div>
                      <div className="mt-2 truncate text-[14px]">{card.name}</div>
                      <div className="line-clamp-2 text-[13px]" style={{ color: c.subtext }}>
                        {card.meta}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* now playing panel */}
            {showRight && (
              <El id="right-panel" className="flex min-h-0 flex-col gap-4 overflow-hidden p-4" style={{ gridArea: "right", ...panel, background: panelBg(c.background) }}>
                <div className="text-[15px] font-bold" style={{ fontFamily: titleFont }}>
                  Night ferry
                </div>
                <div className="aspect-square w-full shrink-0" style={{ background: art(220), borderRadius: Math.max(cover, 6) }} />
                <div>
                  <div className="text-[22px] font-bold" style={{ fontFamily: titleFont }}>
                    Tidewater
                  </div>
                  <div className="text-[14px]" style={{ color: c.subtext }}>
                    Harbour Lights
                  </div>
                </div>
                <El id="npv-lyrics" className="shrink-0 rounded-lg p-4" style={{ background: c.surface }}>
                  <div className="text-[15px] font-bold">Lyrics preview</div>
                  <div className="mt-2 text-[18px] font-bold" style={{ color: c.subtext }}>
                    We crossed at four, the harbour still asleep
                  </div>
                </El>
                <El id="npv-bio" className="shrink-0 rounded-lg p-4" style={{ background: c.surface }}>
                  <div className="text-[15px] font-bold">About the artist</div>
                  <div className="mt-2 text-[13px]" style={{ color: c.subtext }}>
                    Harbour Lights · 1.2M monthly listeners
                  </div>
                </El>
              </El>
            )}

            {/* player */}
            <div
              className="flex items-center justify-between px-2"
              style={{
                flexDirection: !floating && l.playerInfoSide === "right" ? "row-reverse" : "row",
                ...(floating
                  ? { position: "absolute", left: pillCenter, bottom: 18, transform: "translateX(-50%)", zIndex: 5, width: pillWidth, height: playerH, padding: "0 14px", gap: 14, ...(l.glass ? glass(78, 22) : { background: mixc(c.surface, 92), borderRadius: 22, boxShadow: "0 12px 36px rgba(0,0,0,.38)" }) }
                  : { gridArea: "player", position: "relative" }),
                isolation: "isolate",
                overflow: floating || feature("cover-player") ? "hidden" : undefined,
              }}
            >
              {feature("cover-player") && (
                <div aria-hidden className="pointer-events-none absolute -inset-8 -z-10" style={{ background: art(220), filter: "blur(36px) saturate(1.7) brightness(.8)", opacity: 0.6 }} />
              )}
              <div className={`flex ${floating ? "min-w-0 flex-1 justify-center" : "w-[300px]"} items-center gap-3`} style={floating ? { order: 2 } : { justifyContent: l.playerInfoSide === "right" ? "flex-end" : undefined }}>
                <El id="player-cover" className={`${floating ? "size-11" : "size-14"} shrink-0`} style={{ background: art(220), borderRadius: cover }} />
                <div className="min-w-0">
                  <div className="truncate text-[14px]">Tidewater</div>
                  <div className="truncate text-[12px]" style={{ color: c.subtext }}>
                    Harbour Lights
                  </div>
                </div>
                <El id="player-add" style={{ color: c.subtext }}>
                  <CirclePlus size={18} />
                </El>
              </div>
              <div className={`flex ${floating ? "shrink-0" : "w-[520px]"} flex-col items-center gap-1.5`} style={floating ? { order: 1 } : undefined}>
                <div className="flex items-center gap-4" style={{ color: c.subtext }}>
                  <El id="shuffle">
                    <Shuffle size={18} />
                  </El>
                  <El id="prev-next">
                    <SkipBack size={20} fill="currentColor" />
                  </El>
                  <span className="grid size-9 place-items-center" style={{ background: c.text, color: c.background, borderRadius: btn }}>
                    <Play size={18} fill="currentColor" />
                  </span>
                  <El id="prev-next">
                    <SkipForward size={20} fill="currentColor" />
                  </El>
                  <El id="repeat">
                    <Repeat size={18} />
                  </El>
                </div>
                <div className="flex w-full items-center gap-2 text-[11px]" style={floating ? { color: c.subtext, position: "absolute", left: 26, right: 26, bottom: 5, width: "auto" } : { color: c.subtext }}>
                  <El id="times" as="span">
                    1:24
                  </El>
                  <div className="relative flex-1 overflow-hidden" style={{ height: progress, borderRadius: progress, background: mixc(c.text, 30) }}>
                    <div className="absolute inset-y-0 left-0 w-[38%]" style={{ background: c.accent }} />
                  </div>
                  <El id="times" as="span">
                    3:52
                  </El>
                </div>
              </div>
              <div className={`flex ${floating ? "shrink-0" : "w-[300px]"} items-center justify-end gap-3`} style={floating ? { color: c.subtext, order: 3 } : { color: c.subtext, justifyContent: l.playerInfoSide === "right" ? "flex-start" : "flex-end" }}>
                <El id="lyrics-button">
                  <MicVocal size={17} />
                </El>
                <El id="queue-button">
                  <ListMusic size={17} />
                </El>
                <El id="connect-button">
                  <MonitorSpeaker size={17} />
                </El>
                <El id="volume" className="flex items-center gap-2">
                  <Volume2 size={17} />
                  <span className="h-1 w-20 rounded-full" style={{ background: `linear-gradient(90deg, ${c.text} 70%, ${mixc(c.text, 30)} 70%)` }} />
                </El>
                <El id="miniplayer">
                  <PictureInPicture2 size={17} />
                </El>
                <El id="fullscreen">
                  <Maximize2 size={17} />
                </El>
              </div>
            </div>
          </div>
        </div>
      </Ctx.Provider>
    </div>
  );
}

const mixc = (color: string, pct: number) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;
