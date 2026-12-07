// test/m08.mjs — M08 통합 대시보드 집계/표시 로직 단위테스트 (수기 대조).
// M01~M07 산식은 각 test에서 검증됨. 여기선 요약 집계만.
function e2(n){ return Math.round(n*100)/100; }
function shortfall(total,avail,loan){ return e2(Math.max(0,(total||0)-(avail||0)-(loan||0))); }
// 가격 변동 집계: 델타 배열(dc 값; null=기준선없음)에서 상승/하락 수
function monCountsFromDeltas(deltas){ var up=0,dn=0; for(var i=0;i<deltas.length;i++){ var d=deltas[i]; if(d==null) continue; if(d>0)up++; else if(d<0)dn++; } return {up:up,dn:dn}; }
// 자금 상태 표기
function fundStatus(total,avail,loan){ var sh=shortfall(total,avail,loan); return sh>0? ("부족 "+sh+"억") : "충족"; }
// 종합 1위 선택(총점 -1=계산불가, 내림차순 첫 유효)
function topCard(cards){ var s=cards.slice().sort(function(a,b){return b.total-a.total;}); return (s.length && s[0].total>=0)? s[0] : null; }

var pass=0, fail=0;
function eq(name,got,want){ var ok=JSON.stringify(got)===JSON.stringify(want); console.log((ok?"✓":"✗")+" "+name+" → "+JSON.stringify(got)+(ok?"":" (기대 "+JSON.stringify(want)+")")); ok?pass++:fail++; }

eq("변동 집계 ▲2▼1", monCountsFromDeltas([0.4,0.1,-0.3,0,null]), {up:2,dn:1});
eq("변동 집계 전부 null/0", monCountsFromDeltas([0,null,null]), {up:0,dn:0});
eq("자금 부족", fundStatus(16,9.7,0), "부족 6.3억");
eq("자금 충족", fundStatus(10,9.7,6), "충족");
eq("종합 1위(73)", topCard([{n:"A",total:73},{n:"B",total:66},{n:"C",total:-1}]).n, "A");
eq("종합 1위 전부 불가→null", topCard([{n:"A",total:-1}]), null);

console.log(`\n${pass} pass / ${fail} fail`);
if(fail) process.exit(1);
