import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_PRODUCTION_HOSTS } from "@/lib/securityHeaders";

// 本番の URL（marunouchi-asset.co.jp）以外で開かれたときは、検索に出さない。
// 確認用の vercel.app や手元のプレビューが、本物より先に検索結果へ出るのを防ぐ。
// 「PRODUCTION_HOSTS=」と空で書いても本番が検索から消えないよう、空・0件のときは決まりの住所に戻す
const DEFAULT_HOSTS = DEFAULT_PRODUCTION_HOSTS;
const listed = (process.env.PRODUCTION_HOSTS ?? "")
  .split(",")
  .map((h) => h.trim().toLowerCase())
  .filter(Boolean);
const PRODUCTION_HOSTS = listed.length ? listed : DEFAULT_HOSTS;

export function middleware(req: NextRequest) {
  const res = NextResponse.next();
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  // 127.0.0.1 や localhost は「nginx などの後ろで Host が渡っていない」場合もあるので、
  // 本番を誤って検索から外さないよう、ここでは付けない（外から見える住所ではないため害もない）
  const loopback = host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host === "";
  if (!loopback && !PRODUCTION_HOSTS.includes(host)) {
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
