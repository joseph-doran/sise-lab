// test/m01.mjs — M01 갈아탈 곳 정하기(필요 금액·금액대 필터) 단위테스트 (단위=억, 수기 대조)
// 얼마 가졌는지 묻지 않음. 단지→필요 금액, 금액대→단지 범위. 필요 금액 ≈ 현재 중위 실거래(r.c=백만원).
function gapE1(n){ return Math.round(n*10)/10; }
function needEok(r){ return gapE1(r.c/100); }                 // 백만원 → 억(소수1)
function inRange(p, mn, mx){ if(mn && p<mn) return false; if(mx && p>mx) return false; return true; }

const r2=(n)=>Math.round(n*100)/100;
let pass=0, fail=0;
function eq(name,got,want){ const ok=r2(got)===r2(want); console.log((ok?"✓":"✗")+" "+name+" → "+got+(ok?"":" (기대 "+want+")")); ok?pass++:fail++; }
function tf(name,got,want){ const ok=got===want; console.log((ok?"✓":"✗")+" "+name+" → "+got+(ok?"":" (기대 "+want+")")); ok?pass++:fail++; }

// 필요 금액(현재 중위)
eq("필요 금액 1550백만=15.5억", needEok({c:1550}), 15.5);
eq("필요 금액 반올림(소수1)", needEok({c:1234}), 12.3);

// 금액대 필터: min~max (억). 제한 0은 무시.
tf("12억 집, 10~14 범위 포함", inRange(12, 10, 14), true);
tf("9억 집, 10~14 범위 제외(하한)", inRange(9, 10, 14), false);
tf("15억 집, 10~14 범위 제외(상한)", inRange(15, 10, 14), false);
tf("경계 10억 포함", inRange(10, 10, 14), true);
tf("상한만(≤14)", inRange(13, 0, 14), true);
tf("하한만(≥10)", inRange(8, 10, 0), false);
tf("무제한(0,0)은 전부 포함", inRange(99, 0, 0), true);

// 지역 계층 필터(시도→시(경기)→구). REGION_MAP 축약본으로 regMatch 검증
const RM={ "강남구":{p:"서울"}, "연수구":{p:"인천"},
  "수원영통구":{p:"경기",c:"수원시",g:"영통구"}, "성남분당구":{p:"경기",c:"성남시",g:"분당구"},
  "광주시":{p:"경기",c:"광주시"} };
function regMatch(rkey, sel){ const m=RM[rkey]; if(!m) return !sel.prov;
  if(sel.prov && m.p!==sel.prov) return false;
  if(sel.prov==="경기" && sel.city && m.c!==sel.city) return false;
  if(sel.gu){ const leaf=m.g||rkey; if(leaf!==sel.gu) return false; } return true; }
tf("전체(필터없음) 포함", regMatch("강남구",{}), true);
tf("서울 강남구 · 시도=경기 → 제외", regMatch("강남구",{prov:"경기"}), false);
tf("경기 수원영통 · 경기/수원시/영통구 → 포함", regMatch("수원영통구",{prov:"경기",city:"수원시",gu:"영통구"}), true);
tf("경기 성남분당 · 시=수원시 → 제외", regMatch("성남분당구",{prov:"경기",city:"수원시"}), false);
tf("경기 일반시 광주시 · 경기 → 포함", regMatch("광주시",{prov:"경기"}), true);
tf("인천 연수구 · 시도=인천/구=연수구 → 포함", regMatch("연수구",{prov:"인천",gu:"연수구"}), true);

// 가격·평형 듀얼 슬라이더(상한이 cap이면 무제한). PMAX=60억, AMAX=220㎡
const PMAX=60, AMAX=220;
function priceIn(p,lo,hi){ if(p<lo) return false; if(hi<PMAX && p>hi) return false; return true; }
function areaIn(a,lo,hi){ if(a<lo) return false; if(hi<AMAX && a>hi) return false; return true; }
tf("가격 10~20: 15 포함", priceIn(15,10,20), true);
tf("가격 10~20: 9 제외", priceIn(9,10,20), false);
tf("가격 상한=cap(60): 290도 포함(무제한)", priceIn(290,30,60), true);
tf("평형 60~85: 77 포함", areaIn(77,60,85), true);
tf("평형 60~85: 90 제외", areaIn(90,60,85), false);
tf("평형 상한=cap(220): 424 포함(무제한)", areaIn(424,100,220), true);

console.log(`\n${pass} pass / ${fail} fail`);
if(fail) process.exit(1);
