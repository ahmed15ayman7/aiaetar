import { NextResponse, type NextRequest } from "next/server";

// The public site has no admin panel for now: /admin/* and /api/admin/* answer 404 like a page that does not exist.
// The panel's code is untouched. To bring it back, set WEB_ADMIN_ENABLED=true in the web app's environment and
// redeploy (or delete this file).
export function proxy(_request: NextRequest) {
  if (process.env.WEB_ADMIN_ENABLED === "true") return NextResponse.next();
  return new NextResponse("Not Found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
}

export const config = { matcher: ["/admin", "/admin/:path*", "/api/admin", "/api/admin/:path*"] };
