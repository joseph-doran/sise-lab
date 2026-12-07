// test/m11.mjs — M11 실행 관리(체크리스트·일정) 산식 단위테스트. 수기 대조.
function parseD(s){ if(!s||!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null; var p=s.split("-"); return Date.UTC(+p[0],+p[1]-1,+p[2],12,0,0); }
function diffDays(a,b){ var da=parseD(a), db=parseD(b); if(da==null||db==null) return null; return Math.round((db-da)/86400000); }
function planProgress(steps){ var done=0; for(var i=0;i<steps.length;i++) if(steps[i].done) done++; return { done:done, total:steps.length, pct: steps.length? Math.round(done/steps.length*100):0 }; }
function gapDays(sell,buy){ return diffDays(sell,buy); }

var pass=0, fail=0;
function eq(name,got,want){ var ok=JSON.stringify(got)===JSON.stringify(want); console.log((ok?"✓":"✗")+" "+name+" → "+JSON.stringify(got)+(ok?"":" (기대 "+JSON.stringify(want)+")")); ok?pass++:fail++; }

eq("diffDays 13", diffDays("2026-12-07","2026-12-20"), 13);
eq("diffDays -13", diffDays("2026-12-20","2026-12-07"), -13);
eq("diffDays 같은날 0", diffDays("2026-12-07","2026-12-07"), 0);
eq("diffDays 잘못된 입력 null", diffDays("","2026-12-07"), null);
eq("진행률 2/3 → 67%", planProgress([{done:true},{done:false},{done:true}]), {done:2,total:3,pct:67});
eq("진행률 0단계 → 0%", planProgress([]), {done:0,total:0,pct:0});
eq("잔금 간격 2일", gapDays("2026-12-20","2026-12-22"), 2);
eq("잔금 간격 미입력 null", gapDays("2026-12-20",""), null);

console.log(`\n${pass} pass / ${fail} fail`);
if(fail) process.exit(1);
