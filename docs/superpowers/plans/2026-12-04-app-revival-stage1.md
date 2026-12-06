# 싱송생송 앱 정비 1단계(올릴 수 있는 앱) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 새 서버에 붙고 최신 React Native 위에서 돌며 높은 위험 오류가 고쳐진, 플레이에 올릴 수 있는 안드로이드 릴리스 AAB(1.6.0)를 만든다.

**Architecture:** 최신 RN 템플릿으로 `android/`·`ios/`·루트 설정을 새로 세우고 `src/`·`App.tsx`·`index.js`만 옮긴다. 죽은 서비스와 안 쓰는 코드는 옮기지 않는다. 그 위에서 HTTP 클라이언트·푸시·작은 오류를 고치고, 에뮬레이터에서 실제 서버로 기능 표를 확인한 뒤 릴리스 빌드를 만든다.

**Tech Stack:** React Native(Task 1이 정한 버전, 목표 0.88.1, New Architecture), React 19, TypeScript, react-navigation 7, react-native-firebase, @react-native-kakao, @tanstack/react-query 5, axios, zustand, Jest.

**Spec:** `docs/superpowers/specs/2026-12-04-app-revival-design.md` (1단계만 구현한다. 2·3단계는 범위 밖). 조사 근거: `docs/superpowers/audit/2026-12-03-frontend.md` — 아래 "조사 N번"은 이 파일 3절 표의 번호다.

## Global Constraints

- 작업 폴더는 이 레포의 worktree(`claude/app-revival` 브랜치)다. `main`에 직접 커밋하지 않는다. push·PR은 마지막 Task 뒤에만 한다.
- 안드로이드만. `ios/`는 템플릿이 만든 그대로 두고 빌드·설정하지 않는다.
- 패키지 `com.singsongsangsong_frontend`, 앱 등록 이름(`app.json`의 `name`) `singsongsangsong_frontend` 유지.
- 버전 `versionName "1.6.0"`, `versionCode 28`.
- targetSdk 36 이상, minSdk 24, 16KB 페이지 지원, 제출물은 AAB.
- 서버 주소는 `.env`의 `HOST=https://singsong.sunzip.org/api`. 서버 코드는 고치지 않는다.
- 이 레포는 공개다. `.env`, 키스토어, 서명 비밀번호를 커밋하지 않는다. 문서·커밋 메시지·보고에 키 값을 적지 않는다. `android/app/google-services.json`은 지금처럼 커밋한다.
- 새 기능을 넣지 않는다. 화면 디자인을 바꾸지 않는다(가려짐을 고치는 최소한만).
- 스펙의 "지켜야 할 기능" 표에 있는 기능을 없애지 않는다. 빼는 것은 녹음, AI 진입점(숨김), CodePush뿐이다.
- 의존성은 Task 1의 기록 파일이 정한 버전을 쓴다. 기록에 없는 새 의존성은 넣지 않는다.
- 커밋 메시지는 영어 한 줄 요약 + 끝에 `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.
- 서버 쪽 문제로 보이는 것(5xx, 응답 모양 불일치)은 앱에서 억지로 맞추지 않고 `docs/superpowers/2026-12-04-stage1-check.md`의 "서버 문제" 칸에 적는다. 단 그 때문에 앱이 멈추거나 로딩이 끝나지 않으면 앱에서 고친다.

## Review Focus

1. 네트워크가 끊긴 채 앱을 켠다 → 죽거나 로딩이 영원히 돌지 않고 안내가 뜬다. (Task 5 테스트 + Task 8 비행기 모드 확인)
2. 검색어에 `/ ? # %`가 들어간다 → 요청이 깨지지 않고 결과나 빈 화면이 나오며 로딩이 끝난다. (Task 6 테스트)
3. 푸시·딥링크에 `singsongsangsong://`가 아닌 주소가 들어 있다 → 열지 않는다. (Task 4 테스트)
4. 저장된 토큰이 만료된 채 앱을 켠다 → 재발급을 한 번만 시도하고, 실패하면 로그인 화면으로 간다. (Task 5 테스트)
5. 서버에 신곡·차트·AI 결과가 비어 있다 → 홈이 멈추지 않고 빈 모듈은 숨는다. (Task 6 테스트 + Task 8 확인)

---

### Task 1: 라이브러리 호환 확인(버릴 프로젝트)

제품 코드를 건드리지 않는다. 레포 밖 임시 폴더에 빈 RN 프로젝트를 만들어 네이티브 라이브러리가 빌드되는지 본다.

**Files:**
- Create: `docs/superpowers/2026-12-04-rn-compat.md`

**Interfaces:**
- Produces: `docs/superpowers/2026-12-04-rn-compat.md` — 이후 모든 Task가 따르는 버전 표. 내용: 정한 RN 버전과 이유, 필요한 JDK·Node 버전, 아래 라이브러리별 `패키지 | 버전 | 결과(빌드됨/대체/제거) | 메모`, 예약 알림에 쓸 라이브러리 이름.

- [ ] **Step 1: 빈 프로젝트를 만든다**

