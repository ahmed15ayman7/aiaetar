import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

import { LOCALE_COOKIE, defaultLocale } from "@/i18n/config";
import { backendUrl, forwardedHeaders, sameOrigin } from "@/lib/server/forward";
import { ACCESS_COOKIE } from "@/lib/server/session";

// Every call from the admin's pages to the backend goes through here: /api/backend/people → {BACKEND_URL}/api/v1/people,
// with the session's access token added. Bodies (JSON or file uploads) and responses (JSON or file downloads) pass
// through untouched.
async function forward(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  if (!["GET", "HEAD"].includes(request.method) && !sameOrigin(request))
    return Response.json({ success: false, statusCode: 403, errorCode: "Auth.Forbidden" }, { status: 403 });

  const { path } = await params;
  const cookieStore = await cookies();
  const headers = forwardedHeaders(request.headers, cookieStore.get(LOCALE_COOKIE)?.value ?? defaultLocale);
  for (const name of ["content-type", "accept"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const token = cookieStore.get(ACCESS_COOKIE)?.value;
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const hasBody = !["GET", "HEAD"].includes(request.method);
  const upstream = await fetch(`${backendUrl()}/api/v1/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    // @ts-expect-error -- Node's fetch needs this to stream a request body; not in the DOM typings.
    duplex: hasBody ? "half" : undefined,
    redirect: "manual",
    cache: "no-store",
  });

  const responseHeaders = new Headers();
  for (const name of ["content-type", "content-disposition", "x-robots-tag", "retry-after"]) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
