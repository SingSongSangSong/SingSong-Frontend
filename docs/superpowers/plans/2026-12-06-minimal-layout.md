# 홈·곡 상세 A 배치 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 홈과 곡 상세를 A 시안 배치로 바꾸고, 곡 한 줄을 `SongRow` 하나로 통일한다.

**Architecture:** 화면·props·데이터 흐름은 그대로 두고 그리는 부분만 바꾼다. 새 공용 부품은 `SongRow`, `SectionHeader`, `HomeSearchBar` 셋과 순수 함수 두 개(`firstSongs`, `reviewSummary`). 기존 줄 컴포넌트는 props를 유지한 채 안을 `SongRow`로 바꾼다.

**Tech Stack:** React Native 0.88, TypeScript, twrnc, zustand, react-query, jest + react-test-renderer.

**Spec:** `docs/superpowers/specs/2026-12-06-minimal-layout-design.md`

## Global Constraints

- 색은 `designatedColor`의 이름만 쓴다(리터럴 색 금지). 새 이름은 Task 1의 `ACCENT_SOFT` 하나뿐.
- 글자는 `CustomText`로 쓴다. 스타일은 twrnc `` tw`...` `` 패턴.
- 모서리: 카드 14, 작은 것 10, 버튼·검색창 12, 표지 8. 테두리·그림자 없음.
- 새 의존성 추가 금지. 서버 API·요청 모양 변경 금지.
- 지금 되는 동작(태그 이동, 차트 성별·나이 고르기, 보관 넣기/빼기, 평가 토글, 댓글 이동, 멜론·TJ 링크, 당겨서 새로 고침, 분석 이벤트)은 그대로 유지.
- 각 작업 끝에 `npx tsc --noEmit`과 `npx jest`가 통과해야 한다. 커밋 끝줄: `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.
- svg는 jest에서 변환되지 않으므로 테스트에서 `jest.mock('<path>.svg', ...)`로 가짜 컴포넌트를 쓴다(`__tests__/EmptyState.test.tsx` 방식).

## Review Focus

1. 아주 긴 제목·가수 → 한 줄 말줄임이고 번호 알약이 밀려나지 않는다. (Task 1 테스트)
2. 앨범 주소가 `''`·`undefined` → 검은 칸 + 흰 로고. (Task 1 테스트)
3. 차트가 10곡보다 적거나 빈 칸(`songId===0`)이 섞임 → 진짜 곡만, 0곡이면 빈 문구. (Task 4 테스트)
4. 평가 참여 0명 → "아직 없어요", `NaN%` 없음; 동률이면 "어려워요"가 아니라 지금 규칙(쉬움 > 어려움일 때만 쉬워요)을 따른다. (Task 5 테스트)
5. 댓글 미리 보기 요청 실패 → 화면이 죽지 않고 "댓글 모두 보기"로 이동 가능(댓글 수가 0이면 빈 상태). (Task 5 테스트)
6. 태그가 8개 이하 → "전체 보기" 버튼이 없다. (Task 3 테스트)

---

### Task 1: 팔레트 `ACCENT_SOFT`와 `SongRow`

**Files:**
- Modify: `src/constants/colors.ts` (두 팔레트에 `ACCENT_SOFT`: dark `#17191E`, light `#E8F5FA`)
- Create: `src/components/item/SongRow.tsx`
- Modify: `src/components/index.ts`(있다면 export 추가)
- Test: `__tests__/SongRow.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  type SongRowProps = {
    songNumber: number;
    songName: string;
    singerName: string;
    album?: string;
    rank?: number;          // 있으면 왼쪽에 순위 숫자(굵게 15, ACCENT, 폭 20 가운데)
    isMr?: boolean; isLive?: boolean; isNew?: boolean;  // 제목 앞 CommonTag: NEW(SECONDARY), MR·LIVE(ACCENT)
    info?: string;          // 가수 뒤 작은 글자(예: "★ 3 · 댓글 2"), TEXT_MUTED 11
    trailing?: React.ReactNode; // 번호 알약 오른쪽 칸(별, 지우기 버튼 등)
    onPress?: () => void;   // 줄 전체
    testID?: string;
  };
  export const SongRow: (p: SongRowProps) => JSX.Element;
  ```
  모양: 줄 배경 없음, `py-2`, 표지 44×44 모서리 8(없으면 FIXED_BLACK 칸에 `whiteLogo.svg` 28), 제목 굵게 14 TEXT `numberOfLines={1}`, 가수 12 TEXT_MUTED `numberOfLines={1}`, 번호 알약 글자 11 굵게 ACCENT / 배경 ACCENT_SOFT / 모서리 10 / `px-2 py-0.5`. 제목·가수 칸은 `flex-1 min-w-0`.