레포 밖 임시 폴더에서 `npx @react-native-community/cli@latest init compatcheck --version 0.88.1`. JDK가 맞지 않아 Gradle이 거부하면 요구 버전을 `brew install openjdk@<버전>`으로 깔고 기록한다.

- [ ] **Step 2: 템플릿 그대로 `cd android && ./gradlew assembleDebug`가 성공하는지 본다**

Expected: `BUILD SUCCESSFUL`

- [ ] **Step 3: 네이티브 라이브러리를 최신 버전으로 넣고 다시 빌드한다**

넣을 것: `@react-native-firebase/{app,messaging,remote-config,analytics,crashlytics,in-app-messaging}`, `@react-native-kakao/{core,user}`, `react-native-webview`, `react-native-youtube-iframe`, `@notifee/react-native`, `react-native-reanimated`(+요구 시 `react-native-worklets`), `react-native-gesture-handler`, `react-native-screens`, `react-native-safe-area-context`, `react-native-svg`, `react-native-config`, `react-native-device-info`, `react-native-permissions`, `@react-native-async-storage/async-storage`, `@amplitude/analytics-react-native`, `react-native-linear-gradient`, `react-native-vector-icons`, `@react-native-community/checkbox`, `@react-native-community/slider`, `@react-native-masked-view/masked-view`, `@invertase/react-native-apple-authentication`. 이 레포의 `android/app/google-services.json`을 복사해 넣고 패키지 이름을 `com.singsongsangsong_frontend`로 맞춘다.

Run: `./gradlew assembleDebug` → Expected: `BUILD SUCCESSFUL`

- [ ] **Step 4: 막히는 라이브러리를 스펙의 규칙대로 처리한다**

규칙: 대체할 수 있으면 바꾼다(유튜브 플레이어는 웹뷰 직접 사용 가능, 예약 알림은 notifee가 안 되면 다른 유지되는 라이브러리, 체크박스·슬라이더·그라데이션처럼 한두 파일에서만 쓰는 것은 RN 기본 컴포넌트로 대체 가능). 카카오·firebase처럼 대체할 수 없는 것이 막히면 그것이 빌드되는 가장 높은 RN 버전으로 내려 Step 1부터 다시 한다. 하한은 0.81이다.

- [ ] **Step 5: 에뮬레이터에서 빈 앱이 뜨는지 본다**

`emulator -list-avds`의 AVD 중 API 35 이상 이미지로 띄운다(없으면 API 36 이미지로 AVD를 하나 만든다). `npx react-native run-android` 후 `adb shell screencap`으로 첫 화면이 뜬 것을 확인한다.

- [ ] **Step 6: 결과를 `docs/superpowers/2026-12-04-rn-compat.md`에 적고 커밋한다**

```bash
git add docs/superpowers/2026-12-04-rn-compat.md
git commit -m "docs: record RN and native library compatibility check"
```

---

### Task 2: 새 템플릿으로 프로젝트 틀 세우기

**Files:**
- Replace: `android/` 전체, `ios/` 전체, `package.json`, `package-lock.json`, `babel.config.js`, `metro.config.js`, `tsconfig.json`, `jest.config.js`, `.eslintrc.js`, `.prettierrc.js`, `Gemfile`, `.nvmrc`
- Keep: `src/`, `App.tsx`, `index.js`, `app.json`, `declarations.d.ts`, `firebase.json`, `android/app/google-services.json`, `android/app/src/main/res/mipmap-*`·`drawable*`(아이콘·스플래시)
- Create: `.env.example`
- Modify: `.gitignore`

**Interfaces:**
- Consumes: `docs/superpowers/2026-12-04-rn-compat.md`의 버전 표.
- Produces: `npm ci`가 되고 `cd android && ./gradlew assembleDebug`가 성공하는 프로젝트. `src/`는 아직 고치지 않으므로 `tsc`는 실패해도 된다(Task 3이 고친다).

- [ ] **Step 1: 템플릿 파일로 틀을 바꾼다**

Task 1에서 정한 RN 버전의 템플릿으로 위 "Replace" 파일을 바꾼다. `metro.config.js`에는 기존의 SVG 변환 설정(`react-native-svg-transformer`)을 다시 넣고, `babel.config.js`에는 reanimated가 요구하는 플러그인을 넣는다.

- [ ] **Step 2: `package.json` 의존성을 정한다**

기록 파일의 표대로 넣는다. 다음은 **넣지 않는다**: `appcenter`, `appcenter-analytics`, `appcenter-crashes`, `react-native-code-push`, `react-native-push-notification`, `@react-native-community/push-notification-ios`, `react-native-audio-recorder-player`, `react-native-elements`, `@rneui/base`, `@rneui/themed`, `@react-native-community/hooks`, `react-native-keyboard-aware-scroll-view`, `react-native-keychain`, `react-native-modal`, `react-native-sound`, `react-native-tracking-transparency`, `react-native-uuid`, `uuid`, `fs`, `@types/jwt-decode`, `@types/react-native`, `@types/react-native-audio`.

- [ ] **Step 3: 안드로이드 설정을 붙인다**

