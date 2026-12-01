import "server-only";

// The BFF holds the backend's tokens in HttpOnly cookies: browser JavaScript never sees them (the backend's
// TokenPairDto is designed for exactly this). Access token: short-lived; refresh token: rotated on every use.
export const ACCESS_COOKIE = "aiaetar_at";
export const REFRESH_COOKIE = "aiaetar_rt";

export type TokenPair = {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
};

export type CookieToSet = { name: string; value: string; expires: Date };

const secure = process.env.NODE_ENV === "production";

export const cookieOptions = (expires: Date) => ({ httpOnly: true, secure, sameSite: "lax" as const, path: "/", expires });

export function sessionCookies(tokens: TokenPair): CookieToSet[] {
  return [
    { name: ACCESS_COOKIE, value: tokens.accessToken, expires: new Date(tokens.accessTokenExpiresAt) },
    { name: REFRESH_COOKIE, value: tokens.refreshToken, expires: new Date(tokens.refreshTokenExpiresAt) },
  ];
}

// True when the access token is missing, unreadable, or expires within the margin: refresh before using it.
export function accessTokenStale(token: string | undefined, marginSeconds = 30): boolean {
  if (!token) return true;
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")) as { exp?: number };
    return !payload.exp || payload.exp - marginSeconds <= Date.now() / 1000;
  } catch {
    return true;
  }
}
