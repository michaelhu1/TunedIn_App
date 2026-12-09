import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/api";
import { SETUP_STEP_COOKIE } from "@/lib/setup-steps";

// GET /setup/done
// The end of first-run setup: record that this person has been through it, and open the app.
// A plain <a> leads here from the last page ("Finish" or "Not now"), never <Link>, which
// would fetch this ahead of the tap. Opening it twice, or without having seen every page,
// does no harm: it only ever touches the visitor's own row.
export async function GET(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.redirect(new URL("/login", request.url));

  // Only fills it in the first time, so the date stays the day they joined. If the column
  // does not exist yet the update fails, and the app already treats that as finished.
  const { error } = await session.supabase
    .from("profiles")
    .update({ setup_completed_at: new Date().toISOString() })
    .eq("id", session.userId)
    .is("setup_completed_at", null);
  if (error) console.error("Could not record finished setup:", error.message);

  const response = NextResponse.redirect(new URL("/home", request.url));
  response.cookies.set(SETUP_STEP_COOKIE, "", { maxAge: 0, path: "/" });
  return response;
}