- `applicationId`·`namespace` `com.singsongsangsong_frontend`, `versionCode 28`, `versionName "1.6.0"`.
- `AndroidManifest.xml`에 남길 것: `INTERNET`, `VIBRATE`, `RECEIVE_BOOT_COMPLETED`, `POST_NOTIFICATIONS`; `singleTask` MainActivity의 `singsongsangsong` 스킴 딥링크; 카카오 `AuthCodeHandlerActivity`(스킴 값은 기존 매니페스트의 것을 그대로); `com.google.firebase.messaging.default_notification_channel_id` = `default-channel-id`.
- 넣지 않을 것: `RECORD_AUDIO`, `READ/WRITE_EXTERNAL_STORAGE`, `SCHEDULE_EXACT_ALARM`, `usesCleartextTraffic`, 페이스북 메타데이터·provider, `com.dieam.reactnativepushnotification.*` 항목 전부, AppCenter·CodePush 설정과 `assets/appcenter-config.json`, `ndkVersion` 고정, APK ABI 분할.
- `google-services` gradle 플러그인(+ crashlytics 플러그인). firebase BoM·`firebase-messaging` 직접 선언은 넣지 않는다.
- `strings.xml`의 `app_name`은 기존 값 유지, 페이스북·CodePush 문자열은 넣지 않는다.
- 릴리스 서명: `signingConfigs.release`는 `SINGSONG_UPLOAD_STORE_FILE`, `SINGSONG_UPLOAD_KEY_ALIAS`, `SINGSONG_UPLOAD_STORE_PASSWORD`, `SINGSONG_UPLOAD_KEY_PASSWORD` 네 속성이 **모두 있을 때만** 만들고(`~/.gradle/gradle.properties`에서 읽힘), 없으면 릴리스 빌드는 서명 없이 만들어진다. 레포의 `android/gradle.properties`에는 서명 관련 줄을 두지 않는다.

- [ ] **Step 4: `.env.example`과 `.gitignore`**

`.env.example` 내용은 정확히:

```
HOST=https://singsong.sunzip.org/api
KAKAO_API_KEY=
AMPLITUDE_KEY=
```

`.gitignore`에 `.env`, `*.keystore`(단 `!debug.keystore`), `*.jks`가 있는지 확인하고 없으면 넣는다. 로컬 `.env`를 만든다(`HOST`는 위 값, `KAKAO_API_KEY`는 기존 매니페스트의 카카오 스킴에서 `kakao` 접두사를 뗀 값, `AMPLITUDE_KEY`는 비워 둔다). `.env`는 커밋하지 않는다.

- [ ] **Step 5: 빌드와 비밀값 확인**

Run: `npm ci && cd android && ./gradlew assembleDebug` → Expected: `BUILD SUCCESSFUL`

Run: `git grep -n -i "MYAPP_UPLOAD\|STORE_PASSWORD=\|KEY_PASSWORD=\|appcenter\|codepush\|facebook" -- android package.json` → Expected: 출력 없음

- [ ] **Step 6: 커밋**

```bash
git add -A
git commit -m "build: re-found project on current React Native template"
```

---

### Task 3: 죽은 코드를 지우고 새 라이브러리에 맞춰 앱이 뜨게 하기

**Files:**
- Delete: 조사 37번의 옛 API 폴더 10개(`src/api/{comment,keep,member,newSong,post,recent,recommendation,search,songs,tags}/`), 조사 38번의 안 쓰는 파일 29개, `src/hooks/useRecord.ts`
- Modify: `App.tsx`, `index.js`, `src/api/*-api.ts`(아직 쓰는 옛 함수 5개를 옮겨 받음), `src/screens/home/HomeScreen.tsx`, `src/navigations/**`, `react-native-elements`를 쓰는 3개 파일, firebase를 부르는 파일들
- Rename: `src/screens/<0x08>splash/` → `src/screens/splash/` (조사 34), `src/navigations/stack/AppStackNavigator.tsx`의 import 수정
- Test: `__tests__/smoke.test.ts`

**Interfaces:**
- Consumes: Task 2의 프로젝트 틀.
- Produces: `npx tsc --noEmit` 오류 0, `npm run lint` 오류 0, 에뮬레이터에서 앱이 스플래시를 지나 로그인 또는 홈 화면까지 뜬다. 푸시 표시 코드는 이 Task에서 **지우기만** 하고(`react-native-push-notification` import와 호출), 새 구현은 Task 4가 한다. `src/utils/alarm.ts`의 `scheduleNotification()`은 이름과 export를 유지하되 본문은 Task 4 전까지 비워 둔다.

- [ ] **Step 1: 지우기 전 사용처를 다시 확인한다**

조사 37·38번 목록의 각 파일에 대해 `git grep`으로 import가 없는지 다시 확인한다(조사 뒤 코드가 바뀌지 않았는지). 아직 쓰는 옛 함수 5개(`keep/getKeep`, `recent/getRecentSearch`, `recommendation/getRcdRecommendation`, `getRcdRecommendationSearchLog`, `postRcdRecommendationLlm`)는 같은 이름으로 해당 `*-api.ts`에 옮기고 `axiosInstance`를 쓰게 한다(따로 하던 토큰 갱신 코드는 옮기지 않는다).

