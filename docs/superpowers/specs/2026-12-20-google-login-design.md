# Google 로그인 (짧은 설계)

**왜:** 가입 방법이 적다. 안드로이드는 카카오·게스트뿐(애플 없음), 12/20 메타 광고로 들어온 사람 중 게스트로 빠지는 비율이 높다. 구글 계정은 안드로이드 사용자 전원이 갖고 있다.

**목표:** 안드로이드·아이폰 로그인 화면에 "Google로 로그인" 버튼. 서버가 구글 ID 토큰을 카카오·애플과 같은 방식(JWKS 서명 확인)으로 받는다.
**안 하는 것:** 같은 이메일의 카카오·구글 계정 합치기(지금도 이메일+제공자별로 따로 회원), Firebase Auth 도입, 기존 회원 이전.
**실패로 치는 것:** 스토어판에서 버튼을 눌렀는데 DEVELOPER_ERROR(서명 키 지문 누락)로 안 되는 것 → Play 앱 서명 키 SHA-1 등록이 출시 조건.

## 방식
- 고른 것: `@react-native-google-signin/google-signin`(무료 Original API) → idToken → 기존 `/v2/member/login`에 provider `GOOGLE_KEY`. 서버는 provider 한 줄 추가.
- 버린 것: Firebase Auth(새 의존성·토큰 형식이 달라 서버도 다시), Credential Manager 직접 연동(네이티브 코드 직접 작성).

## 서버
- provider `GOOGLE_KEY`, 공개키 `https://www.googleapis.com/oauth2/v3/certs`.
- 발급자 둘 다 허용: `https://accounts.google.com`, `accounts.google.com`.
- 대상자(aud)는 `GOOGLE_CLIENT_IDS`(쉼표 구분, 웹 클라이언트 + iOS 클라이언트). 비어 있으면 구글 로그인 거부.
- 구글 공개키 캐시는 1시간(구글은 키를 돌린다, 기존 24시간이면 새 kid를 못 찾을 수 있음).

## 앱
- `GoogleSignin.configure({webClientId, iosClientId})`, 로그인 전 `signOut()`으로 계정 고르기 창을 매번 띄운다.
- 버튼: 흰 바탕 + G 로고. 안드로이드 "Google로 로그인", iOS "Sign in with Google"(기존 영어 표기와 맞춤). 순서: (iOS) Apple → Google → Kakao → Guest.
- 설정 화면: 구글 회원은 G 아이콘 + 이메일.
- 클라이언트 ID는 비밀이 아니라 `src/constants`에 둔다. iOS Info.plist에 역방향 iOS 클라이언트 ID URL scheme.

## 사용자가 할 일 (콘솔)
Firebase 프로젝트 singsongsangsong-a6e03의 Google Cloud 콘솔에서 OAuth 클라이언트 3개: 웹, Android(`com.singsongsangsong_frontend` + 업로드 키·Play 앱 서명 키 SHA-1), iOS(`com.singsongsangsong.app`). 웹·iOS ID를 받아 앱 상수·서버 `GOOGLE_CLIENT_IDS`에 넣는다.
