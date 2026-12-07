// test/m09.mjs — M09 ②→③ 임장플러스 연계(URL 딥링크) 링크 빌더/파서 단위테스트.
var IMJANG_URL="https://joseph-doran.github.io/imjangplus/";
function buildImportLink(targets){ var arr=targets.map(function(t){ return { k:t.key, n:t.n, g:t.r, u:t.u }; }); return IMJANG_URL+"?imp="+encodeURIComponent(JSON.stringify(arr)); }
function parseImp(search){ var m=/[?&]imp=([^&]+)/.exec(search||""); if(!m) return []; try{ var a=JSON.parse(decodeURIComponent(m[1])); return Array.isArray(a)?a:[]; }catch(e){ return []; } }

var pass=0, fail=0;
function ok(name,c){ console.log((c?"✓":"✗")+" "+name); c?pass++:fail++; }
function eq(name,got,want){ var o=JSON.stringify(got)===JSON.stringify(want); console.log((o?"✓":"✗")+" "+name+" → "+JSON.stringify(got)+(o?"":" (기대 "+JSON.stringify(want)+")")); o?pass++:fail++; }

var tg=[{key:"수지구|동천동|AA",n:"AA",r:"수지구",u:"동천동",area:84}];
var link=buildImportLink(tg);
ok("링크에 imjangplus/?imp= 포함", link.indexOf("https://joseph-doran.github.io/imjangplus/?imp=")===0);
// roundtrip: 링크의 search 부분 파싱
var search=link.slice(link.indexOf("?"));
eq("parseImp roundtrip", parseImp(search), [{k:"수지구|동천동|AA",n:"AA",g:"수지구",u:"동천동"}]);
var link2=buildImportLink([{key:"A|B|C",n:"C",r:"A",u:"B"},{key:"D|E|F",n:"F",r:"D",u:"E"}]);
eq("parseImp 복수 2건", parseImp(link2.slice(link2.indexOf("?"))).length, 2);
eq("parseImp 없음 → []", parseImp("?x=1"), []);
eq("parseImp 깨진 JSON → []", parseImp("?imp=%7Bbad"), []);

console.log(`\n${pass} pass / ${fail} fail`);
if(fail) process.exit(1);
