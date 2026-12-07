// test/m10.mjs — M10 갈아타기 요약 리포트(비AI) 조판 헬퍼 단위테스트. 수기 대조.
function e2(n){ return Math.round(n*100)/100; }
function shortfall(total,avail,loan){ return e2(Math.max(0,(total||0)-(avail||0)-(loan||0))); }
function fundStatusText(total,avail,loan){ var sh=shortfall(total,avail,loan); return sh>0? ("부족 "+sh+"억") : "충족"; }
function progressPct(done,total){ return total? Math.round(done/total*100):0; }
function reportDate(ts){ var d=new Date(ts); return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2); }

var pass=0, fail=0;
function eq(name,got,want){ var ok=got===want; console.log((ok?"✓":"✗")+" "+name+" → "+got+(ok?"":" (기대 "+want+")")); ok?pass++:fail++; }

eq("자금 부족", fundStatusText(16,9.7,0), "부족 6.3억");
eq("자금 충족", fundStatusText(10,9.7,6), "충족");
eq("진행률 2/6 = 33", progressPct(2,6), 33);
eq("진행률 0/0 = 0", progressPct(0,0), 0);
eq("리포트 날짜", reportDate(Date.UTC(2026,11,7,3,0,0)), "2026-12-07");

console.log(`\n${pass} pass / ${fail} fail`);
if(fail) process.exit(1);