- [ ] **Step 2: 지운다**

위 Delete 목록, `App.tsx`의 CodePush(import, `codePushOptions`, 감싸기), 녹음(`HomeScreen.tsx`의 주석 처리된 녹음 버튼과 `useRecord` 사용), `react-native-elements`(Tooltip 2곳은 이미 쓰는 `react-native-popover-view`로, Icon 1곳은 `react-native-vector-icons`로).

- [ ] **Step 3: 라이브러리 변경에 맞춘다**

- react-navigation 7: `HomeScreen.tsx`의 `navigate({key})` 5곳에서 `key`를 없앤다. 같은 화면을 새로 쌓아야 하는 곳은 `push`를 쓴다. 나머지 `navigate` 호출은 기존 동작(이미 있는 화면으로 돌아가기)에 기대는 곳만 `popTo`로 바꾼다.
- react-native-firebase: 설치한 버전이 요구하는 호출 방식으로 바꾼다(경고가 남지 않게).
- `index.js`: `Config.KAKAO_API_KEY`, `Config.AMPLITUDE_KEY`가 비어 있으면 해당 초기화를 건너뛴다.
- React 19·TypeScript·zustand·reanimated 변경으로 생기는 타입 오류를 고친다. 동작을 바꾸지 않는다.

- [ ] **Step 4: 테스트를 쓴다**

`__tests__/smoke.test.ts` — 기존 `__tests__/App.test.tsx`(네이티브 모듈 때문에 못 도는 렌더 테스트)를 지우고 대신:

```ts
import {API_MEMBER, API_POST, API_SEARCH} from '../src/constants/api';

test('api constants are importable and login path is v2', () => {
  expect(API_MEMBER.LOGIN).toBe('v2/member/login');
  expect(typeof API_POST.POST_POST(1)).toBe('string');
  expect(API_SEARCH.SEARCH_SONG_NAME).toBe('v2/search/song-name');
});
```

(`API_MEMBER.LOGIN`의 실제 문자열이 다르면 코드의 값을 그대로 기대값으로 쓴다. 이 테스트의 목적은 Jest가 `src/`를 읽을 수 있음을 고정하는 것이다.)

- [ ] **Step 5: 확인**

Run: `npx tsc --noEmit` → Expected: 오류 0
Run: `npm run lint` → Expected: 오류 0 (경고는 허용)
Run: `npm test` → Expected: PASS
Run: 에뮬레이터에서 `npx react-native run-android` → 스플래시 뒤 로그인(또는 홈) 화면이 뜬 스크린샷. `adb logcat`에 `FATAL EXCEPTION`·빨간 화면 없음.

- [ ] **Step 6: 커밋**

```bash
git add -A
git commit -m "refactor: drop dead code and services, adapt to upgraded libraries"
```

---

### Task 4: 푸시와 알림

**Files:**
- Create: `src/utils/link.ts`, `src/utils/notification.ts`
- Modify: `App.tsx`, `src/utils/alarm.ts`, `src/utils/index.ts`, 딥링크·외부 주소를 푸시에서 받아 여는 곳(`App.tsx:72,101-102,325-338` 부근)
- Test: `__tests__/link.test.ts`

**Interfaces:**
- Consumes: 기록 파일이 정한 예약 알림 라이브러리(아래 "알림 라이브러리").
- Produces:
  - `isAppDeepLink(url: unknown): boolean` (`src/utils/link.ts`) — 문자열이고 `singsongsangsong://`로 시작할 때만 `true`.
  - `setupNotificationChannel(): Promise<void>` (`src/utils/notification.ts`) — 채널 id `default-channel-id`를 만든다(여러 번 불러도 안전).
  - `scheduleNotification(): void` (`src/utils/alarm.ts`) — 기존과 같은 이름·호출부(`useTerms.ts`). `alarmMessages`·`alarmDays`대로 재방문 알림을 예약한다. 정확한 알람 권한 없이(대략적인 시각으로) 예약한다.

- [ ] **Step 1: 실패하는 테스트를 쓴다**

```ts
import {isAppDeepLink} from '../src/utils/link';

test.each([
  ['singsongsangsong://song/1', true],
  ['singsongsangsong://', true],
  ['https://evil.example/x', false],
  ['intent://x#Intent;scheme=singsongsangsong;end', false],
  [' singsongsangsong://song/1', false],
  ['SINGSONGSANGSONG://song/1', false],
  ['', false],
  [undefined, false],
  [123, false],
])('isAppDeepLink(%p) is %p', (url, expected) => {
  expect(isAppDeepLink(url)).toBe(expected);
});
```

- [ ] **Step 2: 실패 확인** — Run: `npm test -- link` → Expected: FAIL (`Cannot find module '../src/utils/link'`)

- [ ] **Step 3: `isAppDeepLink`를 구현하고 통과 확인** — Run: `npm test -- link` → Expected: PASS

- [ ] **Step 4: `App.tsx`의 푸시 처리를 다시 쓴다**

