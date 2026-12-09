import type { NextConfig } from "next";
import { SECURITY_HEADERS } from "./lib/securityHeaders";

// 静的ファイル＋PHP の版（npm run build:static）は、ページを作り置きの HTML に書き出す。
// そのときヘッダーは .htaccess が付けるので、ここでは付けない（書き出しでは使えない）
const STATIC = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  // 本番と同じ形の確認（npm run preview:prod）は別の置き場に作り、開発中のプレビューを壊さない
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // このフォルダーを基準にする（上の階層に別の package-lock.json があっても迷わない）
  outputFileTracingRoot: process.cwd(),
  trailingSlash: true,
  poweredByHeader: false,
  ...(STATIC
    ? { output: "export" as const }
    : {
        async headers() {
          return [{ source: "/:path*", headers: SECURITY_HEADERS }];
        },
      }),
};

export default nextConfig;
