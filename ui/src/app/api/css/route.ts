import { renderCss } from "@/lib/reskin";
import { respond } from "../_respond";

export async function POST(request: Request) {
  const theme = await request.json();
  return respond(async () => ({ css: await renderCss(theme) }));
}
