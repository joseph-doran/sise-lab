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

console.log(`\n${pass} pass / ${fail} fail`);
if(fail) process.exit(1);
