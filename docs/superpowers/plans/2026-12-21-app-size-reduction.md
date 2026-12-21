# 앱 용량 줄이기 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 네이버 지도는 두고, 안 쓰는 폰트·라이브러리·GIF를 빼고(PR 1) R8을 켜서(PR 2) 안드 arm64 다운로드를 37.2MB에서 약 −8~11MB 줄인다.

**Architecture:** 코드 변경은 거의 없고 빌드 설정·의존성만 바꾼다. 두 PR은 서로 다른 브랜치(둘 다 origin/main에서)로 따로 머지할 수 있게 한다. 효과는 매번 릴리스 빌드를 재서 증명한다.

**Tech Stack:** RN 0.88.1, Gradle/AGP, R8, CocoaPods(동적 프레임워크), bundletool 1.18.3(brew), ffmpeg(brew).

**Spec:** `docs/superpowers/specs/2026-12-21-app-size-reduction-design.md`

## Global Constraints

- 네이버 지도(`@mj-studio/react-native-naver-map`, Podfile의 NMapsGeometry 처리)는 손대지 않는다.
- AsyncStorage 버전은 그대로 둔다.
- 버전 번호(versionCode/versionName, iOS 빌드 번호)는 올리지 않는다.
- PR까지만. 머지는 사용자가 "머지해"라고 할 때. 스토어 업로드 안 함.
- 워크트리는 `SingSong-Frontend/.claude/worktrees/` 안에만. 빌드는 ASCII 경로 복사본에서만(한글·.claude 경로에서는 Metro가 "Failed to get the SHA-1"로 실패).
- 안드 에뮬레이터와 iOS 시뮬레이터는 합쳐 4대까지만 띄운다. 끝나면 직접 띄운 것은 끈다(`adb -s emulator-XXXX emu kill`, `xcrun simctl shutdown <UDID>`, 패널 detach).
- 로그인 비밀번호는 Claude가 입력하지 않는다. 계정 입력 화면까지 가면 사용자에게 넘긴다.
- 실제 광고는 누르지 않는다. 노출만 확인한다.

## 경로·명령 (모든 Task 공통)

```bash
F=/Users/sunwupark/Downloads/프로젝트/SingSong-Frontend
WT1=$F/.claude/worktrees/app-size        # 브랜치 claude/app-size-reduction (PR 1, 스펙 커밋 포함)
WT2=$F/.claude/worktrees/app-size-r8     # 브랜치 claude/app-size-r8 (PR 2), Task 5에서 생성
S=/private/tmp/claude-501/s/400712539034/scratchpad
B=$S/b                                   # 빌드 복사본 (ASCII)
sync() { rsync -a --delete --exclude .git --exclude node_modules --exclude ios/Pods --exclude ios/build \
  --exclude android/.gradle --exclude android/app/build --exclude android/build "$1"/ $B/ && cp $F/.env $B/.env; }
```

- 안드 빌드: `cd $B/android && ./gradlew :app:bundleRelease` → `app/build/outputs/bundle/release/app-release.aab`
- 안드 크기: `bundletool build-apks --bundle=<aab> --output=<x>.apks --overwrite && bundletool get-size total --apks=<x>.apks --dimensions=ABI` → `arm64-v8a` 행의 MIN이 기준 숫자
- 안드 설치: `bundletool build-apks --bundle=<aab> --output=<d>.apks --connected-device --overwrite && bundletool install-apks --apks=<d>.apks`
- iOS 아카이브: `cd $B/ios && pod install && xcodebuild -workspace singsongsangsong_frontend.xcworkspace -scheme singsongsangsong_frontend -configuration Release -archivePath $S/out/<name>.xcarchive archive`
- iOS 크기: `.app`을 `ditto -c -k --keepParent` 한 zip 크기 (1.8.3-39는 27,212,924바이트)
- iOS 시뮬레이터 확인: 같은 명령을 `-sdk iphonesimulator -derivedDataPath $S/dd build`로 돌리고 control `launch`
- 크기 기록: `$S/sizes.md`에 표로 쌓는다(기준선·PR 1·PR 2). PR 설명에 그대로 옮긴다.

