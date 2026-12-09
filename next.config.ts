import type { NextConfig } from "next";

// どのページにも付ける安全のための応答ヘッダー
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  // 本番と同じ形の確認（npm run preview:prod）は別の置き場に作り、開発中のプレビューを壊さない
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // このフォルダーを基準にする（上の階層に別の package-lock.json があっても迷わない）
  outputFileTracingRoot: process.cwd(),
  trailingSlash: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