- [ ] **Step 1: 실패하는 테스트** — `__tests__/SongRow.test.tsx` (svg `whiteLogo.svg`는 testID `logo` 가짜로):
  - `it('shows title, artist, number and rank')`: `<SongRow songNumber={14684} songName="가시" singerName="버즈" rank={1} />` → 글자 `'가시'`, `'버즈'`, `'14684'`, `'1'`이 있다.
  - `it('falls back to the logo when album is empty or missing')`: `album=""`와 `album` 생략 둘 다 `findAllByProps({testID:'logo'})` 길이 1, `Image` 없음.
  - `it('uses the album image when given')`: `album="https://cdnimg.melon.co.kr/x.jpg"` → `Image`의 `source.uri`가 그 값.
  - `it('keeps long text on one line')`: 제목·가수 글자의 `numberOfLines`가 1.
  - `it('renders trailing and calls onPress')`: `trailing={<View testID="star"/>}` 있음; 줄 `TouchableOpacity`의 `onPress` 호출 시 mock 1회.
  - `it('shows MR, LIVE, NEW tags only when set')`.
- [ ] **Step 2:** `npx jest __tests__/SongRow.test.tsx` → FAIL(모듈 없음).
- [ ] **Step 3:** 색 추가, `SongRow` 구현.
- [ ] **Step 4:** `npx jest __tests__/SongRow.test.tsx __tests__/theme.test.ts` → PASS(테마 테스트는 두 팔레트 이름이 같은지·#RRGGBB인지 본다).
- [ ] **Step 5:** 커밋 `feat: SongRow, one song row for every list`.

### Task 2: 줄 컴포넌트를 `SongRow`로

**Files (모두 Modify, props 시그니처 유지):** `src/components/item/` 의 `SongItem.tsx`, `SearchSongItem.tsx`, `SearchSongV2Item.tsx`, `KeepSongV2Item.tsx`, `KeepAdditionSongItem.tsx`, `PostSearchSongItem.tsx`, `PostInSongItem.tsx`, `SearchKeepItem.tsx`, `SonglistEditItem.tsx`, `HotTrendingItem.tsx`
- Test: `__tests__/songRowItems.test.tsx`

**Interfaces:**
- Consumes: Task 1 `SongRow`.
- Produces: 없음(바깥 props 그대로).

규칙:
- 각 파일의 표지·태그·제목·번호·가수 마크업을 `SongRow` 하나로 바꾼다. 줄 누르기 핸들러는 지금 줄 누르기 핸들러를 `onPress`로.
- 지금 있던 오른쪽 요소(보관 별, 지우기, 원형 선택 버튼)는 `trailing`으로 그대로 옮긴다(핸들러·아이콘 동일).
- `SongItem`의 `isShowInfo`가 참이면 `info={`★ ${keepCount ?? 0} · 댓글 ${commentCount ?? 0}`}`.
- `SongItem`의 `isRecentlyUpdated`(NOW 표시)는 `isNew`로 넘긴다.
- 표지 누르면 멜론 창이 뜨던 동작(`CustomModal`)은 줄에서 뺀다(곡 상세의 "멜론에서 듣기"가 대신한다). 그 때문에 쓰지 않게 된 state·import는 지운다.
- `HotTrendingItem`: `rank={ranking}`, `isNew={isNew}`. `rankingChange` prop과 `isScrollingHome` prop은 남기되 쓰지 않는다(Task 3·4에서 호출부를 정리). 순위 변동 아이콘 import 제거.

- [ ] **Step 1: 실패하는 테스트** — `__tests__/songRowItems.test.tsx`:
  - `KeepSongV2Item`을 그리면 `SongRow`가 1개 있고 `songNumber`가 넘어간다(`root.findByType(SongRow).props.songNumber`).
  - `SongItem` `isShowKeepIcon isKeep={false}` → `SongRow`의 `trailing`이 있고, 누르면 `onKeepAddPress`가 그 `songId`로 1회 불린다.
  - `SongItem` `isShowInfo keepCount={3} commentCount={2}` → `SongRow.props.info === '★ 3 · 댓글 2'`.
  - `HotTrendingItem` `ranking={4}` → `SongRow.props.rank === 4`.
- [ ] **Step 2:** 실행 → FAIL.
- [ ] **Step 3:** 10개 파일 수정.
- [ ] **Step 4:** `npx jest` 전체, `npx tsc --noEmit` → PASS.
- [ ] **Step 5:** 커밋 `refactor: every song list draws SongRow`.

### Task 3: 홈 머리줄·검색창·장르 칩·섹션 머리

**Files:**
- Create: `src/components/module/SectionHeader.tsx`, `src/components/module/HomeSearchBar.tsx`
- Modify: `src/screens/home/HomeScreen.tsx`(머리줄 로고 → 글자 로고, 검색창 추가, 비회원 배너 삭제. 스크롤 막기 `touchableRef`는 Task 4에서 지운다), `src/components/list/Taglist.tsx`(글자 칩, 접힘 8개, "전체 보기"/"접기"), `src/components/module/LatestCommentModule.tsx`(SURFACE 한 줄 띠, 모서리 12), `NewSongModule.tsx`·`RecentKeepModule.tsx`·`RecentCommentSongModule.tsx`·`TaglistModule.tsx`(머리줄을 `SectionHeader`로)
- Test: `__tests__/homeParts.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  type SectionHeaderProps = {title: string; right?: React.ReactNode; actionLabel?: string; onPressAction?: () => void};
  export const SectionHeader; // 제목 굵게 16 TEXT; actionLabel은 12 TEXT_MUTED 버튼; right는 그 자리에 임의 요소
  type HomeSearchBarProps = {onPress: () => void};
  export const HomeSearchBar; // 한 덩어리 전체가 누르는 곳(onPress). 위: 인사 줄, 아래: 검색창
  // 인사 줄: 높이 38, 아래 정렬, 왼쪽 "오늘은 뭐 부를까?"(굵게 16 TEXT, 아래 여백 8), 오른쪽 `singsongsangsong.svg`(SplashScreen이 쓰는 그림) 높이 58·폭 119, marginBottom -22
  // 검색창: 인사 줄 뒤에 그려 그림 아래쪽을 가린다. SURFACE, 모서리 12, px-3.5 py-2.5, 돋보기(TEXT_MUTED 16) + "노래 제목 / 가수 / 노래방 번호"
  ```
- HomeScreen의 검색창 `onPress`: `navigation.navigate(mainTabNavigations.SEARCH, {screen: searchStackNavigations.SEARCH_FOCUSED})` (지금 `SearchScreen.tsx:47`이 넘기는 params가 있으면 똑같이).
- 글자 로고: `<CustomText>`두 개 "싱송"(ACCENT) "생송"(SECONDARY), 굵게 20. 지금 로고 svg import 제거.
- `Taglist`: props 그대로. 칩 4열 사이 8, SURFACE, 모서리 10, 글자 12 중간 굵기 가운데, `py-2.5`. 접힘 `tags.slice(0, 8)`. 태그가 8개 이하면 버튼 없음. 아이콘 import·회전 애니메이션 제거. "장르별 노래" 머리는 `SectionHeader`(`actionLabel`이 펼침 상태에 따라 "전체 보기"/"접기").

- [ ] **Step 1: 실패하는 테스트** — `__tests__/homeParts.test.tsx`:
  - `Taglist` 태그 12개 → 칩 글자 8개, "전체 보기" 누르면 12개 + "접기".
  - `Taglist` 태그 5개 → 칩 5개, "전체 보기" 없음.
  - 칩 누르면 `handleOnTagButton('발라드송')`.
  - `HomeSearchBar` 검색창 문구 `'노래 제목 / 가수 / 노래방 번호'`를 누르면 `onPress` 1회, 인사 `'오늘은 뭐 부를까?'`를 눌러도 `onPress` 1회.
  - `SectionHeader` `actionLabel="전체 보기"` 누르면 `onPressAction` 1회; `actionLabel` 없으면 버튼 없음.
- [ ] **Step 2:** 실행 → FAIL.
- [ ] **Step 3:** 구현.
- [ ] **Step 4:** `npx jest`, `npx tsc --noEmit` → PASS.
- [ ] **Step 5:** 커밋 `feat: home header, search bar, text genre chips, section headers`.

### Task 4: HOT TRENDING 세로 10곡

**Files:**
- Create: `src/utils/chart.ts`
- Modify: `src/components/list/HotTrendingV2.tsx`(옆 넘기기 → 세로 목록, 나이 탭 작은 글자 탭), `src/components/module/HotTrendingModule.tsx`(머리줄 `SectionHeader` + `right`에 시각·성별 알약, 부제 문구 제거), `HomeScreen.tsx`의 스크롤 막기(`disableButton`/`enableButton`/`touchableRef`와 ScrollView의 해당 핸들러) 삭제, `HotTrendingModule`→`HotTrendingV2`→`HotTrendingItem`의 `isScrollingHome`·`rankingChange` prop 삭제
- Test: `__tests__/chart.test.ts`

**Interfaces:**
- Produces: `export function firstSongs(pages: ChartSong[][], n: number): ChartSong[]` — 페이지를 이어 붙여 `songId !== 0`인 곡만 앞에서 n개.
- 나이 탭: 값·라벨 그대로(`['ALL','10','20','30','40+']`, 전체/10대/20대/30대/40대 이상), 글자 13, 고른 것 ACCENT 굵게 + 아래 2px ACCENT 줄, 나머지 TEXT_MUTED.
- 목록: `firstSongs(selectedPages, 10)`을 `HotTrendingItem`(Task 2에서 `SongRow`)로 세로로. 0곡이면 지금 빈 문구(`EmptyState`) 그대로. 홈 ScrollView 안이므로 FlatList 대신 `map`.

- [ ] **Step 1: 실패하는 테스트** — `__tests__/chart.test.ts`:
  - 5곡씩 3페이지 → `firstSongs(p, 10)` 길이 10, 순서 유지(랭킹 1..10).
  - 빈 칸(`songId: 0`) 섞인 페이지 → 빈 칸 제외.
  - 전부 빈 칸 → `[]`. 7곡뿐 → 7.
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** `npx jest`, `npx tsc --noEmit` PASS.
- [ ] **Step 5:** 커밋 `feat: HOT TRENDING as a vertical top 10`.

### Task 5: 곡 상세 배치

**Files:**
- Create: `src/utils/review.ts`
- Modify: `src/components/module/songDetail/SongInfo2.tsx`, `SongReview.tsx`, `SongComment.tsx`, `SongRelated.tsx`, `src/screens/song/SongScreen.tsx`(SongComment에 `songId` 넘김)
- Test: `__tests__/review.test.ts`, `__tests__/songComment.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  type ReviewSummary = {total: number; label: '쉬워요' | '어려워요' | null; percent: number};
  export function reviewSummary(reviews: SongInfoReview[]): ReviewSummary;
  // total = count 합. total 0 → {0, null, 0}. easy = id 1 count, hard = id 2 count.
  // easy > hard → 쉬워요, 아니면 어려워요(지금 SongReview 규칙). percent = round(해당 count / total * 100).
  ```
  `SongComment` props: `{songId: number; handleOnPressComment: () => void}`.
- `SongInfo2` 배치(스펙 곡 상세 2–5): 표지 150 가운데 모서리 14(영상 있으면 영상); 제목 굵게 20(MR·LIVE `CommonTag` 앞); 번호 알약(ACCENT/ACCENT_SOFT) + 가수; 정보 줄 12 TEXT_MUTED `★ 보관 {keepCount} · 댓글 {commentCount} · 최고 음역대 {octave ?? '없음'}`, "댓글 N"은 누르면 `handleOnPressComment` **한 번**; 버튼 한 줄: 주 버튼 담기 전 "보관함에 담기"(ACCENT 배경, ON_ACCENT 굵게 13) / 담긴 뒤 "보관함에서 빼기"(SURFACE, TEXT), 오른쪽 "멜론에서 듣기"(SURFACE) — 모서리 12, `py-2.5`, `flex-1`; 그 아래 가운데 "TJ 노래방 영상" 12 TEXT_MUTED 밑줄 없음(지금 TJ 동작). 오른쪽 별 버튼 삭제(보관 동작은 주 버튼이 같은 `handleOnPressKeep`).
- `SongReview`: SURFACE 카드 모서리 14 `p-3`; 윗줄 "부르기 난이도 · {total}명 참여" 12 TEXT_MUTED + 오른쪽 `label ? `${label} ${percent}%` : '아직 없어요'` SECONDARY 굵게 13; 아랫줄 오른쪽 "쉬워요"·"어려워요" 작은 토글(모서리 10, `px-3 py-1.5`, 고른 것 ACCENT 배경 ON_ACCENT 글자, 아니면 BG 배경 TEXT). 토글 동작·API 호출 그대로. `LikeButton` 사용 중단.
- `SongComment`: 머리 `SectionHeader title={`댓글 ${commentCount}`}`. `commentCount === 0` → `EmptyState message="첫 댓글을 남겨 보세요" size={64}`. 아니면 `getComment(String(songId))`의 `data` 앞 3개를 한 줄씩(닉네임 12 TEXT_MUTED, 내용 13 TEXT `numberOfLines={1}`) + "댓글 모두 보기" 12 ACCENT. 요청 실패면 목록 없이 "댓글 모두 보기"만. 블록 전체 누르면 `handleOnPressComment`. react-query 키 `['songCommentsPreview', songId]`, `enabled: commentCount > 0`.
- `SongRelated`: 머리 "다른 노래는 어떻송"을 `SectionHeader`로(목록은 Task 2에서 이미 `SongRow`).

- [ ] **Step 1: 실패하는 테스트**
  - `__tests__/review.test.ts`: `[]`→`{total:0,label:null,percent:0}`; easy 3 hard 1 → `{4,'쉬워요',75}`; easy 1 hard 1 → `{2,'어려워요',50}`; easy 0 hard 2 → `{2,'어려워요',100}`.
  - `__tests__/songComment.test.tsx`(`getComment`를 jest.mock, `useCommentStore`는 `setState`로 commentCount 지정, react-query `QueryClientProvider`로 감싸기, svg mock):
    - count 0 → `EmptyState` 문구 '첫 댓글을 남겨 보세요', `getComment` 호출 0회.
    - count 5, 응답 4개 → 내용 글자 3개만, '댓글 모두 보기' 있음.
    - count 5, 응답 실패(reject) → 죽지 않고 '댓글 모두 보기' 있음.
    - 블록 누르면 `handleOnPressComment` 1회.
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** `npx jest`, `npx tsc --noEmit` PASS.
- [ ] **Step 5:** 커밋 `feat: song detail in the A layout (buttons, difficulty card, comment preview)`.
