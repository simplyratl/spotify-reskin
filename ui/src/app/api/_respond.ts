import "server-only";
import { ReskinError } from "@/lib/reskin";

/** Runs a handler and turns reskin errors into readable JSON errors. */
export async function respond(fn: () => Promise<unknown>) {
  try {
    const data = await fn();
    return Response.json(data ?? { ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    const status = e instanceof ReskinError ? 400 : 500;
    return Response.json({ error: message }, { status });
  }
}
