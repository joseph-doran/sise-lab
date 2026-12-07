// test/m04.mjs — M04 후보 탐색(간이) 필터·산식 단위테스트 (스펙 §14, 수기 기준값 대조)
// 템플릿의 recovPct/matchCand/sortCands와 동일 산식. 가격 c=백만원, 예산=억.
function recovPct(s,y0,peakYear){ var cur=s[s.length-1], pi=peakYear-y0, peak=(pi>=0&&pi<s.length)?s[pi]:Math.max.apply(null,s); return peak? Math.round(cur/peak*1000)/10 : 0; }
function matchCand(r,f){
  if(f.budget>0 && r.c/100 > f.budget) return false;
  if(f.region && r.r!==f.region) return false;
  if(f.areaMin>0 && r.a < f.areaMin) return false;
  if(f.areaMax>0 && r.a > f.areaMax) return false;
  if(f.hhMin>0 && (r.h||0) < f.hhMin) return false;
  if(f.buildFrom>0 && (r.b||0) < f.buildFrom) return false;
  if(f.buildTo>0 && (r.b||9999) > f.buildTo) return false;
  return true;
}
function sortCands(arr,key){ var a=arr.slice();
  a.sort(function(x,y){ x=x.r; y=y.r;
    if(key==="price") return x.c-y.c;
    if(key==="recovLow") return (x._rv)-(y._rv);
    if(key==="deals") return (y.d||0)-(x.d||0);
    if(key==="hh") return (y.h||0)-(x.h||0);
    if(key==="buildNew") return (y.b||0)-(x.b||0);
    return 0; });
  return a;
}

var pass=0, fail=0;
function eq(name,got,want){ var ok=JSON.stringify(got)===JSON.stringify(want); console.log((ok?"✓":"✗")+" "+name+" → "+JSON.stringify(got)+(ok?"":" (기대 "+JSON.stringify(want)+")")); ok?pass++:fail++; }

// 1) 회복률
eq("회복률", recovPct([1000,1200,900],2020,2021), 75);
// 2) 예산 필터 (c=1500 → 15억)
var r15={r:"수지구",u:"동천동",n:"A",a:84,c:1500,b:2004,h:1024,d:312};
eq("예산 14 → 제외", matchCand(r15,{budget:14}), false);
eq("예산 16 → 포함", matchCand(r15,{budget:16}), true);
// 3) 지역/전용/세대/준공 경계
eq("지역 불일치", matchCand(r15,{region:"기흥구"}), false);
eq("지역 일치", matchCand(r15,{region:"수지구"}), true);
eq("전용 하한 경계(84>=84)", matchCand(r15,{areaMin:84}), true);
eq("전용 하한 초과(85)", matchCand(r15,{areaMin:85}), false);
eq("세대 하한(>=300)", matchCand(r15,{hhMin:300}), true);
eq("세대 하한(>=2000)", matchCand(r15,{hhMin:2000}), false);
eq("준공 범위 포함", matchCand(r15,{buildFrom:2000,buildTo:2010}), true);
eq("준공 범위 제외", matchCand(r15,{buildFrom:2010,buildTo:2025}), false);
// 4) 정렬 가격 오름차순
var cs=[{r:{c:1500}},{r:{c:900}},{r:{c:1200}}];
eq("정렬 가격↑", sortCands(cs,"price").map(function(x){return x.r.c;}), [900,1200,1500]);

console.log(`\n${pass} pass / ${fail} fail`);
if(fail) process.exit(1);
