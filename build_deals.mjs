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
// ── 오늘의 실거래(신고일 기준) ─────────────────────────────────────────────
//  국토부 공개 API는 '신고일'을 주지 않으므로, 매일 데이터를 비교해 '어제 없던 거래 = 오늘 신고'로 역산한다.
//  deal_reg.json(지문→최초관측일)을 유지. 최초 구동(부트스트랩)은 소급 불가하여 계약일로 백필(=오늘 신고 아님).
const now = new Date();
const ymd = (ms) => { const c = new Date(ms); return c.getFullYear() * 10000 + (c.getMonth() + 1) * 100 + c.getDate(); };
const TODAY = ymd(now.getTime());
const CUTOFF90 = ymd(now.getTime() - 90 * 86400000);  // 신고추적 대상(최근 90일 계약)
const TOP_DAYS = 7, CUTOFF_TOP = ymd(now.getTime() - TOP_DAYS * 86400000); // fallback: 최근 7일 고가순
// '오늘 신고'는 계약일이 최근 40일 이내인 거래만(신고기한 30일+반영지연 여유). 수집범위 확대 때 뒤늦게 발견된 옛 거래가 오늘로 새는 것 방지.
const RECENT_DAYS = 40, CUTOFF_RECENT = ymd(now.getTime() - RECENT_DAYS * 86400000);
const REGSTORE = join(SRC, "deal_reg.json");
let REG = null; try { REG = JSON.parse(fs.readFileSync(REGSTORE, "utf8")); } catch (e) { REG = null; }
const BOOTSTRAP = !REG; REG = REG || {};
const cur = new Map(); // fp → {deal, man, g, u, n, a, fl} (최근 90일, 신고추적용)
const latest = new Map(); // "gi|umd|apt" → {d, man} (단지별 최신 실거래 · 지도 핀 가격 표시용)
const histMax = new Map(); // "region|umd|apt|area" → 전 기간 최고 실거래가(만원, 취소 제외) · '오늘 신고가' 판정용

const trim = (arr) => { arr.sort((a, b) => b[0] - a[0]); if (arr.length > N) arr.length = N; return arr; };
// 한 줄 → {o, area, d, man, fl, fp}. 거래 고유지문 fp = 법정동|지번|단지|전용round|계약일|만원|층
const parse = (line) => {
  if (!line) return null; let o; try { o = JSON.parse(line); } catch (e) { return null; }
  const area = Math.round(o.area); const d = +String(o.date).replace(/-/g, "");
  if (!area || !d) return null;
  const man = Math.round(o.amount / 10000); const fl = o.floor | 0;
  const fp = o.lawd + "|" + (o.jibun || "") + "|" + o.apt + "|" + area + "|" + d + "|" + man + "|" + fl;
  return { o, area, d, man, fl, fp };
};
const scan = (onRec) => new Promise((res) => {
  const rl = readline.createInterface({ input: fs.createReadStream(RAW, "utf8"), crlfDelay: Infinity });
  rl.on("line", onRec); rl.on("close", res);
});

// ── 1차 패스: 해제(거래취소) 지문 수집 ───────────────────────────────────────
//  국토부는 해제건을 cdealType="O" 행으로 주는데, 과거 '정상'으로 관측된 원본 행이 raw에 함께 남아
//  (!o.cdeal 만으로는 원본 짝이 통과함). 해제 지문을 모아 2차 패스에서 원본 짝까지 제외한다.
const canceled = new Set();
let cancelRows = 0;
await scan((line) => { const p = parse(line); if (p && p.o.cdeal) { canceled.add(p.fp); cancelRows++; } });

// ── 2차 패스: 분할·집계 (해제 지문은 원본 짝 포함 완전 제외) ─────────────────
let dropped = 0;
await scan((line) => {
  const p = parse(line); if (!p) return;
  total++;
  const { o, area, d, man, fl, fp } = p;
  const gi = guIdx[o.region]; if (gi == null) { skipRegion++; return; }
  if (o.cdeal || canceled.has(fp)) { dropped++; return; } // 해제 거래 제외(원본 짝 포함)
  // 단지별 최신 실거래(핀 가격용): 최신일 우선·동일일 최고가 / 전 기간 최고가(신고가 판정)
  if (man > 0) {
    const lk = gi + "|" + o.umd + "|" + o.apt;
    const ex = latest.get(lk);
    if (!ex || d > ex.d || (d === ex.d && man > ex.man)) latest.set(lk, { d, man });
    const hk = o.region + "|" + o.umd + "|" + o.apt + "|" + area;
    const hm = histMax.get(hk); if (hm == null || man > hm) histMax.set(hk, man);
  }
  // 신고추적 후보(최근 90일) — 지문으로 신규 등장 감지
  if (d >= CUTOFF90 && man > 0 && !cur.has(fp)) cur.set(fp, { deal: d, man, g: o.region, u: o.umd, n: o.apt, a: area, fl });
  let shard = shards.get(gi); if (!shard) { shard = {}; shards.set(gi, shard); }
  const k = o.umd + "|" + o.apt;
  let sub = shard[k]; if (!sub) { sub = {}; shard[k] = sub; }
  let arr = sub[area]; if (!arr) { arr = []; sub[area] = arr; }
  arr.push([d, man, fl]);
  if (arr.length > CAP) trim(arr);
});