- 채널 만들기·권한 요청·리스너 등록은 렌더 본문이 아니라 `useEffect` 안에서 하고, `onMessage`·`onNotificationOpenedApp`이 돌려주는 해제 함수를 정리 함수에서 부른다(조사 20).
- 앱이 켜져 있을 때 받은 메시지(`onMessage`)는 제목·본문을 기존 `showToast`/`CustomToast`로 보여 준다.
- 알림을 눌러 연 경우(`onNotificationOpenedApp`, `getInitialNotification`)와 스토어에 담긴 딥링크는 `data.deepLink`가 `isAppDeepLink`일 때만 `Linking.openURL` 한다. 아니면 아무것도 하지 않는다.
- 알림 권한은 지금처럼 앱 시작 때 한 번 묻는다. `getAccessToken()` 호출에는 `.catch`를 붙인다.

- [ ] **Step 5: 확인**

Run: `npx tsc --noEmit && npm test` → Expected: 오류 0, PASS
에뮬레이터: 앱을 뒤로 보낸 상태에서 `adb shell am start -a android.intent.action.VIEW -d "singsongsangsong://song/53861"` → 앱이 곡 화면으로 간다. `-d "https://example.com"`은 앱이 받지 않는다(매니페스트 스킴이 다름). 게스트 로그인 → 약관 동의 뒤 `adb shell dumpsys alarm | grep singsongsangsong` 또는 알림 라이브러리의 예약 목록 조회로 재방문 알림이 예약된 것을 확인한다.
실제 FCM 수신은 Firebase 콘솔 확인 전이라 여기서는 확인하지 않는다 → 보고에 "미확인"으로 적는다.

- [ ] **Step 6: 커밋**

```bash
git add -A
git commit -m "feat: rebuild push handling with deep link validation"
```

**알림 라이브러리:** 기록 파일에 예약 알림 라이브러리가 "없음"으로 적혀 있으면 `scheduleNotification()`을 빈 함수로 두고 `// 재방문 알림: 맞는 라이브러리가 없어 뺌` 한 줄과 함께 보고한다.

---

### Task 5: HTTP 클라이언트 고치기 (조사 2, 3, 32)

**Files:**
- Modify: `src/api/axiosIns.ts`, `src/utils/common.ts`
- Test: `__tests__/axiosIns.test.ts`

**Interfaces:**
- Produces: `getCurrentVersion(): string`(동기). `axiosInstance`는 `timeout: 10000`. 동작은 아래 테스트가 정한다.

- [ ] **Step 1: 실패하는 테스트를 쓴다**

네이티브 모듈은 `jest.mock`으로 대신한다(`@react-native-async-storage/async-storage`는 메모리 Map, `react-native-device-info`·`react-native-config`는 고정값, `../src/navigations/rootNavigation`의 `navigateToLogin`과 `../src/utils`의 `showToast`는 `jest.fn()`, `../src/api/member-api`의 `postMemberReissue`는 `jest.fn()`). 요청은 `axiosInstance.defaults.adapter`와 `axios.defaults.adapter`에 가짜 어댑터를 꽂아 센다(새 의존성 없음).

```ts
test('one call sends exactly one request with the stored token', async () => {
  await AsyncStorage.setItem(ACCESS_TOKEN, 'abc');
  adapter.mockResolvedValue(ok({}));
  await axiosInstance.get('v2/keep');
  expect(adapter).toHaveBeenCalledTimes(1);
  expect(adapter.mock.calls[0][0].headers.Authorization).toBe('Bearer abc');
  expect(postMemberReissue).not.toHaveBeenCalled();
});

test('no Authorization header when no token is stored', async () => {
  adapter.mockResolvedValue(ok({}));
  await axiosInstance.get('v2/keep');
  expect(adapter.mock.calls[0][0].headers.Authorization).toBeUndefined();
});

test('login endpoint never gets an Authorization header', async () => {
  await AsyncStorage.setItem(ACCESS_TOKEN, 'abc');
  adapter.mockResolvedValue(ok({}));
  await axiosInstance.post(API_MEMBER.LOGIN, {});
  expect(adapter.mock.calls[0][0].headers.Authorization).toBeUndefined();
});

test('network error rejects with the original error and does not reissue', async () => {
  const err = Object.assign(new Error('Network Error'), {config: {}, isAxiosError: true});
  adapter.mockRejectedValue(err);
  await expect(axiosInstance.get('v2/keep')).rejects.toBe(err);
  expect(postMemberReissue).not.toHaveBeenCalled();
});

test('401 reissues once, stores new tokens, retries once', async () => {
  await AsyncStorage.setItem(ACCESS_TOKEN, 'old');
  adapter.mockRejectedValueOnce(http(401)).mockResolvedValue(ok({v: 1}));
  postMemberReissue.mockResolvedValue({data: {accessToken: 'new', refreshToken: 'r2'}});
  const res = await axiosInstance.get('v2/keep');
  expect(res.data).toEqual({v: 1});
  expect(postMemberReissue).toHaveBeenCalledTimes(1);
  expect(await AsyncStorage.getItem(ACCESS_TOKEN)).toBe('new');
  expect(await AsyncStorage.getItem(REFRESH_TOKEN)).toBe('r2');
  expect(adapter).toHaveBeenCalledTimes(2);
  expect(adapter.mock.calls[1][0].headers.Authorization).toBe('Bearer new');
});

test('failed reissue sends the user to login once and rejects', async () => {
  adapter.mockRejectedValue(http(401));
  postMemberReissue.mockRejectedValue(new Error('expired'));
  await expect(axiosInstance.get('v2/keep')).rejects.toBeDefined();
  expect(navigateToLogin).toHaveBeenCalledTimes(1);
  expect(adapter).toHaveBeenCalledTimes(1);
});

test('User-Agent carries the real version, timeout is 10s', () => {
  expect(axiosInstance.defaults.headers['User-Agent']).toMatch(/^Singsongsangsong\/1\.6\.0 \(Android; /);
  expect(axiosInstance.defaults.timeout).toBe(10000);
});
```

