import { apply, THEME_ID, ReskinError } from "@/lib/reskin";
import { respond } from "../_respond";

export async function POST(request: Request) {
  const { id, restart } = (await request.json()) as { id: string; restart?: boolean };
  return respond(async () => {
    if (!THEME_ID.test(id)) throw new ReskinError("Invalid theme id.");
    return { output: await apply(id, restart !== false) };
  });
}