{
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
  // 신고일 역산: cur(오늘 데이터의 최근90일 지문)과 REG(과거 관측) 비교 → 신규=오늘 신고.
  const newReg = {}; const todayRows = [];
  for (const [fp, v] of cur) {
    const r = REG[fp] || (BOOTSTRAP ? v.deal : TODAY); // 부트스트랩이면 계약일로 백필(오늘 신고 아님)
    newReg[fp] = r;
    if (r === TODAY && v.deal >= CUTOFF_RECENT) {
      // 신고가: 이 거래가가 해당 단지·평형 전 기간 최고가 이상(=역대 최고가 경신·동률)
      const nh = v.man >= (histMax.get(v.g + "|" + v.u + "|" + v.n + "|" + v.a) || 0) ? 1 : 0;
      todayRows.push({ deal: v.deal, reg: r, g: v.g, u: v.u, n: v.n, a: v.a, man: v.man, fl: v.fl, nh });
    }
  }
  fs.writeFileSync(REGSTORE, JSON.stringify(newReg)); // 스토어 갱신(현재 90일 지문만 유지 → 자동 프루닝)
  const nhCount = todayRows.filter((r) => r.nh).length; // 오늘 신고분 중 신고가 건수
  todayRows.sort((a, b) => b.man - a.man);
  // 기본: 오늘 신고분. 단, 0건이면(부트스트랩 당일·이른 시각) 박스가 비지 않도록 최근 실거래 고가순으로 폴백.
  let out, note;
  if (todayRows.length > 0) {
    out = { mode: "reg", date: TODAY, nh: nhCount, rows: todayRows.slice(0, 40) };
    note = `오늘(${TODAY}) 신고 ${todayRows.length}건(신고가 ${nhCount}) → 표시 ${out.rows.length}`;
  } else {
    // 폴백: 최근 계약일 고가순(윈도우를 넓혀가며 최소 1건 확보)
    let recent = [];
    for (const days of [7, 14, 30, 90]) {
      const cut = ymd(now.getTime() - days * 86400000);
      recent = [...cur.values()].filter((v) => v.deal >= cut)
        .map((v) => ({ deal: v.deal, g: v.g, u: v.u, n: v.n, a: v.a, man: v.man, fl: v.fl }));
      if (recent.length >= 10) { out = { mode: "recent", date: TODAY, days, nh: 0, rows: recent.sort((a, b) => b.man - a.man).slice(0, 40) }; break; }
    }
    if (!out) out = { mode: "recent", date: TODAY, days: 90, nh: 0, rows: recent.sort((a, b) => b.man - a.man).slice(0, 40) };
    note = `오늘 신고 0건 → 최근 ${out.days}일 고가순 폴백 ${out.rows.length}건${BOOTSTRAP ? " · 베이스라인" : ""}`;
  }
  fs.writeFileSync(join(outDir, "_top.json"), JSON.stringify(out));
  // 단지별 최신 실거래가(핀 표시용) — { "gi|umd|apt": [만원, yyyymmdd] }
  const latObj = {};
  for (const [k, v] of latest) latObj[k] = [v.man, v.d];
  fs.writeFileSync(join(outDir, "_latest.json"), JSON.stringify(latObj));
  console.log(`  핀 가격 _latest.json: 단지 ${latest.size.toLocaleString()}개`);
  console.log(`✓ 실거래 분할 완료: ${total.toLocaleString()}건 읽음 · 보존 ${kept.toLocaleString()}건 · 구파일 ${files}개 (${(bytes / 1048576).toFixed(1)}MB) · 구밖 스킵 ${skipRegion.toLocaleString()}`);
  console.log(`  해제(거래취소) 제외: 해제행 ${cancelRows.toLocaleString()} · 원본짝 포함 제외 ${dropped.toLocaleString()}건`);
  console.log(`  오늘의 실거래 _top.json [${out.mode}]: ${note} · 신고추적 지문 ${cur.size.toLocaleString()}개${BOOTSTRAP ? " · 베이스라인 생성" : ""}`);
}
