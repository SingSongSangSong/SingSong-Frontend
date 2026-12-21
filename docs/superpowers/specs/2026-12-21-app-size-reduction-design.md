# 앱 용량 줄이기 (네이버 지도 유지)

**왜:** 1.8.3(39)에서 안드 arm64 다운로드가 37.2MB로 1.7.0(33)의 26.2MB보다 11MB 늘었다(대부분 네이버 지도 .so). 설치 광고를 돌리는 중이라 스토어에 보이는 크기를 줄이고 싶다.

**결정 (2026-12-21 사용자)**
- 네이버 지도는 유지한다("지도는 일단 유지"). 지도 교체·지연 로드·동적 모듈은 하지 않는다.
- 그 밖에는 최대한 줄인다("다른거 최대한 줄여보자"). 인앱 메시지는 빼도 됨, AsyncStorage 3→2는 뺀다(2026-12-21 사용자 답).
- PR까지만, 머지는 사용자가 "머지해"라고 할 때. 스토어 업로드 안 함.

## 지금 크기 (1.8.3-39, bundletool·xcarchive로 잼)

| | 크기 | 큰 것 |
|---|---|---|
| 안드 arm64 다운로드 | 37.2MB | dex 5개 ≈16MB(gz, 원본 42.6MB), libnavermap.so ≈7MB(원본 24.8MB), 나머지 .so ≈8MB, JS 번들 2.2MB, 아이콘 폰트 2MB |
| iOS .app 압축 | 27.2MB (원본 86MB) | NMapsMap 3.8MB, React 3.1MB, main.jsbundle 2.8MB, RNVectorIcons 2.0MB, AsyncStorage 1.8MB |

AAB 115MB 중 디버그 심볼·x86 계열은 사용자에게 안 내려가서 손대지 않는다.

## 할 일 (PR 둘, 위험 낮은 순)

**PR 1 — 안 쓰는 것 빼기** (안드 ≈ −2MB, iOS ≈ −2.5MB)
- 아이콘 폰트 19종 → 2종(Ionicons·MaterialIcons, import 4곳뿐). 안드·iOS 둘 다 실제로 빠져야 한다.
- `@react-native-community/slider`·`react-native-linear-gradient` 제거(import 0건, 다른 패키지가 의존 안 함).
- `src/assets/gif/animation2.gif`(616KB, AI 추천 로딩) 다시 인코딩해 줄인다. 겉보기 같아야 한다.
- `@react-native-firebase/in-app-messaging` 제거 (JS import 0건, 콘솔 캠페인 안 씀 — 사용자 확인).
- 유지: masked-view(navigation 스택이 있으면 씀), webview(youtube-iframe이 씀).

**PR 2 — R8 + shrinkResources** (안드 ≈ −6~9MB, 추정)
- `enableProguardInReleaseBuilds = true`, `shrinkResources true`.
- keep 규칙: react-native-config가 리플렉션으로 읽는 `BuildConfig`, 그 밖에 릴리스 실행에서 터지는 것만 추가한다. 라이브러리 자체 규칙(카카오 core·screens·svg·notify-kit·Firebase·AdMob·Play 서비스)은 그대로 믿는다.
- 매핑 파일이 Crashlytics에 올라가야 한다(crashlytics gradle 플러그인). 스토어 업로드 때 Play에 mapping.txt도 함께 올리도록 메모를 남긴다.

## 확인 방법 (PR마다)
- 기준선: 분기 시점 origin/main 릴리스 빌드를 먼저 재서, 같은 코드 기준으로 비교한다.
- ASCII 경로 복사본에서 안드 릴리스 AAB → bundletool로 arm64 다운로드 크기. iOS는 Release 아카이브의 .app 압축 크기.
- 로그인 확인은 기준선 릴리스 빌드(R8 없음)에서 먼저 한다. 기준선에서도 카카오·구글 로그인이 안 되면 업로드 키 해시 미등록 문제라 R8과 무관하다 → 그때는 디버그 키로 서명한 minify 빌드로 비교한다(내 판단). 에뮬레이터는 Google Play 이미지를 쓴다.
- 안드 에뮬레이터(릴리스 빌드)와 iOS 시뮬레이터에서: 카카오·구글 로그인, 코노지도(핀·시트·내 위치), 광고 노출, 공유 링크, 아이콘 표시, AI 추천 GIF.
- PR 설명에 전·후 크기 표.

## 빌더에게 맡김
- 아이콘 2종만 남기는 방법(per-family 패키지로 옮기기 vs 설정으로 걸러내기), GIF 인코딩 방식, keep 규칙의 구체 내용.
- 버전 번호는 올리지 않는다(출시 때 정함).

## 하지 않음
- 네이버 지도 관련 전부, ABI·디버그 심볼 정리(사용자 다운로드 무관), iOS 정적 링크 전환(Firebase SPM이 동적만 허용), JS 쪽 라이브러리 교체, AsyncStorage 3→2(로그인 토큰 위험 대비 iOS −1.8MB·안드 −1MB라 사용자가 뺌).
