# 1.8.2: Meta SDK (Android) + 공유 링크

**왜:** 12/20 Meta 설치 광고가 클릭 12회에도 설치를 0으로 본다. 2024년 앱에 있던 Meta SDK(ecf14ab)가 2025-02(374598e)에 빠져서 Meta가 설치를 못 본다. 공유문 링크는 구글플레이뿐이라 아이폰 친구는 못 깐다.

**결정 (2026-12-20 사용자: "추천대로")**
- main에서 따로 빨리 낸다. 앱 광고(#88)·폴리시 작업과 묶지 않는다.
- Meta SDK는 Android만. 네이티브 `com.facebook.android:facebook-core` 하나 + 매니페스트 meta-data(앱 ID 8358574374255875, 클라이언트 토큰은 2024 커밋 ecf14ab 값). JS 코드·RN 패키지 없음: SDK 자동 초기화와 자동 앱 이벤트(설치·실행)만 쓴다.
- iOS는 안 넣는다. ATT 동의창·개인정보 라벨이 필요하고 iOS 광고가 보류 중이다.
- 공유 링크 `STORE_LINK` → `https://linktr.ee/singsong7`. 듀엣 공유문 끝에도 붙인다.
- 버전 1.8.2 (versionCode 37). 1.8.1은 35·36 빌드가 이미 있다.

**접근 비교:** react-native-fbsdk-next(2024 방식)는 JS 이벤트를 쓸 때만 필요하다. 지금은 설치 집계만 필요해서 네이티브 core만 넣는 쪽이 작고 iOS 빌드를 안 건드린다.

**출시 때 사용자 몫:** Play Console 데이터 보안 양식에 광고 ID·기기 ID(Meta) 반영, 광고 ID 사용 선언 "예".