(`ok`, `http`, `adapter`는 테스트 파일 안의 작은 도우미다. `react-native-device-info` 목의 `getVersion`은 `'1.6.0'`을 돌려준다.)

- [ ] **Step 2: 실패 확인** — Run: `npm test -- axiosIns` → Expected: FAIL (첫 테스트가 `Bearer [object Promise]`, 요청 수 불일치)

- [ ] **Step 3: 고친다**

`src/utils/common.ts`의 `getCurrentVersion`에서 `async`를 뗀다(호출부가 `await`해도 그대로 동작한다). `src/api/axiosIns.ts`: 요청 인터셉터를 `async`로 바꿔 토큰을 `await`하고, 토큰이 없으면 헤더를 붙이지 않는다. `timeout: 10000`. 응답 인터셉터는 `error.response?.status`로 읽고, 응답이 없으면 그대로 reject한다. 재시도는 `axiosInstance`가 아니라 지금처럼 `axios(originalRequest)`로 한다(재시도가 다시 인터셉터를 타지 않게).

- [ ] **Step 4: 통과 확인** — Run: `npm test -- axiosIns && npx tsc --noEmit` → Expected: PASS, 오류 0

- [ ] **Step 5: 커밋**

```bash
git add -A
git commit -m "fix: await stored token, survive network errors, add request timeout"
```

---

### Task 6: 작은 오류 고치기 (조사 4, 13, 15, 16, 17, 18)

**Files:**
- Create: `src/utils/version.ts`
- Modify: `src/constants/api.ts`, `src/api/post-api.ts`, `src/screens/search/SearchFocusScreen.tsx`, `src/hooks/useSetting.ts`, `src/components/module/NewSongModule.tsx`, `src/hooks/useNewSong.ts`, `src/hooks/useInit.ts`, `src/utils/index.ts`, `src/api/song-api.ts`
- Test: `__tests__/version.test.ts`, `__tests__/api-paths.test.ts`, `__tests__/newSongs.test.ts`

**Interfaces:**
- Produces:
  - `isVersionLower(current: string, target: string): boolean` (`src/utils/version.ts`) — 점으로 나눠 숫자로 비교. 자리 수가 다르면 없는 자리는 0.
  - `API_POST.POST_COMMENT_DELETE(postCommentId: number): string` → `/v1/posts/comments/${id}` (기존 `POST_RECOMMENT`를 이 이름으로 바꾼다).
  - `API_SEARCH.SEARCH_KEYWORD(keyword)` → `v2/search/${encodeURIComponent(keyword)}`.
  - `toNewSongs(data: unknown): Song[]` (`src/api/song-api.ts`) — 서버 응답의 `data`가 `{songs: [...]}`이면 그 배열, 그 밖(`[]`, `null`, `undefined`, `{songs: null}`)이면 `[]`.

- [ ] **Step 1: 실패하는 테스트를 쓴다**

```ts
// __tests__/version.test.ts
test.each([
  ['1.5.8', '1.5.10', true],
  ['1.5.10', '1.5.8', false],
  ['1.6.0', '1.6.0', false],
  ['1.6', '1.6.1', true],
  ['2.0.0', '1.99.99', false],
  ['1.5.8', '1.6.0', true],
])('isVersionLower(%s, %s) is %p', (a, b, expected) => {
  expect(isVersionLower(a, b)).toBe(expected);
});

// __tests__/api-paths.test.ts
test('search keyword is encoded', () => {
  expect(API_SEARCH.SEARCH_KEYWORD('a/b?c#d%')).toBe('v2/search/a%2Fb%3Fc%23d%25');
  expect(API_SEARCH.SEARCH_KEYWORD('사랑')).toBe('v2/search/%EC%82%AC%EB%9E%91');
});
test('post comment delete path matches the server route', () => {
  expect(API_POST.POST_COMMENT_DELETE(7)).toBe('/v1/posts/comments/7');
});
test('deletePostComment uses DELETE', async () => {
  // axiosInstance를 jest.mock으로 대신하고
  await deletePostComment(7);
  expect(axiosInstance.delete).toHaveBeenCalledWith('/v1/posts/comments/7');
  expect(axiosInstance.get).not.toHaveBeenCalled();
});

// __tests__/newSongs.test.ts
test.each([[[]], [null], [undefined], [{songs: null}], [{}]])('toNewSongs(%p) is []', data => {
  expect(toNewSongs(data)).toEqual([]);
});
test('toNewSongs returns the songs array', () => {
  expect(toNewSongs({songs: [{songId: 1}], lastCursor: 0})).toEqual([{songId: 1}]);
});
```

