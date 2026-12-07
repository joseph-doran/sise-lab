// test/m06.mjs — M06 가격 모니터링(로컬 기준선 재방문 변동) 산식 단위테스트. c/m=백만원, 변동=억.
function gapE1(n){ return Math.round(n*10)/10; }
function monDelta(base, cur){ if(!base) return null; return { dc:gapE1((cur.c-base.c)/100), dm:gapE1((cur.m-base.m)/100), newHigh: cur.m>base.m }; }
function monUnion(holdings, targets){ var seen={}, out=[];
  function add(k,a,n){ var id=k+"|"+a; if(seen[id]) return; seen[id]=1; out.push({key:k,area:a,n:n}); }
  holdings.forEach(function(h){ add(h.key,h.area,h.n); });
  targets.forEach(function(t){ add(t.key,t.area,t.n); });
  return out;
}

var pass=0, fail=0;
function eq(name,got,want){ var ok=JSON.stringify(got)===JSON.stringify(want); console.log((ok?"✓":"✗")+" "+name+" → "+JSON.stringify(got)+(ok?"":" (기대 "+JSON.stringify(want)+")")); ok?pass++:fail++; }

eq("상승+신고가", monDelta({c:1000,m:1200},{c:1100,m:1250}), {dc:1,dm:0.5,newHigh:true});
eq("하락", monDelta({c:1000,m:1200},{c:950,m:1200}), {dc:-0.5,dm:0,newHigh:false});
eq("변동없음", monDelta({c:1000,m:1200},{c:1000,m:1200}), {dc:0,dm:0,newHigh:false});
eq("기준선 없음", monDelta(null,{c:1000,m:1200}), null);
// 대상 중복 제거: 보유[A84] + 목표[A84, B84] → 2개(A 1회)
var u=monUnion([{key:"구|동|A",area:84,n:"내집"}],[{key:"구|동|A",area:84,n:"내집"},{key:"구|동|B",area:84,n:"목표"}]);
eq("대상 중복제거 수", u.length, 2);
eq("대상 순서(보유 먼저)", u.map(function(x){return x.key;}), ["구|동|A","구|동|B"]);

console.log(`\n${pass} pass / ${fail} fail`);
if(fail) process.exit(1);
