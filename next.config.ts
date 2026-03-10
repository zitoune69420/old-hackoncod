import type { NextConfig } from "next";

// Domaines autorisés pour les ressources externes (CSP)
const CSP_IMG_SRC = [
  "'self'",
  "data:",
  "blob:",
  "https://cdn.discordapp.com",
  "https://i.imgur.com",
  "https://media.tenor.com",
  "https://*.supabase.co",
  "https://supabase.co",
].join(" ");

const CSP_CONNECT_SRC = [
  "'self'",
  "https://vitals.vercel-insights.com",
  "https://va.vercel-insights.com",
  "https://*.vercel-insights.com",
  "https://discord.com",
  "https://discord.gg",
  "https://*.supabase.co",
  "https://supabase.co",
].join(" ");

// CSP stricte contre XSS (Next.js nécessite unsafe-inline pour l'hydratation)
function getContentSecurityPolicy(isProd: boolean) {
  const directives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'", // Next.js hydration
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    `img-src ${CSP_IMG_SRC}`,
    `connect-src ${CSP_CONNECT_SRC}`,
    "frame-ancestors 'none'", // Protection clickjacking (CSP)
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ];
  if (isProd) {
    directives.push("upgrade-insecure-requests");
  }
  return directives.join("; ");
}

// Trusted Types en mode report-only (atténue XSS DOM sans casser l'app)
const TRUSTED_TYPES_REPORT_ONLY = [
  "require-trusted-types-for 'script'",
  "trusted-types default 'allow-duplicates'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    const isProd = process.env.NODE_ENV === "production";
    return [
      {
        source: "/:path*",
        headers: [
          // XSS - protection
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          // Clickjacking - XFO + CSP frame-ancestors
          { key: "X-Frame-Options", value: "DENY" },
          // Isolation origine - COOP
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
          // Referrer
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Permissions
          {
            key: "Permissions-Policy",
            value: "geolocation=(), microphone=(), camera=(), payment=()",
          },
          // CSP - protection XSS
          {
            key: "Content-Security-Policy",
            value: getContentSecurityPolicy(isProd),
          },
          // Trusted Types - report-only pour XSS DOM
          {
            key: "Content-Security-Policy-Report-Only",
            value: TRUSTED_TYPES_REPORT_ONLY,
          },
          // HSTS - uniquement en production (HTTPS garanti)
          ...(isProd
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=31536000; includeSubDomains; preload",
                },
              ]
            : []),
        ],
      },
    ];
  },
  experimental: {
    optimizePackageImports: ['lucide-react', '@heroicons/react'],
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.discordapp.com',
      },
      {
        protocol: 'https',
        hostname: 'i.imgur.com',
      },
      {
        protocol: 'https',
        hostname: 'media.tenor.com',
      },
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'supabase.co',
      },
    ],
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        'fs/promises': false,
        net: false,
        tls: false,
        crypto: false,
        stream: false,
        url: false,
        zlib: false,
        http: false,
        https: false,
        assert: false,
        os: false,
        path: false,
      };
    }
    return config;
  },
};

export default nextConfig;
