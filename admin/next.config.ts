import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // A self-contained server for the Docker image (see Dockerfile).
  output: "standalone",
  // The server does not announce what it runs on.
  poweredByHeader: false,
  // Room for a facility's manual (50 MB and its form); past this, Next cuts a body short on its way through proxy.ts.
  experimental: { proxyClientMaxBodySize: "51mb" },
  async headers() {
    const shared = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    ];
    return [
      { source: "/((?!api/backend/).*)", headers: [{ key: "X-Frame-Options", value: "DENY" }, ...shared] },
      // A file from the backend (a certificate's PDF) is previewed in an iframe on the admin's own pages.
      { source: "/api/backend/:path*", headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }, ...shared] },
    ];
  },
};

export default createNextIntlPlugin("./src/i18n/request.ts")(nextConfig);