## 확인 목록 (Task 0·4·6에서 같은 순서로)

릴리스 빌드, 안드는 `Pixel_9` AVD(google_apis_playstore 이미지), iOS는 시뮬레이터:
1. 앱이 뜨고 홈에 서버 데이터가 나온다. logcat에 `ReactConfig: Could not find BuildConfig`가 없다.
2. 검색창 돋보기(Ionicons)와 CircleButton(MaterialIcons) 아이콘이 네모·물음표 없이 보인다.
3. 카카오·구글 로그인 버튼을 누르면 계정 화면까지 오류 없이 간다. 계정 입력은 사용자가 하고, 로그인 후 내 정보가 뜬다.
4. 코노지도: 지도 타일, 핀, 핀 탭 → 시트, 빈 곳 탭 → 시트 닫힘, 내 위치 점.
5. 광고 배너가 노출된다(누르지 않음).
6. 곡 공유: 공유 시트가 뜨고 문구에 `https://linktr.ee/singsong7`이 있다.
7. AI 추천 로딩 화면의 생송 GIF가 움직인다.
8. 안드만: logcat에 `ClassNotFoundException|NoSuchMethodError|NoSuchFieldException`가 0건이다(`adb logcat -d | grep -E ...`).

## Review Focus

- R8이 react-native-config의 `BuildConfig`를 지우면 릴리스에서 `Config.HOST`가 비어 모든 API가 실패한다 → 확인 목록 1과 Task 5 keep 규칙으로 막는다.
- iOS에서 남길 폰트를 잘못 고르면 아이콘이 물음표로 나온다. Info.plist `UIAppFonts`는 `Frameworks/RNVectorIcons.framework/MaterialIcons.ttf`·`Ionicons.ttf` 두 개다 → 확인 목록 2를 iOS에서도 본다.
- R8을 켜면 Crashlytics 스택이 난독화된다. 매핑이 안 올라가면 크래시를 못 읽는다 → Task 5에서 `uploadCrashlyticsMappingFileRelease` 태스크 성공을 확인한다.
- 카카오 SDK 모델이나 구글 로그인 응답이 R8에 잘려 로그인 직후에 터질 수 있다 → 확인 목록 3은 로그인 완료까지 본다(사용자가 계정 입력).
- shrinkResources가 이름으로 찾는 리소스(알림 아이콘, 네이버 지도 내부 리소스)를 지울 수 있다 → 확인 목록 4와 8, 그리고 Task 5에서 `res/raw`·`mipmap` 개수를 기준선과 비교한다.

---

### Task 0: 기준선 재기 (코드 변경 없음)

**Files:** 없음 (`$S/sizes.md`만 씀)

- [ ] **Step 1:** `sync $WT1 && cd $B && npm ci && npx jest 2>&1 | tail -5` — 통과한 테스트 수를 `sizes.md`에 적는다. 이후 Task에서 같은 수가 통과해야 한다.
- [ ] **Step 2:** 안드 릴리스 AAB를 빌드하고 arm64 크기를 잰다. 기대값은 37.2MB 안팎(1.8.3-39와 코드가 거의 같음). 결과는 `$S/out/base.aab`로 복사한다.
- [ ] **Step 3:** iOS 아카이브를 `base.xcarchive`로 만들고 zip 크기를 잰다.
- [ ] **Step 4:** `Pixel_9`에 base를 설치하고 확인 목록 1~8을 돈다. **3번(로그인)이 기준선에서 안 되면** 업로드 키 해시가 등록되지 않은 문제다. 사용자에게 알리고, Task 5의 비교는 `release` 빌드 타입에 debug 서명을 임시로 붙인 빌드(커밋 안 함)로 한다.

### Task 1: 아이콘 폰트 2종만 남기기 (WT1)

