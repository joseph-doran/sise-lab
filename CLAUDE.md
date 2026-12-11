# 시세플러스(김팀장의 시세랩) — 프로젝트 가이드

공개 대시보드. git repo `sise-lab` → joseph-doran.github.io/sise-lab. **국토부 공개 실거래만**(호가·급지 스코어·분양권 전매·수급 IP 제외).

## 빌드·배포
- 소스: `대시보드.template.html`(단일 출처). `node build.mjs` → `app.html`(+`대시보드.html`·`reports.json`·`highs.json`), `login.html`은 APPVER만 스탬프.
- **데이터 분리(초기 로딩 최적화)**: 큰 데이터 `reports`(~8MB)·`highs`(~3.5MB)는 인라인에서 빼 `reports.json`/`highs.json`으로 분리. `app.html`은 핵심(ladder/presale/pins/dongGeo/stats)만 인라인(~260KB)이라 첫 파싱/페인트가 빠름. 두 파일은 해당 탭/기능을 쓸 때만 `loadReports()`/`loadHighs()`로 지연 로드(콜백 큐·캐시). **배포 시 두 json도 반드시 커밋**.
- **공개 배포는 사용자가 "배포"라고 명시할 때만** (`git add -A && commit && push`).
- 공개 배포본에 실제 이메일 금지(`ADMIN_EMAILS=[]` 유지). 관리자 판별은 Supabase 서버 역할로.

## 10. 성능 관리 원칙 (필수 준수)
1. 체감 속도를 실제로 개선한다(로딩 애니메이션으로 가리지 않음). 기능 삭제로 수치 만들지 않음.
2. 측정 먼저: 수정 전/후 동일 조건 바이트(raw/gzip)·반응 시간(ms) 비교. 수치 임의작성 금지.
3. 효과 큰 항목부터. 초기 렌더 블로킹·크리티컬 패스 전송량 우선.
4. 근본 원인 해결. 5. 기존 기능·디자인·데이터 정확성·보안·공개배포 호환 유지, 데이터 손실·불필요 유료서비스 금지.

### 이 앱의 성능 구조(정적 단일 HTML + Supabase 인증)
- 데이터는 `app.html` 인라인 JSON(정적). Supabase는 **인증/동기화 전용**(DB N+1 등 해당 없음).
- 크리티컬 패스 유지 원칙:
  - **외부 스크립트(Chart.js·supabase)는 `defer`**(파서 비차단). `<head>` 렌더블로킹 재도입 금지.
    - 모든 `new Chart`는 사용자 상호작용 렌더 함수 내부 → defer 안전. Chart를 최상위에서 동기 호출하지 말 것.
    - supabase는 defer라 파싱 시점에 없음 → **SB는 `makeSB()`로 지연 생성**, 부팅은 `bootSB`/`bootLogin`에서 `window.supabase` 확인 후(없으면 DOMContentLoaded) 실행. SB 사용부는 `if(!SB) return` 가드 유지.
  - 외부 오리진은 `preconnect`/`dns-prefetch`(cdnjs, jsdelivr, dapi.kakao, t1.daumcdn). 카카오 지도 SDK는 지연 로드 유지.
  - **지도 핀(`renderPins`)은 idle마다 전수 재생성 금지**: 픽셀 좌표는 뷰포트 선형근사(카카오 projection 호출 금지), 오버레이는 diff 재사용(사라진 것만 제거·남는 것 div만 갱신). 이동 시 멈춤의 주원인이었음.
  - reports/highs는 인라인 복귀 금지 — 반드시 외부 파일 지연 로드 유지. 홈 통계는 `SVC.stats`(빌드 사전계산) 사용, 런타임에 reports/highs 순회 금지.

### 성능 목표
LCP ≤ 2.5s · INP ≤ 200ms · CLS ≤ 0.1 · 페이지 전환 ≤ 0.5s · Lighthouse(모바일) ≥ 90.
