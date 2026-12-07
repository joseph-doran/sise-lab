// test/m12.mjs — M12 갈아타기 백테스트(사후 회고) 헬퍼 단위테스트. 수기 대조.
// 공개 중위 실거래 추이 대조만. ① 비공개 전략/급지/스코어 미사용.
function gapE1(n){ return Math.round(n*10)/10; }
function btRows(gs){ var n=gs.years.length, bNow=gs.base[n-1], tNow=gs.tgt[n-1], out=[];
  for(var i=0;i<n-1;i++){ out.push({ year:gs.years[i], baseUp:gapE1(bNow-gs.base[i]), tgtUp:gapE1(tNow-gs.tgt[i]), edge:gapE1((tNow-gs.tgt[i])-(bNow-gs.base[i])) }); }
  return out;
}

var pass=0, fail=0;
function eq(name,got,want){ var ok=got===want; console.log((ok?"✓":"✗")+" "+name+" → "+got+(ok?"":" (기대 "+want+")")); ok?pass++:fail++; }

// gs: 억 단위, 현재=2022년(마지막 겹침연도). base 10→11→12, tgt 15→17→18.
var gs={years:[2020,2021,2022], base:[10,11,12], tgt:[15,17,18]};
var r=btRows(gs);

eq("행 개수(현재연도 제외)", r.length, 2);
eq("2020 시점 연도", r[0].year, 2020);
eq("2020 내집 상승 12−10", r[0].baseUp, 2);
eq("2020 목표 상승 18−15", r[0].tgtUp, 3);
eq("2020 상대 이득 +3−(+2)", r[0].edge, 1);
eq("2021 내집 상승 12−11", r[1].baseUp, 1);
eq("2021 목표 상승 18−17", r[1].tgtUp, 1);
eq("2021 상대 이득 0", r[1].edge, 0);

// 불리 케이스: 내집이 더 많이 오른 경우 음수 edge
var gs2={years:[2019,2022], base:[8,14], tgt:[12,15]};
var r2=btRows(gs2);
eq("불리: 2019 내집 상승 14−8", r2[0].baseUp, 6);
eq("불리: 2019 목표 상승 15−12", r2[0].tgtUp, 3);
eq("불리: 2019 상대 이득 3−6", r2[0].edge, -3);

console.log(`\n${pass} pass / ${fail} fail`);
if(fail) process.exit(1);
