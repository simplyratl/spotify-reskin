import "server-only";

import { execFile } from "node:child_process";
import { mkdtemp, mkdir, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import type { Feature, HideElement, Status, Theme, ThemeItem } from "./types";

const run = promisify(execFile);

/** The reskin binary. Built by `make build` in the repo root. */
export const BIN = process.env.RESKIN_BIN ?? path.resolve(process.cwd(), "..", "bin", "reskin");

export class ReskinError extends Error {}

async function reskin(args: string[], timeout = 30_000): Promise<string> {
  try {
    const { stdout } = await run(BIN, args, { timeout, maxBuffer: 64 * 1024 * 1024 });
    return stdout;
  } catch (e) {
    const err = e as NodeJS.ErrnoException & { stderr?: string; stdout?: string };
    if (err.code === "ENOENT") {
      throw new ReskinError(`The reskin program was not found at ${BIN}. Run \`make build\` in the project folder.`);
    }
    const msg = (err.stderr || err.stdout || err.message).replace(/^error:\s*/, "").trim();
    throw new ReskinError(msg);
  }
}

export async function getState() {
  const [status, themes, elements, features] = await Promise.all([
    reskin(["status", "--json"]),
    reskin(["list", "--json"]),
    reskin(["elements", "--json"]),
    reskin(["features", "--json"]),
  ]);
  return {
    status: JSON.parse(status) as Status,
    themes: JSON.parse(themes) as ThemeItem[],
    elements: JSON.parse(elements) as HideElement[],
    features: JSON.parse(features) as Feature[],
  };
}

export const THEME_ID = /^[a-zA-Z0-9_-]{1,64}$/;

/** Splits a theme into the theme.json and user.css files reskin reads. */
function toFiles(theme: Theme & { userCss?: string }) {
  const { userCss, css, ...rest } = theme as Theme & { userCss?: string; id?: string; builtin?: boolean; applied?: boolean; dir?: string };
  const clean: Record<string, unknown> = { ...rest };
  for (const k of ["id", "builtin", "applied", "dir"]) delete clean[k];
  const extraCss = [css, userCss].filter((s) => s && s.trim()).join("\n\n");
  return { json: JSON.stringify(clean, null, 2) + "\n", css: extraCss };
}

async function writeThemeDir(dir: string, theme: Theme & { userCss?: string }) {
  const { json, css } = toFiles(theme);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "theme.json"), json);
  await writeFile(path.join(dir, "user.css"), css);
}

/** Renders a theme's stylesheet without saving it. Also validates it. */
export async function renderCss(theme: Theme & { userCss?: string }): Promise<string> {
  const tmp = await mkdtemp(path.join(os.tmpdir(), "reskin-ui-"));
  try {
    await writeThemeDir(path.join(tmp, "theme"), theme);
    return await reskin(["css", path.join(tmp, "theme")]);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

/** Saves a user theme. It is validated in a temp folder first and then swapped in. */
export async function saveTheme(themeDir: string, id: string, theme: Theme & { userCss?: string }) {
  if (!THEME_ID.test(id)) throw new ReskinError("Theme ids may only use letters, digits, - and _.");
  await renderCss(theme); // throws with reskin's message if invalid
  await mkdir(themeDir, { recursive: true });
  const target = path.join(themeDir, id);
  const staging = path.join(themeDir, `.${id}.saving`);
  await rm(staging, { recursive: true, force: true });
  await writeThemeDir(staging, theme);
  await rm(target, { recursive: true, force: true });
  await rename(staging, target);
}

export async function deleteTheme(themeDir: string, id: string) {
  if (!THEME_ID.test(id)) throw new ReskinError("Invalid theme id.");
  await rm(path.join(themeDir, id), { recursive: true, force: true });
}

export const apply = (id: string, restart: boolean) =>
  reskin(["apply", id, ...(restart ? ["-r"] : [])], 120_000);

export const restore = (restart: boolean) => reskin(["restore", ...(restart ? ["-r"] : [])], 120_000);
