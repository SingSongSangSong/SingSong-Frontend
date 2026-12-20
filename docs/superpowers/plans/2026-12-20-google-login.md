# Google 로그인 Implementation Plan

**Goal:** 안드로이드·iOS에 구글 로그인 추가. **Spec:** docs/superpowers/specs/2026-12-20-google-login-design.md

### Task 1 (SingSong-Backend): GOOGLE_KEY 토큰 확인
- `idTokenRule(provider) (issuers, audiences []string, err)`; `validateSignature`가 목록을 받게.
- 테스트 `internal/handler/googleLogin_test.go`: 테스트 RSA 키로 서명한 토큰 — iss `accounts.google.com`+aud iOS ID 통과, 다른 aud 거부, 다른 iss 거부; `GOOGLE_CLIENT_IDS` 비면 GOOGLE_KEY 거부; 카카오 규칙은 그대로.
- `go test ./internal/handler/ -run 'Google|IdToken'` → PASS, `go build ./...`.

### Task 2 (SingSong-Frontend): 버튼·훅·설정 화면
- `npm i @react-native-google-signin/google-signin`, `src/constants` GOOGLE_WEB_CLIENT_ID·GOOGLE_IOS_CLIENT_ID, `useLogin.handleGoogleLogin`.
- 테스트(`__tests__/useLogin.test.tsx`): 성공 시 `postMemberLoginV2('', 'gid', 'GOOGLE_KEY')`·게스트 표시 지움·이동; 취소(`type: 'cancelled'`)면 토스트·이동 없음.
- LoginScreen 버튼, SettingScreen 구글 표시, Info.plist URL scheme, android 38/1.8.3.
- `npx jest`·`npx tsc --noEmit` 통과, 안드 릴리스 빌드가 에뮬레이터에서 뜨고 버튼이 보임.
