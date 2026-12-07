// test/m02.mjs — M02 가격 격차 트래커 산식 단위테스트 (스펙 §12, 수기 기준값 대조)
// 입력 시리즈 단위=백만원, 출력 격차=억. 템플릿의 gapSeries/percentileOf/absGap과 동일 산식.
function e1(n){ return Math.round(n*10)/10; }                 // 억 소수1 반올림
function absGap(baseC, tgtC){ return e1(tgtC/100 - baseC/100); }      // 현재 절대격차(억)
function ratio(baseC, tgtC){ return baseC? Math.round(tgtC/baseC*100)/100 : null; }
function gapSeries(baseY0, baseS, tgtY0, tgtS){                // 겹치는 연도만, 보간 없음
  var s=Math.max(baseY0,tgtY0), e=Math.min(baseY0+baseS.length-1, tgtY0+tgtS.length-1);
  var years=[], gap=[];
  for(var y=s;y<=e;y++){ var b=baseS[y-baseY0], t=tgtS[y-tgtY0];
    if(b==null||t==null||b<=0||t<=0) continue;                // 거래 없는 연도 제외
    years.push(y); gap.push(e1(t/100-b/100));
  }
  return years.length? {years:years, gap:gap} : null;
}
function percentileOf(val, arr){ if(!arr||!arr.length) return null; var c=0; for(var i=0;i<arr.length;i++) if(arr[i]<=val) c++; return Math.round(c/arr.length*100); }

var pass=0, fail=0;
function eq(name, got, want){ var ok=JSON.stringify(got)===JSON.stringify(want); console.log((ok?"✓":"✗")+" "+name+" → "+JSON.stringify(got)+(ok?"":" (기대 "+JSON.stringify(want)+")")); ok?pass++:fail++; }

// 1) 절대격차/비율: 내집 c=1000(10억), 목표 c=1500(15억)
eq("절대격차", absGap(1000,1500), 5);
eq("상대비율", ratio(1000,1500), 1.5);
// 2) 격차 시계열: 내집 y0=2020 [1000,1100,1200], 목표 y0=2021 [1500,1600] → 겹침 2021-2022
eq("격차 시계열", gapSeries(2020,[1000,1100,1200],2021,[1500,1600]), {years:[2021,2022], gap:[4,4]});
// 3) 역사 min/max·현재위치 백분위: 격차 [2,4,4,6], 현재 4
var g=[2,4,4,6];
eq("역사 최소", Math.min.apply(null,g), 2);
eq("역사 최대", Math.max.apply(null,g), 6);
eq("현재 위치(백분위)", percentileOf(4,g), 75);
// 4) 겹치는 연도 0 → 비교 불가(null)
eq("비교 불가", gapSeries(2015,[1000],2020,[1500]), null);
// 5) 거래 없는 연도(0/null) 제외
eq("중간 결측 제외", gapSeries(2020,[1000,0,1200],2020,[1500,1600,0]), {years:[2020], gap:[5]});

console.log(`\n${pass} pass / ${fail} fail`);
if(fail) process.exit(1);
