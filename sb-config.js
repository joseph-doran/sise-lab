// Supabase 연결 설정 — 아래 두 값을 본인 프로젝트 값으로 채우면 '진짜 계정 동기화'가 켜집니다.
//  값이 비어 있으면 자동으로 데모 모드(이 브라우저에만 저장)로 동작합니다.
//  공개용 키(Publishable 또는 legacy anon)는 공개돼도 안전합니다(행 보안 RLS로 각자 본인 데이터만 접근).
//  ⛔ Secret key(sb_secret_...) / service_role 키는 절대 넣지 마세요(서버 전용).
//  설정 방법:
//   - SB_URL : Settings → Data API(또는 General)의 Project URL
//   - SB_ANON: Settings → API Keys 의 'Publishable key'(sb_publishable_...) 복사
//              (또는 'View legacy API keys'의 anon public, eyJ... 도 가능)
window.SB_URL  = "";   // 예: https://xxxxxxxx.supabase.co
window.SB_ANON = "";   // 예: sb_publishable_XXXX...  (또는 legacy anon eyJ...)
