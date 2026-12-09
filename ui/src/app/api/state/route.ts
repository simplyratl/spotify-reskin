import { connection } from "next/server";

import { getState } from "@/lib/reskin";
import { respond } from "../_respond";

export async function GET() {
  // Status changes outside the app (Spotify updates, the CLI), so never prerender.
  await connection();
  return respond(getState);
}
