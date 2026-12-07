// test/m05.mjs — M05 시나리오 비교 (M03 산식 재사용, 수기 기준값 대조). 금액=억.
function e2(n){ return Math.round(n*100)/100; }
function totalCost(buy,acq,brk,reg,etc){ return e2((buy||0)+(acq||0)+(brk||0)+(reg||0)+(etc||0)); }
function newLoanNeed(total,avail){ return e2(Math.max(0,(total||0)-(avail||0))); }
function shortfall(total,avail,loan){ return e2(Math.max(0,(total||0)-(avail||0)-(loan||0))); }
function pmtMan(principalEok,annualPct,years){ var P=(principalEok||0)*1e8, r=(annualPct||0)/100/12, n=(years||0)*12;
  if(n<=0||P<=0) return 0; var won=r>0? P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1) : P/n; return Math.round(won/1e4*10)/10; }
function scenSummary(sc, avail){
  var total=totalCost(sc.buyPrice,sc.acqTax,sc.brokerage,sc.registry,sc.etc);
  var need=newLoanNeed(total,avail);
  var short=shortfall(total,avail,sc.newLoan);
  var borrow=Math.min(sc.newLoan,need); if(borrow<0) borrow=0;
  return { total:total, need:need, short:short, borrow:e2(borrow), pmt:pmtMan(borrow,sc.rate,sc.years) };
}
function pickBest(list, avail){ // 최저 short, 동률이면 최저 pmt
  var best=-1, bs=null;
  for(var i=0;i<list.length;i++){ var s=scenSummary(list[i],avail);
    if(best<0 || s.short<bs.short || (s.short===bs.short && s.pmt<bs.pmt)){ best=i; bs=s; } }
  return best;
}

var pass=0, fail=0;
function eq(name,got,want){ var ok=got===want; console.log((ok?"✓":"✗")+" "+name+" → "+got+(ok?"":" (기대 "+want+")")); ok?pass++:fail++; }
function ok(name,c){ console.log((c?"✓":"✗")+" "+name); c?pass++:fail++; }

var AVAIL=9.7;
var A={buyPrice:15,acqTax:0.5,brokerage:0.1,registry:0.05,etc:0,newLoan:6,rate:4,years:30};
var B={buyPrice:18,acqTax:0.6,brokerage:0.1,registry:0.05,etc:0,newLoan:6,rate:4,years:30};
var sa=scenSummary(A,AVAIL), sb=scenSummary(B,AVAIL);
eq("A 총취득", sa.total, 15.65);
eq("A 필요대출", sa.need, 5.95);
eq("A 부족액(충족)", sa.short, 0);
eq("A borrow", sa.borrow, 5.95);
eq("B 총취득", sb.total, 18.75);
eq("B 필요대출", sb.need, 9.05);
eq("B 부족액", sb.short, 3.05);
eq("B borrow", sb.borrow, 6);
ok("A 월상환 < B 월상환 ("+sa.pmt+"<"+sb.pmt+")", sa.pmt<sb.pmt);
eq("최적안 = A(index 0)", pickBest([A,B],AVAIL), 0);
eq("최적안(순서 바꿔도) = B자리 아님→index1이 A", pickBest([B,A],AVAIL), 1);

console.log(`\n${pass} pass / ${fail} fail`);
if(fail) process.exit(1);
