import { Check, Copy, Crosshair, ImagePlus, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { imageToDataUrl, PALETTE_LABELS, PRIMARY_KEYS, resolvePalette, type Draft } from "@/lib/theme";
import { PALETTE_KEYS, type Feature, type HideElement, type Layout, type PaletteKey } from "@/lib/types";

import { ColorField, Fader, Section, Segmented, SwitchRow } from "./controls";

export type Update = (fn: (d: Draft) => Draft, key?: string) => void;

const FONTS = [
  { label: "Spotify's own", value: "" },
  { label: "System", value: "system-ui" },
  { label: "Avenir Next", value: '"Avenir Next"' },
  { label: "Helvetica Neue", value: '"Helvetica Neue"' },
  { label: "Futura", value: "Futura" },
  { label: "Gill Sans", value: '"Gill Sans"' },
  { label: "Optima", value: "Optima" },
  { label: "Georgia", value: "Georgia" },
  { label: "Iowan Old Style", value: '"Iowan Old Style"' },
  { label: "Didot", value: "Didot" },
  { label: "Menlo", value: "Menlo" },
  { label: "American Typewriter", value: '"American Typewriter"' },
];

const SNIPPETS: { label: string; css: string }[] = [
  { label: "Glowing play button", css: "[data-testid=control-button-playpause] {\n  box-shadow: 0 0 24px var(--reskin-accent);\n}" },
  { label: "Bigger cover art in the player", css: "[data-testid=now-playing-bar] [data-testid=cover-art-container] {\n  width: 72px !important;\n  height: 72px !important;\n}" },
  { label: "Accent-coloured headings", css: "#main-view h1, #main-view h2 {\n  color: var(--reskin-accent) !important;\n}" },
  { label: "Grayscale artwork until hover", css: "#main-view img { filter: grayscale(1); transition: filter .3s; }\n#main-view img:hover { filter: none; }" },
  { label: "Underline links on hover", css: "#main-view a:hover { text-decoration: underline; text-underline-offset: 3px; }" },
];

export function Inspector({
  draft,
  update,
  elements,
  features,
  pick,
  setPick,
  onGeneratedCss,
}: {
  draft: Draft;
  update: Update;
  elements: HideElement[];
  features: Feature[];
  pick: boolean;
  setPick: (v: boolean) => void;
  onGeneratedCss: () => Promise<string>;
}) {
  const resolved = resolvePalette(draft.colors);
  const setColor = (k: PaletteKey) => (v: string | undefined) => update((d) => ({ ...d, colors: { ...d.colors, [k]: v } }), `color:${k}`);
  const setLayout = <K extends keyof Layout>(k: K) => (v: Layout[K] | undefined) => update((d) => ({ ...d, layout: { ...d.layout, [k]: v } }), `layout:${k}`);
  const l = draft.layout;

  return (
    <Tabs defaultValue="colours" className="flex h-full min-h-0 flex-col gap-0">
      <TabsList variant="line" className="h-11 w-full shrink-0 justify-start gap-0 overflow-x-auto rounded-none border-b border-[var(--rule)] px-3 max-xl:px-1.5">
        {["Colours", "Layout", "Hide", "Features", "Backdrop", "Type", "Code"].map((t) => (
          <TabsTrigger key={t} value={t.toLowerCase()} className="px-2.5 text-[13px] max-xl:px-1.5">
            {t}
          </TabsTrigger>
        ))}
      </TabsList>

      <ScrollArea className="min-h-0 flex-1">
        <TabsContent value="colours">
          <Section title="Base">
            <Segmented
              label="Brightness"
              value={draft.scheme === "light" ? "light" : "dark"}
              options={[
                { value: "dark", label: "Dark" },
                { value: "light", label: "Light" },
              ]}
              onChange={(v) => update((d) => ({ ...d, scheme: v }), "scheme")}
            />
            {PRIMARY_KEYS.map((k) => (
              <ColorField key={k} large label={PALETTE_LABELS[k].label} hint={PALETTE_LABELS[k].hint} value={draft.colors[k]} resolved={resolved[k]} onChange={setColor(k)} />
            ))}
          </Section>
          <Section title="Fine-tuning" aside={<span className="text-[12px] text-[var(--ink-3)]">Empty slots follow the base colours</span>}>
            {PALETTE_KEYS.filter((k) => !PRIMARY_KEYS.includes(k)).map((k) => (
              <ColorField key={k} label={PALETTE_LABELS[k].label} hint={PALETTE_LABELS[k].hint} value={draft.colors[k]} resolved={resolved[k]} onChange={setColor(k)} />
            ))}
          </Section>
        </TabsContent>

        <TabsContent value="layout">
          <Section title="Positions">
            <Segmented label="Library" value={l.librarySide ?? "left"} options={[{ value: "left", label: "Left" }, { value: "right", label: "Right" }]} onChange={(v) => setLayout("librarySide")(v === "left" ? undefined : v)} />
            <Segmented label="Player bar" value={l.playerPosition ?? "bottom"} options={[{ value: "top", label: "Top" }, { value: "bottom", label: "Bottom" }]} onChange={(v) => setLayout("playerPosition")(v === "bottom" ? undefined : v)} />
            <Segmented label="Top bar" value={l.navPosition ?? "top"} options={[{ value: "top", label: "Top" }, { value: "bottom", label: "Bottom" }]} onChange={(v) => setLayout("navPosition")(v === "top" ? undefined : v)} />
            <Segmented label="Track info" value={l.playerInfoSide ?? "left"} options={[{ value: "left", label: "Left" }, { value: "right", label: "Right" }]} onChange={(v) => setLayout("playerInfoSide")(v === "left" ? undefined : v)} />
            {l.librarySide === "right" && <p className="text-[12px] leading-snug text-[var(--ink-3)]">With the library on the right, Spotify&apos;s panel resize handles drag in the opposite direction.</p>}
          </Section>
          <Section title="Pages">
            <Segmented label="Album and podcast pages" value={l.pageLayout ?? "classic"} options={[{ value: "classic", label: "Classic" }, { value: "split", label: "Cover on the side" }]} onChange={(v) => setLayout("pageLayout")(v === "classic" ? undefined : v)} />
            <SwitchRow label="Cover colour down the page" hint="The colour behind a page's header fades much further down" checked={!!l.pageTint} onChange={(v) => setLayout("pageTint")(v || undefined)} />
            <Segmented label="Library filters" value={l.libraryFilters ?? "chips"} options={[{ value: "chips", label: "Chips" }, { value: "list", label: "Menu" }]} onChange={(v) => setLayout("libraryFilters")(v === "chips" ? undefined : v)} />
            <Segmented label="Library rows" value={l.libraryRows ?? "default"} options={[{ value: "default", label: "Default" }, { value: "compact", label: "Compact" }]} onChange={(v) => setLayout("libraryRows")(v === "default" ? undefined : v)} />
            <Segmented label="Search bar" value={l.searchAlign ?? "center"} options={[{ value: "center", label: "Centre" }, { value: "left", label: "Left" }]} onChange={(v) => setLayout("searchAlign")(v === "center" ? undefined : v)} />
            <p className="text-[12px] leading-snug text-[var(--ink-3)]">These change Spotify&apos;s album, playlist and podcast pages, which the preview here doesn&apos;t show; apply to see them.</p>
          </Section>
          <Section title="Performance">
            <Segmented label="Effects" value={l.performance ?? "auto"} options={[{ value: "auto", label: "Auto" }, { value: "lite", label: "Lite" }, { value: "full", label: "Full" }]} onChange={(v) => setLayout("performance")(v === "auto" ? undefined : v)} />
            <p className="text-[12px] leading-snug text-[var(--ink-3)]">Lite drops the frosted blur and the videos behind headers, so slower computers stay smooth. Auto picks Lite on machines with four cores or less.</p>
          </Section>
          <Section title="Shape and spacing">
            <Fader label="Gap between panels" value={l.panelGap} fallback={8} min={0} max={32} onChange={setLayout("panelGap")} />
            <Fader label="Panel corners" value={l.panelRadius} fallback={8} min={0} max={40} onChange={setLayout("panelRadius")} />
            <Fader label="Panel outline" value={l.panelBorder} fallback={0} min={0} max={4} onChange={setLayout("panelBorder")} />
            <Fader label="Cover art corners" value={l.coverRadius} fallback={4} min={0} max={50} onChange={setLayout("coverRadius")} />
            <Fader label="Play button corners" value={l.buttonRadius} fallback={50} min={0} max={50} onChange={setLayout("buttonRadius")} />
          </Section>
          <Section title="Player">
            <Segmented label="Style" value={l.playerStyle ?? "docked"} options={[{ value: "docked", label: "Docked bar" }, { value: "floating", label: "Floating" }]} onChange={(v) => setLayout("playerStyle")(v === "docked" ? undefined : v)} />
            <Fader label="Player bar height" value={l.playerHeight} fallback={72} min={56} max={140} onChange={setLayout("playerHeight")} />
            <Fader label="Progress bar thickness" value={l.progressHeight} fallback={4} min={2} max={12} onChange={setLayout("progressHeight")} />
          </Section>
          <Section title="Effects">
            <SwitchRow label="Liquid glass" hint="Frosted, translucent player, search bar, menus and library" checked={!!l.glass} onChange={(v) => setLayout("glass")(v || undefined)} />
            <SwitchRow label="Item type shapes" hint="A record peeks out of albums, playlists stack, podcasts get rounder corners" checked={!!l.typeCues} onChange={(v) => setLayout("typeCues")(v || undefined)} />
            <Fader label="Ambient glow" unit="%" value={l.ambientGlow} fallback={0} min={0} max={100} onChange={setLayout("ambientGlow")} />
            <SwitchRow label="Panel shadows" checked={!!l.shadows} onChange={(v) => setLayout("shadows")(v || undefined)} />
            <SwitchRow label="Hide scrollbars" checked={!!l.hideScrollbars} onChange={(v) => setLayout("hideScrollbars")(v || undefined)} />
            <SwitchRow label="Turn off animations" hint="Removes hover fades and transitions" checked={!!l.reduceMotion} onChange={(v) => setLayout("reduceMotion")(v || undefined)} />
          </Section>
        </TabsContent>

        <TabsContent value="hide">
          <HideTab draft={draft} update={update} elements={elements} pick={pick} setPick={setPick} />
        </TabsContent>

        <TabsContent value="features">
          <Section title="Features">
            <p className="text-[12px] leading-snug text-[var(--ink-3)]">
              Features change how Spotify works, not just how it looks. They are small scripts built into reskin; a theme can switch them on but never brings code of its own. Restore removes them with the theme.
            </p>
            {features.map((f) => (
              <SwitchRow
                key={f.id}
                label={f.label}
                hint={f.description}
                checked={(draft.features ?? []).includes(f.id)}
                onChange={(on) =>
                  update(
                    (d) => ({ ...d, features: features.map((x) => x.id).filter((id) => (id === f.id ? on : (d.features ?? []).includes(id))) }),
                    `feature:${f.id}`,
                  )
                }
              />
            ))}
          </Section>
        </TabsContent>

        <TabsContent value="backdrop">
          <BackdropTab draft={draft} setLayout={setLayout} />
        </TabsContent>

        <TabsContent value="type">
          <Section title="Fonts">
            <p className="text-[12px] leading-snug text-[var(--ink-3)]">Spotify can only use fonts installed on this computer.</p>
            <FontPicker label="Text" value={l.font} onChange={setLayout("font")} />
            <FontPicker label="Headings" value={l.titleFont} onChange={setLayout("titleFont")} />
          </Section>
        </TabsContent>

        <TabsContent value="code">
          <CodeTab draft={draft} update={update} onGeneratedCss={onGeneratedCss} />
        </TabsContent>
      </ScrollArea>
    </Tabs>
  );
}

function HideTab({ draft, update, elements, pick, setPick }: { draft: Draft; update: Update; elements: HideElement[]; pick: boolean; setPick: (v: boolean) => void }) {
  const hidden = new Set(draft.hide ?? []);
  const groups = useMemo(() => {
    const m = new Map<string, HideElement[]>();
    for (const e of elements) m.set(e.group, [...(m.get(e.group) ?? []), e]);
    return [...m];
  }, [elements]);
  const set = (id: string, on: boolean) =>
    update((d) => {
      const s = new Set(d.hide ?? []);
      if (on) s.add(id);
      else s.delete(id);
      return { ...d, hide: elements.map((e) => e.id).filter((x) => s.has(x)) };
    });
  return (
    <>
      <Section title="Pick from the preview">
        <Button variant={pick ? "default" : "outline"} onClick={() => setPick(!pick)} className="justify-start gap-2">
          <Crosshair className="size-4" />
          {pick ? "Done picking" : "Click parts of the preview to hide them"}
        </Button>
        {hidden.size > 0 && (
          <button type="button" className="self-start text-[12px] font-medium text-[var(--ink-2)] underline underline-offset-2 hover:text-[var(--ink)]" onClick={() => update((d) => ({ ...d, hide: [] }))}>
            Show everything again ({hidden.size} hidden)
          </button>
        )}
      </Section>
      {groups.map(([group, items]) => (
        <Section key={group} title={group}>
          {items.map((e) => (
            <label key={e.id} className="flex cursor-pointer items-center gap-3 text-[13px] text-[var(--ink)]">
              <Checkbox checked={hidden.has(e.id)} onCheckedChange={(v) => set(e.id, !!v)} />
              <span className={hidden.has(e.id) ? "text-[var(--ink-3)] line-through decoration-[var(--signal)] decoration-2" : ""}>{e.label}</span>
            </label>
          ))}
        </Section>
      ))}
    </>
  );
}

function BackdropTab({ draft, setLayout }: { draft: Draft; setLayout: <K extends keyof Layout>(k: K) => (v: Layout[K] | undefined) => void }) {
  const l = draft.layout;
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [over, setOver] = useState(false);
  const load = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("That file is not an image.");
    try {
      setLayout("backgroundImage")(await imageToDataUrl(file));
    } catch {
      toast.error("This image could not be read. Try a JPEG or PNG.");
    }
  };
  return (
    <>
      <Section title="Background image">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            load(e.dataTransfer.files[0]);
          }}
          className={`relative grid aspect-[16/9] place-items-center overflow-hidden rounded-lg border border-dashed transition-colors ${over ? "border-[var(--signal)] bg-[var(--well)]" : "border-[var(--rule-strong)]"}`}
          style={l.backgroundImage ? { backgroundImage: `url("${l.backgroundImage}")`, backgroundSize: "cover", backgroundPosition: "center", borderStyle: "solid" } : undefined}
        >
          {!l.backgroundImage && (
            <button type="button" onClick={() => input.current?.click()} className="flex flex-col items-center gap-2 p-6 text-[13px] text-[var(--ink-2)]">
              <ImagePlus className="size-6" />
              Drop an image here or choose one
            </button>
          )}
          <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => load(e.target.files?.[0])} />
        </div>
        {l.backgroundImage ? (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => input.current?.click()}>
              Replace
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setLayout("backgroundImage")(undefined)}>
              <Trash2 className="size-3.5" /> Remove
            </Button>
          </div>
        ) : (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!/^https:\/\/\S+$/.test(url)) return toast.error("Use an https:// link to an image.");
              setLayout("backgroundImage")(url);
              setUrl("");
            }}
          >
            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="…or paste an https:// image link" className="h-8 text-[13px]" />
            <Button type="submit" size="sm" variant="outline">
              Use
            </Button>
          </form>
        )}
        <p className="text-[12px] leading-snug text-[var(--ink-3)]">Images you add are stored inside the theme, so they travel with it when you export. Spotify may block some image links; uploaded images always work.</p>
      </Section>
      <Section title="Mood">
        <Fader label="Blur" value={l.backgroundBlur} fallback={0} min={0} max={80} onChange={setLayout("backgroundBlur")} />
        <Fader label="Darken" value={l.backgroundDim} fallback={40} min={0} max={90} unit="%" onChange={setLayout("backgroundDim")} />
        <Fader label="Panel opacity" value={l.panelOpacity} fallback={l.backgroundImage ? 80 : 100} min={0} max={100} unit="%" onChange={setLayout("panelOpacity")} />
      </Section>
    </>
  );
}

