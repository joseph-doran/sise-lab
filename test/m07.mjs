// test/m07.mjs — M07 종합 평가(투명 가중치 점수) 산식 단위테스트. 공개 지표만·수기 대조.
function clamp(x,lo,hi){ return x<lo?lo:(x>hi?hi:x); }
function r1(n){ return Math.round(n*10)/10; }
function sGap(pct){ return pct==null?null:r1(clamp(100-pct,0,100)); }
function sRecov(recov){ return r1(clamp(100-recov,0,100)); }
function sFund(avail,newLoan,refEok){ return refEok>0? r1(clamp((avail+newLoan)/refEok*100,0,100)) : null; }
function sLiq(d){ return r1(clamp((d||0)/5,0,100)); }
function sHh(h){ return r1(clamp((h||0)/20,0,100)); }
function composite(scores, weights){
  var num=0, den=0;
  for(var k in weights){ if(scores[k]==null) continue; num+=scores[k]*weights[k]; den+=weights[k]; }
  return den>0? r1(num/den) : null;
}

var pass=0, fail=0;
function eq(name,got,want){ var ok=got===want; console.log((ok?"✓":"✗")+" "+name+" → "+got+(ok?"":" (기대 "+want+")")); ok?pass++:fail++; }

eq("sGap(20)", sGap(20), 80);
eq("sGap(null)", sGap(null), null);
eq("sRecov(40)", sRecov(40), 60);
eq("sFund 충분→clamp100", sFund(9.7,6,15), 100);
eq("sFund 48.5", sFund(9.7,0,20), 48.5);
eq("sFund 참고가0→null", sFund(9.7,6,0), null);
eq("sLiq(312)", sLiq(312), 62.4);
eq("sLiq(600)→100", sLiq(600), 100);
eq("sHh(1024)", sHh(1024), 51.2);
eq("sHh(2500)→100", sHh(2500), 100);
var W={gap:30,recov:20,fund:20,liq:15,hh:15};
eq("종합 73.0", composite({gap:80,recov:60,fund:100,liq:62.4,hh:51.2}, W), 73);
eq("종합(자금 제외) 66.3", composite({gap:80,recov:60,fund:null,liq:62.4,hh:51.2}, W), 66.3);

console.log(`\n${pass} pass / ${fail} fail`);
if(fail) process.exit(1);
