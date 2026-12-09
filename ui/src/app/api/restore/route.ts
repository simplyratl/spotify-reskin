import { restore } from "@/lib/reskin";
import { respond } from "../_respond";

export async function POST(request: Request) {
  const { restart } = (await request.json().catch(() => ({}))) as { restart?: boolean };
  return respond(async () => ({ output: await restore(restart !== false) }));
}
