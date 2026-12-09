import { deleteTheme, getState, saveTheme } from "@/lib/reskin";
import { respond } from "../../_respond";

export async function PUT(request: Request, ctx: RouteContext<"/api/themes/[id]">) {
  const { id } = await ctx.params;
  const theme = await request.json();
  return respond(async () => {
    const { status } = await getState();
    await saveTheme(status.themeDir, id, theme);
  });
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/themes/[id]">) {
  const { id } = await ctx.params;
  return respond(async () => {
    const { status } = await getState();
    await deleteTheme(status.themeDir, id);
  });
}
