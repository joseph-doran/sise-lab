// test/m03.mjs — M03 자금 시뮬레이터 산식 단위테스트 (스펙 §13, 수기 기준값 대조)
// 금액 단위=억, 월 상환액=만원. 템플릿의 totalCost/newLoanNeed/shortfall/pmtMan과 동일 산식.
function e2(n){ return Math.round(n*100)/100; }
function totalCost(buy,acq,brk,reg,etc){ return e2((buy||0)+(acq||0)+(brk||0)+(reg||0)+(etc||0)); }
function newLoanNeed(total,avail){ return e2(Math.max(0,(total||0)-(avail||0))); }
function shortfall(total,avail,loan){ return e2(Math.max(0,(total||0)-(avail||0)-(loan||0))); }
function pmtMan(principalEok,annualPct,years){                 // 원리금균등 월 상환액(만원)
  var P=(principalEok||0)*1e8, r=(annualPct||0)/100/12, n=(years||0)*12;
  if(n<=0||P<=0) return 0;
  var won = r>0 ? P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1) : P/n;
  return Math.round(won/1e4*10)/10;                            // 만원, 소수1
}

var pass=0, fail=0;
function eq(name, got, want){ var ok=got===want; console.log((ok?"✓":"✗")+" "+name+" → "+got+(ok?"":" (기대 "+want+")")); ok?pass++:fail++; }
function ok(name, cond){ console.log((cond?"✓":"✗")+" "+name); cond?pass++:fail++; }

// 1) 총취득비용
eq("총취득비용", totalCost(15,0.5,0.1,0.05,0), 15.65);
// 2) 필요 신규대출 = max(0, 총취득 − 가용)
eq("필요 신규대출", newLoanNeed(16,5.7), 10.3);
// 3) 자금 부족액 = max(0, 총취득 − 가용 − 대출)
eq("자금 부족액", shortfall(16,5.7,6), 4.3);
// 4) 충족(여유) → 0
eq("부족액 충족", shortfall(10,5.7,6), 0);
// 5) 월 상환 r=0: 원금 3.6억 / 360개월 = 100만원
eq("월상환 r=0", pmtMan(3.6,0,30), 100);
// 6) 금리 민감도 단조 증가(3% < 4% < 5%)
var p3=pmtMan(5,3,30), p4=pmtMan(5,4,30), p5=pmtMan(5,5,30);
ok("민감도 단조 ("+p3+"<"+p4+"<"+p5+")", p3<p4 && p4<p5);
// 7) 알려진 상환액(수기 교차검증): 원금 5억·4%·30년 ≈ 238.7만원 (±0.5)
ok("월상환 5억·4%·30년 ≈238.7 (got "+p4+")", Math.abs(p4-238.7)<0.5);

console.log(`\n${pass} pass / ${fail} fail`);
if(fail) process.exit(1);
