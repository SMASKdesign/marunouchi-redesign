// 「静的ファイル＋PHP の版」（npm run build:static で作った dist-static/）を、手元の PHP で動かす（確認用）。
//   npm run preview:static  →  http://127.0.0.1:5662/
// メールは送らない：MA_MAIL_TRANSPORT=log で、送る代わりに .php-local/mail-log.txt に写しを残す。
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUB = path.join(ROOT, "dist-static", "public_html");
const DATA = path.join(ROOT, ".php-local");
if (!fs.existsSync(PUB)) {
  console.error("[preview:static] 先に npm run build:static を実行してください");
  process.exit(1);
}
fs.mkdirSync(DATA, { recursive: true });

const php = process.env.PHP_BIN || "php";
const port = process.env.PORT || "5662";
const child = spawn(
  php,
  ["-d", "display_errors=0", "-d", "log_errors=1", "-S", `127.0.0.1:${port}`, "-t", PUB, path.join(ROOT, "scripts", "php-router.php")],
  {
    stdio: "inherit",
    env: { ...process.env, MA_MAIL_TRANSPORT: "log", MA_DATA_DIR: DATA },
  },
);
child.on("exit", (code) => process.exit(code ?? 0));
