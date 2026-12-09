// 本番と同じ作り方で組み立てて 127.0.0.1:5661 で動かす（確認用）。
// 置き場を .next-prod に分けるので、開発中のプレビュー（5660）はそのまま使える。
import { spawnSync, spawn } from "node:child_process";

const env = { ...process.env, NEXT_DIST_DIR: ".next-prod" };
const npx = process.platform === "win32" ? "npx.cmd" : "npx";
const opts = { stdio: "inherit", env, shell: process.platform === "win32" };

const built = spawnSync(npx, ["next", "build"], opts);
if (built.status !== 0) process.exit(built.status ?? 1);
spawn(npx, ["next", "start", "-H", "127.0.0.1", "-p", "5661"], opts);
