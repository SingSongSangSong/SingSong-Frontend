# 1.8.2 Meta SDK + 공유 링크 Plan

**Spec:** docs/superpowers/specs/2026-12-20-meta-sdk-share-links-design.md

### Task 1: 공유 링크
- [ ] `__tests__/game.test.tsx`의 기대 링크를 `https://linktr.ee/singsong7`로 바꾸고, 듀엣 공유문 끝에 같은 링크가 붙는 테스트를 추가한다 → 실패 확인.
- [ ] `src/constants/index.ts` `STORE_LINK` 교체, `DuetScreen` `shareText` 끝에 `STORE_LINK`.
- [ ] `npx jest` 전체 통과.

### Task 2: Meta SDK (Android)
- [ ] `android/app/build.gradle` dependencies에 `implementation 'com.facebook.android:facebook-core:latest.release'` 대신 고정 버전, versionCode 37 / versionName "1.8.2".
- [ ] `strings.xml`에 `facebook_app_id`, `facebook_client_token`; `AndroidManifest.xml` `<application>`에 `com.facebook.sdk.ApplicationId`, `ClientToken` meta-data.
- [ ] 릴리스 빌드 후 에뮬레이터에서 실행, logcat에 Meta SDK 초기화·이벤트 전송 확인.
