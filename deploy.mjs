// 시세플러스 공개 배포: node deploy.mjs  (사용자가 "배포"라고 명시할 때만 실행)
//  build → 품질 게이트(통과해야 진행) → git add/commit/push (joseph-doran/sise-lab → Pages).
//  ⚠ 국토부 공개 실거래만 올라간다(호가·급지스코어·분양권전매·수급 IP 제외). --skip-qa로 게이트 우회 가능.
import { execSync, execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const run = (cmd) => { console.log("$ " + cmd); execSync(cmd, { stdio: "inherit", cwd: ROOT }); };
const git = (args) => { console.log("$ git " + args.join(" ")); execFileSync("git", args, { stdio: "inherit", cwd: ROOT }); };

run("node build.mjs");

// 품질 게이트: 통과해야 배포. 실패 시 중단.
if (!process.argv.includes("--skip-qa")) {
  const GATE = path.join(ROOT, "..", "아파트 시세 트래킹", "qa", "run_all.mjs");
  if (fs.existsSync(GATE)) {
    console.log("$ 품질 게이트(--sise-only)…");
    try { execFileSync("node", [GATE, "--sise-only"], { stdio: "inherit", cwd: path.dirname(GATE) }); }
    catch { console.error("\n⛔ 품질 게이트 실패 — 배포를 중단합니다. (우회: node deploy.mjs --skip-qa)"); process.exit(1); }
  } else console.log("(품질 게이트 스크립트 없음 — 건너뜀)");
}

const MSG = `시세플러스 배포 갱신\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`;
try {
  git(["add", "-A"]);
  git(["-c", "user.name=joseph-doran", "-c", "user.email=joseph-doran@users.noreply.github.com", "commit", "-q", "-m", MSG]);
  git(["push", "-q", "origin", "main"]);
  console.log("\n✅ 배포 완료 → https://joseph-doran.github.io/sise-lab/ (1~2분 후 반영)");
} catch (e) {
  console.log("변경 사항이 없거나 푸시 실패(변경 없음일 수 있음). 위 메시지를 확인하세요.");
}
