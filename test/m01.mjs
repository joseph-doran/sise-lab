// test/m01.mjs — M01 자금 현황(담백 모델) 산식 단위테스트 (단위=억, 수기 기준값 대조)
// 실행: node test/m01.mjs  (대시보드.template.html의 switchAvail과 동일 산식)
// 가용자산 = 보유 현금 + 추가 대출 가능액 − 예비자금
function switchAvail(cash, loanAvail, reserve){ return (cash||0)+(loanAvail||0)-(reserve||0); }

const r2 = (n)=>Math.round(n*100)/100;
let pass=0, fail=0;
function eq(name, got, want){ const ok=r2(got)===r2(want); console.log((ok?"✓":"✗")+" "+name+" → "+r2(got)+(ok?"":" (기대 "+want+")")); ok?pass++:fail++; }

eq("현금만",            switchAvail(9.7, 0, 0),   9.7);
eq("현금+대출",         switchAvail(5,   4, 0),   9.0);
eq("예비 차감",         switchAvail(5,   4, 0.5), 8.5);
eq("전부 반영",         switchAvail(3.2, 6.8, 1), 9.0);
eq("대출만",            switchAvail(0,   7, 0),   7.0);
eq("예비가 더 큰 음수",  switchAvail(2,   0, 3),  -1.0);
eq("빈 값(0)",          switchAvail(),            0);

console.log(`\n${pass} pass / ${fail} fail`);
if(fail) process.exit(1);
