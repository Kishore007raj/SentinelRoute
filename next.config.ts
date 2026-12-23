import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ── Performance ────────────────────────────────────────────────────────────
  compress: true,
  devIndicators: false,
  productionBrowserSourceMaps: false,

  // ── Images ─────────────────────────────────────────────────────────────────
  images: {
    formats: ["image/avif", "image/webp"],
  },

  // ── Turbopack (Next.js 16 default bundler) ─────────────────────────────────
  turbopack: {},

  // ── Security & performance headers ────────────────────────────────────────
  async headers() {
    const rules: import("next").Header[] = [
      {
        // Apply to every route
        source: "/(.*)",
        headers: [
          // Prevent MIME-type sniffing
          { key: "X-Content-Type-Options",    value: "nosniff" },
          // Block iframe embedding (clickjacking)
          { key: "X-Frame-Options",            value: "DENY" },
          // Legacy XSS filter (belt-and-braces)
          { key: "X-XSS-Protection",           value: "1; mode=block" },
          // Limit referrer leakage
          { key: "Referrer-Policy",            value: "strict-origin-when-cross-origin" },
          // Restrict browser feature access
          { key: "Permissions-Policy",         value: "camera=(), microphone=(), geolocation=()" },
          // Strict transport security — 1 year, include subdomains
          { key: "Strict-Transport-Security",  value: "max-age=31536000; includeSubDomains; preload" },
          // Content-Security-Policy — tightened for SentinelRoute
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              // script-src: Google's auth SDK required for signInWithRedirect
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.gstatic.com https://apis.google.com https://accounts.google.com",
              "style-src 'self' 'unsafe-inline' https://www.gstatic.com https://fonts.googleapis.com",
              "img-src 'self' data: blob: https://*.basemaps.cartocdn.com https://unpkg.com https://*.tile.openstreetmap.org https://lh3.googleusercontent.com https://www.gstatic.com",
              "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://accounts.google.com https://firebase.googleapis.com https://apis.google.com wss://ws.sentinel-route.com",
              "frame-src 'self' https://accounts.google.com https://*.firebaseapp.com",
              "font-src 'self' https://fonts.gstatic.com data:",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join("; "),
          },
        ],
      },
      {
        // Prevent caching of API responses by default
        source: "/api/(.*)",
        headers: [
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate" },
          { key: "X-Robots-Tag",  value: "noindex" },
        ],
      },
    ];

    // Cache static assets aggressively — production only.
    // In development, Next.js serves un-hashed assets; a long-lived
    // Cache-Control header breaks HMR and triggers a startup warning.
    if (process.env.NODE_ENV === "production") {
      rules.push({
        source: "/_next/static/(.*)",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      });
    }

    return rules;
  },
};

export default nextConfig;