**Files:**
- Modify: `android/app/build.gradle` (맨 아래 `apply from: ".../fonts.gradle"` 바로 위)
- Modify: `ios/Podfile` (`post_install` 안)

**Interfaces:** 남길 폰트 이름 `Ionicons.ttf`, `MaterialIcons.ttf`. Info.plist는 이미 이 둘뿐이라 건드리지 않는다.

- [ ] **Step 1:** build.gradle에 `project.ext.vectoricons = [iconFontNames: ['Ionicons.ttf', 'MaterialIcons.ttf']]` 한 줄을 넣는다(fonts.gradle이 이 값을 읽는다).
- [ ] **Step 2:** Podfile `post_install`에서 `RNVectorIcons` 파드 타깃의 resources build phase를 돌며 이 두 이름이 아닌 `.ttf` 파일 참조를 지운다. 왜 그러는지 주석 한 줄을 단다(podspec이 `Fonts/*.ttf`를 다 넣음).
- [ ] **Step 3:** `sync $WT1`, 안드 AAB 빌드 후 `unzip -l app-release.aab | grep assets/fonts` → ttf가 정확히 2개.
- [ ] **Step 4:** iOS 아카이브 후 `ls <app>/Frameworks/RNVectorIcons.framework/*.ttf` → 정확히 2개.
- [ ] **Step 5:** `npx jest` → Task 0과 같은 수 통과.
- [ ] **Step 6:** 커밋 `build(icons): 쓰는 아이콘 폰트 2종(Ionicons·MaterialIcons)만 앱에 넣기`

### Task 2: 안 쓰는 네이티브 라이브러리 빼기 (WT1)

**Files:**
- Modify: `package.json`, `package-lock.json` (`npm uninstall`로)
- Modify: `ios/Podfile.lock` (`pod install`로)

- [ ] **Step 1:** 쓰는 곳이 0건인지 다시 확인한다. `grep -rn "community/slider\|linear-gradient\|in-app-messaging\|inAppMessaging" src App.tsx index.js __tests__ jest.setup.js` → 0건이어야 한다. 1건이라도 나오면 멈추고 보고한다.
- [ ] **Step 2:** `$B`에서 `npm uninstall @react-native-community/slider react-native-linear-gradient @react-native-firebase/in-app-messaging`를 실행하고 `cd ios && pod install`을 돌린다. 바뀐 `package.json`·`package-lock.json`·`ios/Podfile.lock`은 WT1로 복사한다. 작업은 복사본에서 하고 결과만 워크트리로 가져오는 방식이다.
- [ ] **Step 3:** `grep -c "RNFBInAppMessaging\|react-native-slider\|BVLinearGradient" ios/Podfile.lock` → 0.
- [ ] **Step 4:** `npx jest` 같은 수 통과, 안드 AAB와 iOS 아카이브 빌드 성공.
- [ ] **Step 5:** 커밋 `build(deps): 안 쓰는 slider·linear-gradient·Firebase 인앱 메시지 빼기`

### Task 3: 생송 GIF 줄이기 (WT1)

**Files:** Modify: `src/assets/gif/animation2.gif` (616,287바이트, 286×432, 화면에는 100×148pt로 나옴)

- [ ] **Step 1:** ffmpeg로 다시 인코딩한다. `palettegen=max_colors=64:stats_mode=diff`와 `paletteuse=dither=bayer`를 쓰고, 해상도는 300×453 이하로 하고 프레임 수는 그대로 둔다. 목표는 250KB 이하다. 원본은 `$S/gif/orig.gif`에 둔다.
- [ ] **Step 2:** 원본과 새 파일의 첫·중간·마지막 프레임을 PNG로 뽑아 나란히 본다. 색 띠나 깨짐이 눈에 띄면 `max_colors`를 128로 올린다. 프레임 수와 길이가 같은지 `ffprobe`로 확인한다.
- [ ] **Step 3:** 커밋 `perf(assets): 생송 로딩 GIF 다시 인코딩 (616KB → <N>KB)`