function FontPicker({ label, value, onChange }: { label: string; value: string | undefined; onChange: (v: string | undefined) => void }) {
  const preset = FONTS.find((f) => f.value === (value ?? ""));
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-medium text-[var(--ink)]">{label}</span>
      <div className="grid grid-cols-2 gap-1.5">
        {FONTS.map((f) => {
          const active = (value ?? "") === f.value;
          return (
            <button
              key={f.label}
              type="button"
              onClick={() => onChange(f.value || undefined)}
              className={`flex items-center justify-between rounded-md border px-2.5 py-1.5 text-left text-[14px] transition-colors ${active ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--panel)]" : "border-[var(--rule)] hover:border-[var(--rule-strong)]"}`}
              style={{ fontFamily: f.value || "inherit" }}
            >
              <span className="truncate">{f.label}</span>
              {active && <Check className="size-3.5 shrink-0" />}
            </button>
          );
        })}
      </div>
      <Input
        value={preset ? "" : (value ?? "")}
        onChange={(e) => onChange(e.target.value || undefined)}
        placeholder="Another installed font, e.g. Inter"
        className="h-8 text-[13px]"
      />
    </div>
  );
}

function CodeTab({ draft, update, onGeneratedCss }: { draft: Draft; update: Update; onGeneratedCss: () => Promise<string> }) {
  const [generated, setGenerated] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  // While the stylesheet is open, keep it in step with edits.
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => {
      onGeneratedCss().then(setGenerated, (e: Error) => setGenerated(`/* ${e.message} */`));
    }, 300);
    return () => clearTimeout(t);
  }, [shown, draft, onGeneratedCss]);
  const [newVar, setNewVar] = useState({ k: "", v: "" });
  const vars = Object.entries(draft.variables ?? {});
  const setVars = (entries: [string, string][]) => update((d) => ({ ...d, variables: Object.fromEntries(entries) }), "variables");
  return (
    <>
      <Section title="Your CSS" aside={<span className="text-[12px] text-[var(--ink-3)]">Added after everything else</span>}>
        <Textarea
          value={draft.userCss}
          onChange={(e) => update((d) => ({ ...d, userCss: e.target.value }), "userCss")}
          spellCheck={false}
          placeholder={"/* Target Spotify with ids and data-testid, e.g. */\n[data-testid=now-playing-bar] {\n  letter-spacing: .02em;\n}"}
          className="min-h-48 bg-[var(--well)] font-[family-name:var(--font-code)] text-[12px] leading-relaxed"
        />
        <div className="flex flex-wrap gap-1.5">
          {SNIPPETS.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => update((d) => ({ ...d, userCss: (d.userCss.trim() ? d.userCss.trimEnd() + "\n\n" : "") + `/* ${s.label} */\n${s.css}\n` }))}
              className="flex items-center gap-1 rounded-full border border-[var(--rule)] px-2.5 py-1 text-[12px] text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
            >
              <Plus className="size-3" /> {s.label}
            </button>
          ))}
        </div>
        <p className="text-[12px] leading-snug text-[var(--ink-3)]">
          Your palette is available as <code>--reskin-accent</code>, <code>--reskin-background</code>, <code>--reskin-text</code> and so on. Changes here show up in Spotify, not in the preview.
        </p>
      </Section>
      <Section title="Spotify variables" aside={<span className="text-[12px] text-[var(--ink-3)]">Set any variable directly</span>}>
        {vars.map(([k, v], i) => (
          <div key={k} className="flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate text-[12px]">{k}</code>
            <Input
              value={v}
              onChange={(e) => setVars(vars.map((x, j) => (j === i ? [k, e.target.value] : x)))}
              className="h-7 w-32 font-[family-name:var(--font-code)] text-[12px]"
            />
            <button type="button" aria-label={`Remove ${k}`} onClick={() => setVars(vars.filter((_, j) => j !== i))} className="text-[var(--ink-3)] hover:text-[var(--ink)]">
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const k = newVar.k.trim().startsWith("--") ? newVar.k.trim() : `--${newVar.k.trim()}`;
            if (!/^--[a-zA-Z0-9-]+$/.test(k) || !newVar.v.trim()) return toast.error("Enter a variable name like --text-base and a value.");
            setVars([...vars, [k, newVar.v.trim()]]);
            setNewVar({ k: "", v: "" });
          }}
        >
          <Input value={newVar.k} onChange={(e) => setNewVar({ ...newVar, k: e.target.value })} placeholder="--text-announcement" className="h-8 font-[family-name:var(--font-code)] text-[12px]" />
          <Input value={newVar.v} onChange={(e) => setNewVar({ ...newVar, v: e.target.value })} placeholder="#7cc4ff" className="h-8 w-28 font-[family-name:var(--font-code)] text-[12px]" />
          <Button type="submit" size="sm" variant="outline">
            Add
          </Button>
        </form>
      </Section>
      <Section
        title="Generated stylesheet"
        aside={
          generated && (
            <button type="button" onClick={() => navigator.clipboard.writeText(generated).then(() => toast.success("Copied the stylesheet"))} className="flex items-center gap-1 text-[12px] text-[var(--ink-2)] hover:text-[var(--ink)]">
              <Copy className="size-3" /> Copy
            </button>
          )
        }
      >
        {!shown ? (
          <Button variant="outline" size="sm" className="self-start" onClick={() => setShown(true)}>
            Show the CSS this theme produces
          </Button>
        ) : (
          <pre aria-live="polite" className="max-h-96 overflow-auto rounded-md bg-[var(--well)] p-3 font-[family-name:var(--font-code)] text-[11px] leading-relaxed whitespace-pre-wrap text-[var(--ink-2)]">{generated ?? "Rendering…"}</pre>
        )}
      </Section>
    </>
  );
}
