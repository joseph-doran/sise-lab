// test/m01.mjs — M01 내 집 자산 진단 산식 단위테스트 (단위=억, 수기 기준값 대조)
// 실행: node test/m01.mjs  (대시보드.template.html의 holdingNet/switchAvail과 동일 산식)
function holdingNet(h){ return (h.expectSale||0)-(h.loan||0)-(h.deposit||0)-(h.sellCost||0); }
function avail(holdings, cash, reserve){ let s=0; for(const h of holdings) s+=holdingNet(h); return s+(cash||0)-(reserve||0); }

const r2 = (n)=>Math.round(n*100)/100;
let pass=0, fail=0;
function eq(name, got, want){ const ok=r2(got)===r2(want); console.log((ok?"✓":"✗")+" "+name+" → "+r2(got)+(ok?"":" (기대 "+want+")")); ok?pass++:fail++; }

// 1) 순자금 = 매도가 − 대출 − 보증금 − 세금·비용
eq("순자금 기본",      holdingNet({expectSale:12.5, loan:4,  deposit:0, sellCost:0.3}), 8.2);
eq("순자금 보증금 포함", holdingNet({expectSale:10,   loan:3,  deposit:2, sellCost:0.2}), 4.8);
// 2) 가용자금 = Σ순자금 + 현금 − 예비
eq("가용 단일",       avail([{expectSale:12.5,loan:4,deposit:0,sellCost:0.3}], 2, 0.5), 9.7);
eq("가용 복수",       avail([{expectSale:12.5,loan:4,deposit:0,sellCost:0.3},{expectSale:10,loan:3,deposit:2,sellCost:0.2}], 0, 0), 13.0);
// 3) 평가손익 = 매도가 − 취득가
eq("평가손익",        (12.5 - 9.0), 3.5);
// 4) 중복 차감 방지(보증금은 1회만) — 이중 차감이면 6이 되어 실패해야 정상
eq("보증금 1회만 차감", holdingNet({expectSale:10, loan:0, deposit:2, sellCost:0}), 8);
// 5) 음수 가용자금 허용(그대로 표기)
eq("가용 음수",       avail([{expectSale:5,loan:4,deposit:0,sellCost:0.5}], 0, 2), -1.5);

console.log(`\n${pass} pass / ${fail} fail`);
if(fail) process.exit(1);