- [ ] **Step 2: 실패 확인** — Run: `npm test` → Expected: 새 테스트 FAIL

- [ ] **Step 3: 고친다**

- `useInit.ts`의 두 버전 비교를 `isVersionLower(currentVersion, …)`로 바꾸고, 기본 `updateUrl`을 `https://play.google.com/store/apps/details?id=com.singsongsangsong_frontend`로 바꾼다.
- `NewSongModule.tsx`·`useNewSong.ts`가 `toNewSongs`를 쓰게 한다. 빈 목록이면 모듈은 지금의 "숨김/빈 상태" 경로로 가고 전역 로딩을 바로 끈다.
- `SearchFocusScreen.tsx`의 검색 호출을 `try/finally`로 감싸 실패해도 로딩을 끈다.
- `useSetting.ts`: 로그아웃·탈퇴는 요청이 **성공한 뒤** 완료 토스트를 띄우고 `queryClient.clear()` 후 로그인 화면으로 간다. 탈퇴 요청이 실패하면 `showToast('탈퇴에 실패했습니다. 잠시 후 다시 시도해 주세요.')`를 띄우고 계정 상태를 바꾸지 않는다. 로그아웃 요청이 실패하면 기기의 토큰은 지우고 로그인 화면으로 간다(서버 실패 때문에 로그아웃을 못 하면 안 된다).

- [ ] **Step 4: 통과 확인** — Run: `npm test && npx tsc --noEmit` → Expected: PASS, 오류 0

- [ ] **Step 5: 커밋**

```bash
git add -A
git commit -m "fix: post comment delete, search encoding, version compare, logout order, empty new songs"
```

---

### Task 7: AI 진입점 숨기기와 TJ 출처 표기