### Task 4: PR 1 재기·확인·올리기

- [ ] **Step 1:** `sync $WT1 && cd $B && npm ci`. 안드 AAB와 iOS 아카이브를 `pr1`로 만들고 크기를 `sizes.md`에 적는다. 기대는 안드 arm64가 기준선 대비 −1.5MB 이상이다.
- [ ] **Step 2:** `Pixel_9`과 iOS 시뮬레이터에서 확인 목록 1~8을 돈다(iOS는 2·4·6·7 위주).
- [ ] **Step 3:** `git -C $WT1 push -u origin claude/app-size-reduction`, 그리고 `gh pr create --base main`. 본문에는 크기 전·후 표, 뺀 것과 그 이유, 확인 목록 결과를 넣고 `🤖 Generated with [Claude Code](https://claude.com/claude-code)`로 끝낸다.

### Task 5: R8 + shrinkResources (WT2)

**Files:**
- Modify: `android/app/build.gradle` (`enableProguardInReleaseBuilds`, release buildType)
- Modify: `android/app/proguard-rules.pro`

- [ ] **Step 1:** `git -C $F worktree add $WT2 -b claude/app-size-r8 origin/main`
- [ ] **Step 2:** `enableProguardInReleaseBuilds = true`로 바꾸고, release buildType에 `shrinkResources true`를 넣는다. `minifyEnabled` 줄이 두 번 들어가 있으면 하나만 남긴다.
- [ ] **Step 3:** proguard-rules.pro에 `-keep class com.singsongsangsong_frontend.BuildConfig { *; }`를 넣고, 주석 한 줄로 이유를 적는다(react-native-config가 리플렉션으로 읽음).
- [ ] **Step 4:** `sync $WT2 && cd $B && npm ci`. 안드 AAB를 빌드할 때 gradle 출력에 `uploadCrashlyticsMappingFileRelease`가 성공으로 찍히는지 본다. `app/build/outputs/mapping/release/mapping.txt`도 있어야 한다.
- [ ] **Step 5:** 설치하고 확인 목록 1~8을 돈다. 8번에서 걸린 클래스가 있으면 그 패키지만 `-keep`한다. 넓은 와일드카드(`com.**`)는 쓰지 않는다. 다시 빌드해서 8번이 0건이 될 때까지 반복한다.
- [ ] **Step 6:** 리소스 비교: `unzip -l` 기준으로 base와 새 base-master APK의 `res/` 파일 목록을 diff한다. 지워진 것 가운데 코드에서 이름으로 찾는 것이 있으면(알림 아이콘, `navermap` 접두어) `res/raw/keep.xml`에 `tools:keep`으로 남긴다.
- [ ] **Step 7:** 크기를 `sizes.md`에 `pr2` 행으로 적는다. 기대는 기준선 대비 −5MB 이상이다.
- [ ] **Step 8:** 커밋 `build(android): 릴리스에 R8·리소스 축소 켜기`

### Task 6: PR 2 올리기

- [ ] **Step 1:** `git -C $WT2 push -u origin claude/app-size-r8`, 그리고 `gh pr create --base main`. 본문에는 크기 표, 추가한 keep 규칙과 이유, 매핑 업로드 확인을 넣는다. 그리고 "스토어에 올릴 때 Play Console에 mapping.txt도 함께(Crashlytics는 자동)"라는 메모를 넣는다.
- [ ] **Step 2:** 두 PR을 함께 머지했을 때 `android/app/build.gradle`이 충돌 없이 합쳐지는지 본다. `git -C $WT2 merge-tree $(git -C $WT2 merge-base claude/app-size-reduction claude/app-size-r8) claude/app-size-reduction claude/app-size-r8 | grep -c "<<<<<<<"` → 0.
- [ ] **Step 3:** 띄운 에뮬레이터와 시뮬레이터를 끄고 `sizes.md` 최종 표를 사용자에게 보고한다.
