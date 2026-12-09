"use client";

import {
  ClipboardPaste,
  Copy,
  Download,
  EllipsisVertical,
  FileUp,
  Plus,
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  BLANK_DRAFT,
  clean,
  draftFrom,
  parseImport,
  resolvePalette,
  toExportFile,
  uniqueId,
  type Draft,
} from "@/lib/theme";
import type { StudioState, ThemeItem } from "@/lib/types";

import { Inspector } from "./inspector";
import { Preview } from "./preview";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body as T;
}

function omit<T>(obj: Record<string, T>, key: string) {
  const out = { ...obj };
  delete out[key];
  return out;
}

const same = (a: Draft, b: Draft) =>
  JSON.stringify(clean(a)) === JSON.stringify(clean(b));

type History = { past: Draft[]; future: Draft[]; key?: string; at: number };

type NameDialog = {
  title: string;
  description: string;
  confirm: string;
  initial: string;
  onSubmit: (name: string) => Promise<void>;
};

export function Studio() {
  const [state, setState] = useState<StudioState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [pick, setPick] = useState(false);
  const [busy, setBusy] = useState<null | "save" | "apply" | "restore">(null);
  const [nameDialog, setNameDialog] = useState<NameDialog | null>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<ThemeItem | null>(null);
  const [history, setHistory] = useState<Record<string, History>>({});

  const receive = useCallback((s: StudioState, select?: string) => {
    setState(s);
    setLoadError(null);
    setSelected(
      (cur) =>
        select ??
        cur ??
        s.themes.find((t) => t.applied)?.id ??
        s.themes.find((t) => t.id === "glass")?.id ??
        s.themes[0]?.id ??
        null,
    );
  }, []);

  const load = useCallback(
    async (select?: string) => {
      try {
        receive(await api<StudioState>("/api/state"), select);
      } catch (e) {
        setLoadError((e as Error).message);
      }
    },
    [receive],
  );

  useEffect(() => {
    api<StudioState>("/api/state").then(
      (s) => receive(s),
      (e: Error) => setLoadError(e.message),
    );
  }, [receive]);

  const themes = useMemo(() => state?.themes ?? [], [state]);
  const item = themes.find((t) => t.id === selected) ?? null;
  const saved = useMemo(() => (item ? draftFrom(item) : null), [item]);
  const draft = (selected && drafts[selected]) || saved;
  const dirty = !!(draft && saved && !same(draft, saved));
  const labels = useMemo(
    () =>
      Object.fromEntries((state?.elements ?? []).map((e) => [e.id, e.label])),
    [state],
  );
  const takenIds = useMemo(() => new Set(themes.map((t) => t.id)), [themes]);

  const update = useCallback(
    (fn: (d: Draft) => Draft, key?: string) => {
      if (!selected || !draft) return;
      const h = history[selected] ?? { past: [], future: [], at: 0 };
      const now = Date.now();
      // Rapid changes to the same control (dragging a slider, typing) become one undo step.
      const coalesce = key !== undefined && h.key === key && now - h.at < 600;
      setHistory((all) => ({
        ...all,
        [selected]: {
          past: coalesce ? h.past : [...h.past, draft].slice(-200),
          future: [],
          key,
          at: now,
        },
      }));
      setDrafts((all) => ({ ...all, [selected]: fn(all[selected] ?? draft) }));
    },
    [selected, draft, history],
  );

  const undo = useCallback(() => {
    const h = selected ? history[selected] : undefined;
    if (!selected || !h?.past.length || !draft) return;
    const prev = h.past[h.past.length - 1];
    setHistory((all) => ({
      ...all,
      [selected]: {
        past: h.past.slice(0, -1),
        future: [...h.future, draft],
        at: 0,
      },
    }));
    setDrafts((all) => ({ ...all, [selected]: prev }));
  }, [selected, draft, history]);

  const redo = useCallback(() => {
    const h = selected ? history[selected] : undefined;
    if (!selected || !h?.future.length || !draft) return;
    const next = h.future[h.future.length - 1];
    setHistory((all) => ({
      ...all,
      [selected]: {
        past: [...h.past, draft],
        future: h.future.slice(0, -1),
        at: 0,
      },
    }));
    setDrafts((all) => ({ ...all, [selected]: next }));
  }, [selected, draft, history]);

  const createTheme = useCallback(
    async (d: Draft, name: string) => {
      const id = uniqueId(name, takenIds);
      await api(`/api/themes/${id}`, {
        method: "PUT",
        body: JSON.stringify({ ...clean(d), name }),
      });
      await load(id);
      return id;
    },
    [takenIds, load],
  );

  /** Saves the current theme. Built-in themes are saved as a new theme of your own. */
  const save = useCallback(async (): Promise<string | null> => {
    if (!item || !draft) return null;
    if (item.builtin) {
      return new Promise((resolve) => {
        setNameDialog({
          title: "Save as your own theme",
          description: `Built-in themes can't be changed, so your edits to ${item.name} will be saved as a new theme.`,
          confirm: "Save theme",
          initial: `${item.name} (mine)`,
          onSubmit: async (name) => {
            const id = await createTheme(draft, name);
            setDrafts((all) => omit(all, item.id));
            setHistory((all) => omit(all, item.id));
            toast.success(`Saved “${name}”`);
            resolve(id);
          },
        });
      });
    }
    setBusy("save");
    try {
      await api(`/api/themes/${item.id}`, {
        method: "PUT",
        body: JSON.stringify(clean(draft)),
      });
      setDrafts((all) => omit(all, item.id));
      setHistory((all) => omit(all, item.id));
      await load();
      toast.success("Saved");
      return item.id;
    } catch (e) {
      toast.error((e as Error).message);
      return null;
    } finally {
      setBusy(null);
    }
  }, [item, draft, createTheme, load]);

  const applyToSpotify = useCallback(async () => {
    if (!item) return;
    const id = dirty || (item.builtin && dirty) ? await save() : item.id;
    if (!id) return;
    setBusy("apply");
    const t = toast.loading("Applying to Spotify and restarting it…");
    try {
      await api("/api/apply", {
        method: "POST",
        body: JSON.stringify({ id, restart: true }),
      });
      await load();
      toast.success("Applied. Spotify is restarting with your theme.", {
        id: t,
      });
    } catch (e) {
      toast.error((e as Error).message, { id: t, duration: 12000 });
    } finally {
      setBusy(null);
    }
  }, [item, dirty, save, load]);

  const restoreSpotify = useCallback(async () => {
    setBusy("restore");
    const t = toast.loading("Restoring Spotify's original look…");
    try {
      await api("/api/restore", {
        method: "POST",
        body: JSON.stringify({ restart: true }),
      });
      await load();
      toast.success("Spotify has its original look again.", { id: t });
    } catch (e) {
      toast.error((e as Error).message, { id: t, duration: 12000 });
    } finally {
      setBusy(null);
    }
  }, [load]);

  const exportTheme = (t: ThemeItem) => {
    const d = drafts[t.id] ?? draftFrom(t);
    const blob = new Blob([JSON.stringify(toExportFile(d), null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${t.id}.reskin.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importText = async (text: string, fallbackName: string) => {
    try {
      const parsed = parseImport(text, fallbackName);
      const unknown = (parsed.hide ?? []).filter((id) => !labels[id]);
      // Keep only features this version has; say which ones the theme turns on.
      const known = new Map((state?.features ?? []).map((f) => [f.id, f.label]));
      const features = (parsed.features ?? []).filter((f) => known.has(f));
      const d = { ...parsed, features };
      const id = await createTheme(d, d.name);
      const notes = [
        unknown.length ? `Skipped ${unknown.length} hidden element(s) this version doesn't know.` : "",
        features.length ? `Turns on: ${features.map((f) => known.get(f)).join(", ")}.` : "",
      ].filter(Boolean);
      toast.success(`Imported “${d.name}”`, notes.length ? { description: notes.join(" ") } : undefined);
      return id;
    } catch (e) {
      toast.error((e as Error).message, { duration: 10000 });
      return null;
    }
  };

  const importFiles = async (files: FileList | File[]) => {
    for (const f of Array.from(files)) {
      if (!/\.json$/i.test(f.name) && f.type !== "application/json") {
        toast.error(`${f.name} is not a .json theme file.`);
        continue;
      }
      await importText(
        await f.text(),
        f.name.replace(/(\.reskin)?\.json$/i, ""),
      );
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const typing = (e.target as HTMLElement).closest(
        "input, textarea, [contenteditable]",
      );
      if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty) save();
      } else if (e.key.toLowerCase() === "z" && !typing) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, save, undo, redo]);

  const fileInput = useRef<HTMLInputElement>(null);
  const [dropping, setDropping] = useState(false);
  const h = selected ? history[selected] : undefined;
  const status = state?.status;

  if (loadError) {
    return (
      <main className="grid min-h-dvh place-items-center bg-[var(--chassis)] p-8">
        <div className="max-w-lg rounded-xl border border-[var(--rule)] bg-[var(--panel)] p-6">
          <h1 className="text-lg font-semibold">
            The studio can&apos;t reach reskin
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[var(--ink-2)]">
            {loadError}
          </p>
          <Button className="mt-4" onClick={() => load()}>
            Try again
          </Button>
        </div>
      </main>
    );
  }

  return (
    <div className="grid h-dvh grid-rows-[56px_1fr] bg-[var(--chassis)] text-[var(--ink)] max-md:h-auto max-md:min-h-dvh">
      {/* top bar */}
      <header className="flex items-center gap-4 border-b border-[var(--rule)] bg-[var(--panel)] px-4">
        <div className="flex shrink-0 items-center gap-2.5 xl:w-[232px]">
          <Knob />
          <span className="hidden text-[15px] font-semibold tracking-[-0.02em] xl:inline">
            reskin studio
          </span>
        </div>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {draft && (
            <input
              aria-label="Theme name"
              value={draft.name}
              onChange={(e) =>
                update((d) => ({ ...d, name: e.target.value }), "name")
              }
              className="h-9 min-w-0 max-w-[280px] flex-1 rounded-md border border-transparent bg-transparent px-2 text-[16px] font-semibold tracking-[-0.01em] hover:border-[var(--rule)] focus-visible:border-[var(--ink)] focus-visible:outline-none"
            />
          )}
          {item?.builtin && (
            <span className="shrink-0 rounded-full bg-[var(--well)] px-2 py-0.5 text-[12px] text-[var(--ink-2)]">
              Built-in
            </span>
          )}
          {dirty && (
            <span className="shrink-0 text-[12px] text-[var(--ink-3)]">
              Unsaved changes
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <IconButton label="Undo" disabled={!h?.past.length} onClick={undo}>
            <Undo2 className="size-4" />
          </IconButton>
          <IconButton label="Redo" disabled={!h?.future.length} onClick={redo}>
            <Redo2 className="size-4" />
          </IconButton>
        </div>
        <Button
          variant="outline"
          disabled={!dirty || busy !== null}
          onClick={() => save()}
        >
          {item?.builtin ? "Save as…" : "Save"}
        </Button>
        <Button
          disabled={!item || busy !== null || !status?.found || status.readOnly}
          onClick={applyToSpotify}
          className="gap-2 bg-[var(--ink)] text-[var(--panel)] hover:bg-[var(--ink)]/90"
        >
          <span
            className={`size-2 rounded-full ${busy === "apply" ? "animate-pulse bg-[var(--signal)]" : item?.applied && !dirty ? "bg-[var(--signal)] shadow-[0_0_6px_var(--signal)]" : "bg-[var(--panel)]/35"}`}
          />
          {item?.applied && !dirty ? "Applied to Spotify" : "Apply to Spotify"}
        </Button>
      </header>

      <div className="grid min-h-0 grid-cols-[72px_1fr_340px] max-md:grid-cols-1 max-md:grid-rows-[auto_60vw_auto] xl:grid-cols-[248px_1fr_400px]">
        {/* theme rack */}
        <aside
          className={`flex min-h-0 flex-col border-r border-[var(--rule)] bg-[var(--panel)] max-md:border-r-0 max-md:border-b ${dropping ? "outline-2 -outline-offset-4 outline-[var(--signal)] outline-dashed" : ""}`}
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes("Files")) {
              e.preventDefault();
              setDropping(true);
            }
          }}
          onDragLeave={() => setDropping(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDropping(false);
            importFiles(e.dataTransfer.files);
          }}
        >
          <div className="flex items-center justify-between px-4 pt-4 pb-2 max-xl:flex-col max-xl:gap-1 max-xl:px-2 max-md:flex-row">
            <h2 className="text-[13px] font-semibold max-xl:sr-only max-md:not-sr-only">
              Themes
            </h2>
            <div className="flex gap-0.5 max-xl:flex-col max-md:flex-row">
              <IconButton
                label="New theme"
                onClick={() =>
                  setNameDialog({
                    title: "New theme",
                    description:
                      "Starts from a dark palette with an amber accent. You can change everything.",
                    confirm: "Create theme",
                    initial: "My theme",
                    onSubmit: async (name) => {
                      await createTheme({ ...BLANK_DRAFT, name }, name);
                    },
                  })
                }
              >
                <Plus className="size-4" />
              </IconButton>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<IconButton label="Import a theme" />}
                >
                  <FileUp className="size-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem onClick={() => fileInput.current?.click()}>
                    <FileUp className="size-4" /> Import from a file…
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setPasteOpen(true)}>
                    <ClipboardPaste className="size-4" /> Paste theme JSON…
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <input
                ref={fileInput}
                type="file"
                accept=".json,application/json"
                multiple
                className="hidden"
                onChange={(e) =>
                  e.target.files &&
                  importFiles(e.target.files).then(() => (e.target.value = ""))
                }
              />
            </div>
          </div>

          <nav
            aria-label="Themes"
            className="min-h-0 flex-1 overflow-y-auto px-2 pb-2 max-md:flex max-md:gap-1 max-md:overflow-x-auto"
          >
            {!state && (
              <p className="px-2 py-3 text-[13px] text-[var(--ink-3)]">
                Loading themes…
              </p>
            )}
            {themes.map((t) => {
              const d = drafts[t.id] ?? draftFrom(t);
              const p = resolvePalette(d.colors);
              const active = t.id === selected;
              const edited =
                !!drafts[t.id] && !same(drafts[t.id], draftFrom(t));
              return (
                <div
                  key={t.id}
                  title={d.name}
                  className={`group relative flex shrink-0 items-center rounded-lg ${active ? "bg-[var(--well)]" : "hover:bg-[var(--well)]/60"}`}
                >
                  <button
                    type="button"
                    onClick={() => setSelected(t.id)}
                    aria-current={active ? "true" : undefined}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2 text-left focus-visible:outline-2 focus-visible:outline-[var(--signal)]"
                  >
                    <span
                      className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-md shadow-[inset_0_0_0_1px_rgba(0,0,0,.15)]"
                      style={{ background: p.frame }}
                    >
                      <span
                        className="absolute inset-y-1.5 right-1.5 left-4 rounded-[3px]"
                        style={{ background: p.background }}
                      />
                      <span
                        className="absolute bottom-2.5 left-2 h-1 w-3 rounded-full"
                        style={{ background: p.text }}
                      />
                      <span
                        className="absolute right-3 bottom-2.5 size-2.5 rounded-full"
                        style={{ background: p.accent }}
                      />
                    </span>
                    <span className="min-w-0 max-xl:sr-only max-md:not-sr-only">
                      <span className="flex items-center gap-1.5 truncate text-[14px] font-medium">
                        {d.name}
                        {edited && (
                          <span
                            title="Unsaved changes"
                            className="size-1.5 shrink-0 rounded-full bg-[var(--ink-3)]"
                          />
                        )}
                      </span>
                      <span className="block truncate text-[12px] text-[var(--ink-3)]">
                        {t.applied
                          ? "On Spotify now"
                          : t.builtin
                            ? "Built-in"
                            : "Yours"}
                      </span>
                    </span>
                  </button>
                  {t.applied && (
                    <span
                      aria-hidden
                      className="mr-1 size-2 shrink-0 rounded-full bg-[var(--signal)] max-xl:absolute max-xl:top-1.5 max-xl:right-0.5 shadow-[0_0_6px_var(--signal)] group-hover:hidden"
                    />
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <IconButton
                          label={`More for ${d.name}`}
                          className="mr-1 bg-[var(--panel)]/90 opacity-0 max-xl:absolute max-xl:-right-1 max-xl:bottom-0 max-xl:size-6 max-md:static max-md:size-8 group-hover:opacity-100 focus-visible:opacity-100 data-[popup-open]:opacity-100"
                        />
                      }
                    >
                      <EllipsisVertical className="size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem
                        onClick={() =>
                          setNameDialog({
                            title: "Duplicate theme",
                            description: `Makes a copy of ${d.name}${drafts[t.id] ? ", including unsaved changes" : ""}.`,
                            confirm: "Duplicate",
                            initial: `${d.name} copy`,
                            onSubmit: async (name) => {
                              await createTheme(d, name);
                            },
                          })
                        }
                      >
                        <Copy className="size-4" /> Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => exportTheme(t)}>
                        <Download className="size-4" /> Export as file
                      </DropdownMenuItem>
                      {!t.builtin && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => setConfirmDelete(t)}
                          >
                            <Trash2 className="size-4" /> Delete
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              );
            })}
            <p className="px-2 pt-3 text-[12px] leading-snug text-[var(--ink-3)] max-xl:hidden">
              Drop .json theme files here to import them.
            </p>
          </nav>

          {/* Spotify status */}
          <div className="border-t border-[var(--rule)] p-4 text-[12px] leading-relaxed max-xl:flex max-xl:justify-center max-xl:p-2 max-md:block max-md:p-4">
            {status?.found ? (
              <>
                <div className="font-medium text-[var(--ink)] max-xl:hidden max-md:block">
                  Spotify {status.version}
                </div>
                <div className="text-[var(--ink-3)] max-xl:hidden max-md:block">
                  {status.patched
                    ? `Showing ${themes.find((t) => t.id === status.state?.theme)?.name ?? status.state?.theme ?? "a theme"}`
                    : status.state
                      ? "An update removed your theme. Apply it again."
                      : "Original look"}
                </div>
                {status.patched && (
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={restoreSpotify}
                    title="Restore Spotify's original look"
                    className="mt-2 flex items-center gap-1.5 font-medium text-[var(--ink-2)] hover:text-[var(--ink)] disabled:opacity-50 max-xl:mt-0 max-xl:size-8 max-xl:justify-center max-md:mt-2 max-md:size-auto"
                  >
                    <RotateCcw className="size-3.5" />
                    <span className="max-xl:sr-only max-md:not-sr-only">
                      Restore original look
                    </span>
                  </button>
                )}
              </>
            ) : (
              <div className="text-[var(--ink-2)] max-xl:hidden max-md:block">
                {status?.error ?? "Looking for Spotify…"}
              </div>
            )}
          </div>
        </aside>

        {/* preview */}
        <main className="relative min-h-0 min-w-0 p-3 xl:p-6">
          {draft ? (
            <Preview
              draft={draft}
              labels={labels}
              pick={pick}
              onToggleHide={(id) =>
                update((d) => ({
                  ...d,
                  hide: (d.hide ?? []).includes(id)
                    ? (d.hide ?? []).filter((x) => x !== id)
                    : [...(d.hide ?? []), id],
                }))
              }
            />
          ) : (
            <div className="grid h-full place-items-center text-[14px] text-[var(--ink-3)]">
              {state ? "Choose a theme to edit" : ""}
            </div>
          )}
          {pick && (
            <div className="absolute top-3 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full bg-[var(--ink)] py-1.5 pr-1.5 pl-4 text-[13px] text-[var(--panel)] shadow-lg">
              Click any outlined part to hide or show it
              <button
                type="button"
                onClick={() => setPick(false)}
                className="rounded-full bg-[var(--signal)] px-3 py-1 font-semibold text-[var(--ink)]"
              >
                Done
              </button>
            </div>
          )}
        </main>

        {/* inspector */}
        <aside className="min-h-0 border-l border-[var(--rule)] bg-[var(--panel)] max-md:border-t max-md:border-l-0">
          {draft && (
            <Inspector
              draft={draft}
              update={update}
              elements={state?.elements ?? []}
              features={state?.features ?? []}
              pick={pick}
              setPick={setPick}
              onGeneratedCss={async () =>
                (
                  await api<{ css: string }>("/api/css", {
                    method: "POST",
                    body: JSON.stringify(clean(draft)),
                  })
                ).css
              }
            />
          )}
        </aside>
      </div>

      <NameDialogView dialog={nameDialog} onClose={() => setNameDialog(null)} />

      <PasteDialog
        open={pasteOpen}
        onClose={() => setPasteOpen(false)}
        onImport={async (text) => {
          const id = await importText(text, "Imported theme");
          if (id) setPasteOpen(false);
        }}
      />

      <AlertDialog
        open={!!confirmDelete}
        onOpenChange={(o) => !o && setConfirmDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{confirmDelete?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Its files are removed from this computer.{" "}
              {confirmDelete?.applied
                ? "Spotify keeps showing it until you apply another theme or restore the original look. "
                : ""}
              Export it first if you might want it back.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={async () => {
                const t = confirmDelete!;
                setConfirmDelete(null);
                try {
                  await api(`/api/themes/${t.id}`, { method: "DELETE" });
                  setDrafts((all) => omit(all, t.id));
                  setHistory((all) => omit(all, t.id));
                  if (selected === t.id) setSelected(null);
                  await load();
                  toast.success(`Deleted “${t.name}”`);
                } catch (e) {
                  toast.error((e as Error).message);
                }
              }}
            >
              Delete theme
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function IconButton({
  label,
  className = "",
  ...props
}: React.ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`grid size-8 place-items-center rounded-md text-[var(--ink-2)] transition-colors hover:bg-[var(--well)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--signal)] disabled:pointer-events-none disabled:opacity-35 ${className}`}
      {...props}
    />
  );
}

/** The mark: a console knob with its amber indicator. */
function Knob() {
  return (
    <span
      aria-hidden
      className="relative grid size-7 place-items-center rounded-full bg-[var(--ink)] shadow-[inset_0_-2px_0_rgba(255,255,255,.12)]"
    >
      <span className="absolute top-1 h-2 w-[3px] origin-[50%_10px] rotate-[35deg] rounded-full bg-[var(--signal)]" />
    </span>
  );
}

function NameDialogView({
  dialog,
  onClose,
}: {
  dialog: NameDialog | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!dialog} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        {dialog && (
          <NameForm
            key={dialog.title + dialog.initial}
            dialog={dialog}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function NameForm({
  dialog,
  onClose,
}: {
  dialog: NameDialog;
  onClose: () => void;
}) {
  const [name, setName] = useState(dialog.initial);
  const [pending, setPending] = useState(false);
  return (
    <>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!name.trim()) return;
          setPending(true);
          try {
            await dialog.onSubmit(name.trim());
            onClose();
          } catch (err) {
            toast.error((err as Error).message);
          } finally {
            setPending(false);
          }
        }}
        className="flex flex-col gap-4"
      >
        <DialogHeader>
          <DialogTitle>{dialog.title}</DialogTitle>
          <DialogDescription>{dialog.description}</DialogDescription>
        </DialogHeader>
        <Input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-label="Theme name"
        />
        <DialogFooter>
          <Button type="submit" disabled={!name.trim() || pending}>
            {dialog.confirm}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

function PasteDialog({
  open,
  onClose,
  onImport,
}: {
  open: boolean;
  onClose: () => void;
  onImport: (text: string) => Promise<void>;
}) {
  const [text, setText] = useState("");
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Paste a theme</DialogTitle>
          <DialogDescription>
            Paste the contents of an exported .reskin.json file or a theme.json.
          </DialogDescription>
        </DialogHeader>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          placeholder='{ "name": "…", "colors": { … } }'
          className="min-h-56 font-[family-name:var(--font-code)] text-[12px]"
        />
        <DialogFooter>
          <Button disabled={!text.trim()} onClick={() => onImport(text)}>
            Import theme
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
