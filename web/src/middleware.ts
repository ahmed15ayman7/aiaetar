import { NextResponse, type NextRequest } from "next/server";

// A path segment that is not valid percent-encoding ("%FF", "%C3%28") makes Next's own router throw while it decodes
// the route parameters, before any page of ours runs: the visitor gets a bare 500 with none of the page's headers, and
// nothing is written to the log. Such a URL is not a page, so it is answered as not found, here, before routing.
function malformed(pathname: string): boolean {
  try {
    decodeURIComponent(pathname);
    return false;
  } catch {
    return true;
  }
}

export function middleware(request: NextRequest) {
  if (malformed(request.nextUrl.pathname)) return new NextResponse("Not found", { status: 404 });
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
