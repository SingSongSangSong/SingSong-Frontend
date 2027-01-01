# 곡 담을 때 로그인 (앱) 구현 계획

**Goal:** 로그인 화면 없이 시작하고, 개인 기록을 남길 때 로그인을 받아 누른 일을 이어서 한다.

**Spec:** SingSong-Backend `docs/superpowers/specs/2027-01-01-login-on-keep-design.md` (서버는 SingSongSangSong/SingSong-Backend#349)

**Architecture:** `requireLogin(where)`가 로그인 화면을 지금 화면 위에 열고, 닫힐 때까지 기다렸다 로그인됐는지 돌려준다. 회원 토큰은 약관까지 마칠 때까지 메모리에만 둔다. 토큰이 없으면 Splash가 `Anonymous` 로그인을 조용히 부른다.

## Global Constraints
- 새 네이티브 의존성 없음. 이메일은 Firebase Auth REST API를 쓴다.
- 새 문장은 7개 언어 번역을 모두 채운다.
- 이메일 주소·비밀번호는 기록(앰플리튜드·로그)에 남기지 않는다.

## Review Focus
- 로그인 도중 화면을 닫았는데 뒤늦게 로그인이 끝남: 로그인하지 않은 것으로 둔다.
- 담기 단추를 두 번 빠르게 누름: 창도 담기도 한 번.
- 약관을 닫고 나중에 다시 로그인: 약관이 다시 나온다.
- 게스트 곡 옮기기가 실패한 뒤 로그아웃하고 다른 사람이 로그인: 섞이지 않는다.
- 서버 5xx 때 토큰 재발급 실패: 로그아웃하지 않는다.

## Tasks
- [ ] 1. `utils/requireLogin.ts`, `store/useSessionStore.ts`, `hooks/useGuestLogin.ts`: 로그인 창과 게스트 상태 구독. 시험 `requireLogin.test.ts`
- [ ] 2. `utils/session.ts`(세션 끝), `store/TokenStore.ts`, `api/axiosIns.ts`: 400/401만 세션 끝. 시험 `TokenStore`, `axiosIns`
- [ ] 3. `utils/guestSongs.ts`, `utils/login.ts`: 회원 로그인·약관 보류·방문자·곡 옮기기. 시험 `login.test.ts`
- [ ] 4. `hooks/useLogin.ts`, `LoginScreen`, `useTerms`, `TermsScreen`, `SplashScreen`, `OnboardingScreen`, `SettingScreen`
- [ ] 5. 담기·보관함 만들기·평가·불렀어요·내 키·몰라요 등에 `requireLogin`, 하트 되돌리기
- [ ] 6. `api/email-auth.ts`, `EmailLoginScreen`
- [ ] 7. 번역 7개 언어, 전체 jest·tsc, 기기 확인
