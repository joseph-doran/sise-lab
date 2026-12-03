// build_deals.mjs — 국토부 개별 실거래(realprice_raw)를 '구별 파일'로 분할.
//  지도 in-box에서 평형 클릭 시 해당 구 파일만 지연 로드 → 날짜별 실거래 리스트.
//  출력: deals/<구index>.json = { "법정동|단지명": { 전용round: [[yyyymmdd, 만원, 층], ... 최근 N] } }
//  구 index는 complexes.json의 gu 배열 순서와 동일.
import fs from "node:fs";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dir = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.APT_SRC || join(__dir, "..", "아파트 시세 트래킹");
const rawCandidates = ["realprice_raw.jsonl", "realprice_raw.bak.jsonl"].map((f) => join(SRC, f));
const RAW = rawCandidates.find((p) => fs.existsSync(p) && fs.statSync(p).size > 1e6);
if (!RAW) { console.error("✗ realprice_raw(.bak).jsonl 없음"); process.exit(1); }

const cj = JSON.parse(fs.readFileSync(join(__dir, "complexes.json"), "utf8"));
const guIdx = {}; cj.gu.forEach((g, i) => { guIdx[g] = i; });
const N = 25, CAP = 90;           // 평형별 최근 N건 보존, 중간 트림 임계 CAP
const shards = new Map();         // gi → { "umd|apt": { area: [[d,man,fl],...] } }
let total = 0, kept = 0, skipRegion = 0;

// '오늘의 실거래'(지도 우상단 박스)용 — 최근 N일 거래를 모아, 가장 최근 날짜부터 가격 높은 순 상위.
const now = new Date();
const ymd = (ms) => { const c = new Date(ms); return c.getFullYear() * 10000 + (c.getMonth() + 1) * 100 + c.getDate(); };
const CUTOFF = ymd(now.getTime() - 14 * 86400000);   // 수집 풀(최근 14일)
const TOP_DAYS = 7, CUTOFF_TOP = ymd(now.getTime() - TOP_DAYS * 86400000); // 박스: 최근 7일 고가순
const recent = []; // {d, man, g, u, n, a, fl}

const rl = readline.createInterface({ input: fs.createReadStream(RAW, "utf8"), crlfDelay: Infinity });
const trim = (arr) => { arr.sort((a, b) => b[0] - a[0]); if (arr.length > N) arr.length = N; return arr; };

rl.on("line", (line) => {
  if (!line) return; let o; try { o = JSON.parse(line); } catch (e) { return; }
  total++;
  const gi = guIdx[o.region]; if (gi == null) { skipRegion++; return; }
  const area = Math.round(o.area); if (!area) return;
  const d = +String(o.date).replace(/-/g, ""); if (!d) return;
  const man = Math.round(o.amount / 10000);
  const fl = o.floor | 0;
  // 오늘의 실거래 후보(최근 14일·취소건 제외)
  if (!o.cdeal && d >= CUTOFF && man > 0) recent.push({ d, man, g: o.region, u: o.umd, n: o.apt, a: area, fl });
  let shard = shards.get(gi); if (!shard) { shard = {}; shards.set(gi, shard); }
  const k = o.umd + "|" + o.apt;
  let sub = shard[k]; if (!sub) { sub = {}; shard[k] = sub; }
  let arr = sub[area]; if (!arr) { arr = []; sub[area] = arr; }
  arr.push([d, man, fl]);
  if (arr.length > CAP) trim(arr);
});

rl.on("close", () => {
  const outDir = join(__dir, "deals");
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  let files = 0, bytes = 0;
  for (const [gi, shard] of shards) {
    for (const k in shard) for (const a in shard[k]) { trim(shard[k][a]); kept += shard[k][a].length; }
    const s = JSON.stringify(shard);
    fs.writeFileSync(join(outDir, gi + ".json"), s);
    files++; bytes += s.length;
  }
  // 오늘의 실거래(박스): 최근 TOP_DAYS일 내 계약 중 '가격 높은 순' 상위 24건.
  //  (최근 1일만 보면 신고지연으로 외곽 저가만 떠서 체감이 떨어짐 → 최근 7일 고가순이 헤드라인 거래를 보여줌)
  const maxd = recent.reduce((m, r) => (r.d > m ? r.d : m), 0);
  const top = recent.filter((r) => r.d >= CUTOFF_TOP)
    .sort((a, b) => b.man - a.man)
    .slice(0, 24)
    .map((r) => ({ d: r.d, g: r.g, u: r.u, n: r.n, a: r.a, man: r.man, fl: r.fl }));
  fs.writeFileSync(join(outDir, "_top.json"), JSON.stringify({ date: maxd || null, days: TOP_DAYS, rows: top }));
  console.log(`✓ 실거래 분할 완료: ${total.toLocaleString()}건 읽음 · 보존 ${kept.toLocaleString()}건 · 구파일 ${files}개 (${(bytes / 1048576).toFixed(1)}MB) · 구밖 스킵 ${skipRegion.toLocaleString()}`);
  console.log(`  오늘의 실거래 _top.json: 최신계약일 ${maxd || "-"} · 최근 ${TOP_DAYS}일 고가순 ${top.length}건 (14일 풀 ${recent.length.toLocaleString()})`);
});