**Files:**
- Create: `src/constants/feature.ts`
- Modify: `src/constants/index.ts`, `src/screens/home/HomeScreen.tsx`(AI LLM 모듈·AI's PICK), `src/navigations/tab/MainTabNavigator.tsx` 또는 AI 화면으로 가는 진입 버튼이 있는 파일, `src/components/module/keep/SearchAiSong.tsx`를 탭으로 쓰는 화면, 곡 상세 화면(`src/screens/song/SongScreen.tsx` 또는 그 아래 정보 컴포넌트)
- Test: `__tests__/feature.test.ts`

**Interfaces:**
- Produces: `export const AI_ENABLED = false;` (`src/constants/feature.ts`). AI 화면 파일과 내비게이터 등록은 지우지 않는다.

- [ ] **Step 1: 테스트를 쓴다**

```ts
import {AI_ENABLED} from '../src/constants/feature';
test('AI entry points ship disabled in 1.6.0', () => {
  expect(AI_ENABLED).toBe(false);
});
```

- [ ] **Step 2: 숨긴다**

`AI_ENABLED`가 `false`면 렌더하지 않는 것: 홈의 AI 추천(LLM) 모듈, 홈의 "AI's PICK" 모듈, 보관함·게시글 곡 추가 화면의 AI 추천 탭, AI 화면으로 들어가는 그 밖의 버튼. 숨긴 자리에 빈 여백이 남지 않게 한다. 연관곡(`SongRelated`)은 이미 빈 목록이면 숨으므로 건드리지 않는다.

- [ ] **Step 3: 출처 표기를 넣는다**

곡 상세 화면 맨 아래에 정확히 `곡 정보 출처: TJ미디어` 한 줄을 넣는다. 화면에 이미 있는 가장 작은 회색 안내 글씨와 같은 스타일을 쓴다.

- [ ] **Step 4: 확인**

Run: `npm test && npx tsc --noEmit` → Expected: PASS, 오류 0
Run: `git grep -n "곡 정보 출처: TJ미디어" -- src` → Expected: 1줄
에뮬레이터: 게스트 로그인 → 홈에 AI 모듈이 없고 빈 자리도 없다. 곡 상세 맨 아래에 출처 문구가 보인다(스크린샷 2장).

- [ ] **Step 5: 커밋**

```bash
git add -A
git commit -m "feat: hide AI entry points behind a flag, add TJ source attribution"
```

---

### Task 8: 에뮬레이터에서 기능 표 확인과 화면 가장자리 대응

**Files:**
- Create: `docs/superpowers/2026-12-04-stage1-check.md`
- Modify: 내용이 상태 표시줄·내비게이션 바에 가려지는 화면만(최소 수정)

**Interfaces:**
- Consumes: Task 3~7이 끝난 앱, 실제 서버 `https://singsong.sunzip.org/api`.
- Produces: `docs/superpowers/2026-12-04-stage1-check.md` — 스펙 "지켜야 할 기능" 표의 각 기능에 대해 `기능 | 일반 화면 | 폴드 화면 | 결과(됨/안 됨/미확인) | 메모` 한 줄씩, 아래에 "서버 문제" 목록과 "미확인" 목록(이유 포함).

- [ ] **Step 1: 두 에뮬레이터를 준비한다**

API 35 이상 이미지의 일반 휴대폰 AVD 하나와 폴드 AVD 하나(`emulator -list-avds`에 있는 것을 쓰고, API가 낮으면 새로 만든다).

- [ ] **Step 2: 기능 표를 한 줄씩 눌러 본다**

게스트(익명) 로그인으로 들어가 표의 모든 기능을 실행하고 `adb shell screencap`으로 확인한다. 화면마다 위·아래 내용이 시스템 바에 가려지는지 본다. 가려지면 `react-native-safe-area-context`의 inset을 써서 그 화면만 고친다. 폴드 AVD에서는 펼친 상태로도 확인한다(가로로 깨지는 화면은 기록하되, 내용이 안 보이거나 눌리지 않는 경우만 고친다).

- [ ] **Step 3: Review Focus 조건을 확인한다**

- 비행기 모드로 앱을 켠다 → 죽지 않고, 10초 안에 안내가 뜨거나 재시도할 수 있는 화면이 된다.
- 검색창에 `a/b?c#d%` 입력 → 로딩이 끝나고 빈 결과 화면.
- 신곡·차트가 비어 있어도 홈이 뜬다(서버에 신곡 데이터가 없는 지금 상태 그대로 확인).

- [ ] **Step 4: 확인할 수 없는 것을 "미확인"으로 적는다**

카카오 로그인(콘솔 키 해시 등록 전, 실제 계정 필요), 실제 FCM 푸시 수신, Remote Config 실제 값에 따른 업데이트 안내, Amplitude 이벤트(키 없음), 실제 갤럭시 기기.

- [ ] **Step 5: 확인과 커밋**

Run: `npx tsc --noEmit && npm run lint && npm test` → Expected: 오류 0, PASS

```bash
git add -A
git commit -m "fix: keep content clear of system bars; record stage 1 feature check"
```

---

### Task 9: 릴리스 빌드

**Files:**
- Modify: `README.md`(빌드·출시 방법 절), `docs/superpowers/2026-12-04-stage1-check.md`(릴리스 확인 결과 추가)

**Interfaces:**
- Consumes: Task 2의 서명 속성 이름 네 개.
- Produces: `android/app/build/outputs/bundle/release/app-release.aab`(커밋하지 않음)와 확인 기록.

- [ ] **Step 1: 임시 키로 릴리스 AAB를 만든다**

레포 밖(`~/singsong-temp-upload.jks`)에 임시 키를 `keytool`로 만들고(비밀번호는 무작위로 만들어 `~/.gradle/gradle.properties`에만 적는다), 네 속성을 `~/.gradle/gradle.properties`에 넣는다. 이미 사용자의 진짜 업로드 키 설정이 들어 있으면 임시 키를 만들지 않고 그것을 쓴다.

Run: `cd android && ./gradlew bundleRelease` → Expected: `BUILD SUCCESSFUL`

- [ ] **Step 2: 산출물을 확인한다**

- targetSdk: `bundletool dump manifest --bundle app-release.aab | grep targetSdkVersion` → `36` 이상 (bundletool이 없으면 `aapt2 dump badging`을 릴리스 APK에 대해 실행).
- 권한: 매니페스트의 `uses-permission`이 `INTERNET`, `VIBRATE`, `RECEIVE_BOOT_COMPLETED`, `POST_NOTIFICATIONS`와 라이브러리가 추가한 것뿐인지 본다. `RECORD_AUDIO`, `*_EXTERNAL_STORAGE`, `SCHEDULE_EXACT_ALARM`, `AD_ID`가 있으면 원인 라이브러리를 찾아 `tools:node="remove"`로 뺀다.
- 16KB: AAB 안 모든 `lib/arm64-v8a/*.so`의 LOAD 세그먼트 정렬이 `0x4000` 이상인지 확인한다(`llvm-objdump -p` 또는 NDK의 `check_elf_alignment.sh`).
- cleartext: 릴리스 매니페스트에 `usesCleartextTraffic="true"`가 없다.
- 릴리스 APK(`./gradlew assembleRelease`)를 에뮬레이터에 깔아 게스트 로그인 → 검색 → 곡 상세까지 된다(릴리스에서만 나는 난독화·번들 문제를 잡기 위함).

- [ ] **Step 3: README에 빌드·출시 방법을 적는다**

`.env` 만드는 법(`.env.example` 복사), 서명 속성 네 개를 `~/.gradle/gradle.properties`에 두는 법(값 예시는 자리표시), `./gradlew bundleRelease`, 버전 올리는 위치. 키 값은 적지 않는다.

- [ ] **Step 4: 비밀값이 레포에 없는지 마지막으로 확인하고 커밋한다**

Run: `git status --short` → `.env`, `*.jks`, `*.keystore`, `*.aab`가 없다.
Run: `git grep -n -i "storePassword\s*['\"]\|keyPassword\s*['\"]\|MYAPP_UPLOAD" -- . ':!docs'` → Expected: 출력 없음

```bash
git add -A
git commit -m "docs: release build instructions and stage 1 release checks"
```
