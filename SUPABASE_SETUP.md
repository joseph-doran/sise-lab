# 시세플러스 계정 동기화 설정 (Supabase · 무료)

관심 단지(★)를 **계정에 저장**해 다른 기기에서도 보이게 하려면 아래 5단계만 하면 됩니다. (약 5분)

## 1. 프로젝트 생성
1. https://supabase.com 접속 → GitHub 또는 이메일로 가입/로그인
2. **New project** → 이름(예: `sise-lab`), DB 비밀번호 설정, Region은 **Northeast Asia (Seoul)** 권장 → 생성(1~2분)

## 2. 키 복사
- **Project URL**: 왼쪽 **Settings → Data API**(또는 General)의 Project URL (`https://xxxx.supabase.co`)
- **공개 키**: 왼쪽 **Settings → API Keys** → **Publishable key**(`sb_publishable_...`) 복사
  - (또는 우측 상단 **View legacy API keys** → **anon public**(`eyJ...`)도 가능)
  - ⛔ **Secret key(`sb_secret_...`)는 절대 사용 금지** — 서버 전용(service_role급)

## 3. 테이블 + 보안(RLS) 생성
- 왼쪽 **SQL Editor → New query** 에 아래를 붙여넣고 **Run**:

```sql
create table if not exists public.saved_complexes (
  user_id    uuid not null references auth.users on delete cascade,
  complex_key text not null,
  data       jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, complex_key)
);
alter table public.saved_complexes enable row level security;
create policy "own_select" on public.saved_complexes for select using (auth.uid() = user_id);
create policy "own_insert" on public.saved_complexes for insert with check (auth.uid() = user_id);
create policy "own_update" on public.saved_complexes for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_delete" on public.saved_complexes for delete using (auth.uid() = user_id);

-- SQL로 만든 테이블은 역할 권한이 자동 부여되지 않으므로 필수:
grant select, insert, update, delete on public.saved_complexes to authenticated;
```

> RLS 덕분에 각 사용자는 **자기 관심단지만** 읽고 씁니다. anon 키가 공개돼도 안전합니다.

## 4. 이메일 로그인 설정
- 왼쪽 **Authentication → Sign In / Providers → Email** 활성 확인
- 가입을 바로 되게 하려면 **Confirm email** 을 **OFF**(끄기) — 확인메일 없이 즉시 가입. (나중에 다시 켤 수 있음)
- (Confirm email 을 켜두면: 가입 시 확인 메일의 링크를 눌러야 로그인 가능)
- **Authentication → URL Configuration → Site URL** 에 `https://joseph-doran.github.io/sise-lab/` 입력

## 5. 키 넣고 배포
- `sb-config.js` 파일의 두 값을 채웁니다:
```js
window.SB_URL  = "https://xxxxxxxx.supabase.co";
window.SB_ANON = "sb_publishable_XXXX...";   // 또는 legacy anon eyJ...
```
- 커밋·푸시하면 끝. 로그인 화면이 **실제 인증**으로 바뀌고, ★ 관심단지가 계정에 저장됩니다.

## 확인
- 한 기기에서 가입 → 단지 몇 개 ★ → 다른 기기(또는 시크릿창)에서 같은 계정 로그인 → 관심단지가 따라오면 성공.

---

# 관리자 대시보드 (앱 안에서 회원·관심단지 현황 보기)

앱에 '👑 관리자' 탭을 켜려면, 먼저 **본인 계정으로 사이트에 한 번 가입**한 뒤 아래 SQL을 **SQL Editor**에서 실행하세요. (`여기에_본인이메일` 을 가입한 이메일로 바꿀 것)

```sql
-- 1) 회원 프로필 미러 테이블
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  last_seen timestamptz
);
alter table public.profiles enable row level security;

-- 2) 가입 시 프로필 자동 생성 트리거
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, created_at) values (new.id, new.email, now())
  on conflict (id) do nothing; return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3) 관리자 판별 함수 (RLS 재귀 방지용 SECURITY DEFINER)
create or replace function public.is_admin()
returns boolean language sql security definer stable set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;
grant execute on function public.is_admin() to authenticated;

-- 4) profiles 권한·정책 (본인 또는 관리자만 조회 / 본인 last_seen 갱신)
grant select on public.profiles to authenticated;
grant update (last_seen) on public.profiles to authenticated;
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- 5) 관리자는 전체 관심단지 조회 가능 (인기 단지 집계용)
drop policy if exists saved_admin_select_all on public.saved_complexes;
create policy saved_admin_select_all on public.saved_complexes for select using (public.is_admin());

-- 6) 기존 가입자 프로필 소급 생성
insert into public.profiles (id, email, created_at)
select id, email, created_at from auth.users on conflict (id) do nothing;

-- 7) 본인을 관리자로 지정  ← 이메일 바꿀 것
update public.profiles set is_admin = true where email = '여기에_본인이메일';
```

실행 후 앱을 새로고침하면 상단에 **👑 관리자** 탭이 보이고, 회원 수·최근 가입·인기 관심단지가 나옵니다.

---

# 임장 기록 동기화 (임장플러스 ↔ 시세플러스)

임장플러스의 현장 임장 기록(날짜·별점·메모 등 텍스트, **사진 제외**)을 계정에 저장해 웹 시세플러스에서도 보려면, **SQL Editor**에서 아래를 실행하세요.

```sql
create table if not exists public.visits (
  user_id uuid not null references auth.users on delete cascade,
  id text not null,
  ck text,
  data jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.visits enable row level security;
grant select, insert, update, delete on public.visits to authenticated;
drop policy if exists visits_own on public.visits;
create policy visits_own on public.visits for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists visits_admin_select on public.visits;
create policy visits_admin_select on public.visits for select using (public.is_admin());
```

> 사진은 용량이 커서 동기화하지 않고 **기록을 남긴 기기**에만 남습니다(텍스트 기록만 다른 기기·웹에서 조회).
> 임장플러스·시세플러스는 같은 도메인이라 **시세플러스에서 로그인하면 임장플러스도 자동으로 그 계정**으로 연동됩니다.

---
값이 비어 있는 동안은 자동으로 **데모 모드(이 브라우저에만 저장)** 로 동작하므로, 설정 전에도 앱은 정상 작동합니다.
