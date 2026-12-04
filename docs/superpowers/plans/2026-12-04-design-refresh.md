# 디자인 다듬기와 다크·라이트 모드 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 앱에 다크(기본)·라이트 모드를 넣고, 전체 화면을 A 방향(깔끔한 미니멀, 캐릭터는 빈 화면·로그인·시작 화면에만)으로 다듬는다.

**Architecture:** `designatedColor`를 "지금 모드의 팔레트 값이 들어 있는 객체"로 바꾼다(모드를 바꾸면 값을 덮어쓴다). 531곳의 `designatedColor.이름` 호출은 그대로 두고, 팔레트 두 벌에 같은 이름을 준다. 모드는 zustand 저장소 하나와 AsyncStorage 키 하나에 두고, 바뀌면 `App`의 가장 바깥 요소에 건 `key`로 화면 전체를 다시 올린다.

**Tech Stack:** React Native 0.88.1, React 19, twrnc, zustand 5, AsyncStorage, react-native-svg(+transformer), jest. 새 의존성 없음.

**Spec:** `docs/superpowers/specs/2026-12-04-design-refresh-design.md`

## Global Constraints

- 모드는 `dark`·`light` 두 가지뿐, 기본 `dark`. AsyncStorage 키 `THEME_MODE`. "자동" 모드 없음.
- 팔레트 기준값(화면을 보고 조정 가능, 단 대비 테스트는 통과해야 한다):

| 이름 | 뜻 | 다크 | 라이트 |
|---|---|---|---|
| `BG` | 배경 | `#0E0F12` | `#FFFFFF` |
| `SURFACE` | 한 단계 올린 면 | `#17191E` | `#F2F4F7` |
| `LINE` | 구분선 | `#22252C` | `#E3E7ED` |
| `TEXT` | 글자 | `#F2F4F7` | `#14171C` |
| `TEXT_MUTED` | 흐린 글자 | `#8B93A1` | `#5F6875` |
| `ACCENT` | 강조(싱송 파랑) | `#2BB3E0` | `#0B86B3`(대비 미달이면 더 어둡게) |
| `ON_ACCENT` | 강조 위 글자 | `#06222C` | `#FFFFFF` |
| `SECONDARY` | 보조(생송 노랑) | `#FFC533` | `#B78600` |
| `FIXED_WHITE` / `FIXED_BLACK` | 모드와 무관한 흰색·검정(카카오 버튼 글자, 사진 위 글자, 반투명 가림막) | `#FFFFFF` / `#000000` | 같음 |

- 대비: `TEXT`·`TEXT_MUTED`·`ACCENT`를 `BG`와 `SURFACE` 위에 놓았을 때, `ON_ACCENT`를 `ACCENT` 위에 놓았을 때 4.5:1 이상(두 모드 모두).
- 기존 이름은 지우지 않고 두 팔레트에 같은 이름으로 둔다. 보라(`VIOLET`~`VIOLET4`, `PURPLE`)는 `ACCENT` 계열 값이 된다. `KAKAO_YELLOW`, `TJORANGE`, `GREEN`(멜론), `RED`, `RED2`는 두 모드에서 같은 값. `randomColor`는 건드리지 않는다.
- A 방향: 색 블록·굵은 테두리·그림자 없음. 면은 `BG`와 `SURFACE` 둘뿐. 강조색은 "지금 누를 것"과 순위·곡 번호에만. 모서리 카드 14 / 작은 것 10 / 그림 8. 캐릭터 높이 70~90pt, 빈 화면·로그인·시작 화면에만. 홈 위 큰 카드 없음.
- 하지 않는 것: 새 기능, 화면 추가·삭제, 메뉴 구조 변경, 문구 대량 변경, 새 캐릭터 그림, 글꼴 추가, iOS 작업, 곡 줄 컴포넌트 합치기, 버전 번호·출시 문구 변경, 새 의존성.
- 기존 기능과 동작은 그대로다. `npx jest`와 `npx tsc --noEmit`가 통과해야 한다.
- 공개 레포다: `.env*`, 키, 비밀번호, 로컬 경로, 사용자 이름을 코드·문서·커밋에 넣지 않는다.
- 화면을 바꾸는 작업은 에뮬레이터(API 36, 로컬 백엔드)에서 두 모드로 실제로 열어 본 뒤에만 끝났다고 한다.

## Review Focus

1. 저장된 `THEME_MODE` 값이 이상하거나(`"blue"`, 빈 값) AsyncStorage 읽기가 실패해도 앱은 다크로 뜬다 → Task 1 테스트.
2. 저장된 모드를 읽기 전에는 화면을 그리지 않는다(다크로 번쩍였다가 라이트로 바뀌지 않는다) → Task 1 테스트(`ready`).
3. 딥링크로 연 앱에서 모드를 바꿔도 그 링크가 다시 열리지 않는다 → Task 1 테스트(`initialUrlOnce`).
4. 색을 직접 적은 글자(`text-white`, `'#fff'`)가 라이트 배경에서 사라지지 않는다 → Task 2의 grep 기준과 화면 확인.
5. 내비게이션 밖에 그려지는 것(토스트, 확인 창, 점 세 개 메뉴, 로딩 가림막)도 모드를 따른다 → Task 2 화면 확인표.

---

### Task 1: 테마 바탕 — 팔레트 두 벌, 저장·적용, 설정 항목

**Files:**
- Modify: `src/constants/colors.ts`, `App.tsx`, `src/screens/home/SettingScreen.tsx`, `src/components/button/ToggleButton.tsx`, `src/components/button/CircleButton.tsx`
- Create: `src/store/useThemeStore.ts`, `__tests__/theme.test.ts`

**Interfaces — Produces:**

```ts
// src/constants/colors.ts
export type ThemeMode = 'dark' | 'light';
export type Palette = Record<ColorName, string>;      // ColorName = 기존 이름 전부 + 위 표의 새 이름
export const palettes: Record<ThemeMode, Palette>;    // 두 벌의 키가 완전히 같다
export const designatedColor: Palette;                // 처음에는 palettes.dark의 복사본
export function applyThemeMode(mode: ThemeMode): void; // Object.assign(designatedColor, palettes[mode])
export function contrast(a: string, b: string): number; // WCAG 대비(#RRGGBB 둘)

// src/store/useThemeStore.ts
export const THEME_MODE = 'THEME_MODE';
type ThemeState = {
  mode: ThemeMode;
  ready: boolean;                       // init이 끝났는가
  init: () => Promise<void>;            // AsyncStorage에서 읽어 적용. 값이 'light'일 때만 light, 그 밖·실패는 dark. 끝나면 ready=true
  setMode: (mode: ThemeMode) => Promise<void>; // applyThemeMode → 상태 변경 → 저장(저장 실패는 삼키고 console.warn)
};
export const useThemeStore: UseBoundStore<StoreApi<ThemeState>>;

// App.tsx (테스트할 수 있게 export)
export function initialUrlOnce(): () => Promise<string | null>;
// 돌려준 함수는 첫 호출에서만 Linking.getInitialURL()의 결과를, 그 뒤로는 null을 준다.
```

기존 이름을 새 팔레트에 붙이는 출발점(화면을 보며 조정):

| 기존 이름 | 붙일 뜻 |
|---|---|
| `BACKGROUND`, `BACKGROUND_BLACK`, `GRAY`, `BLACK`, `APPLE_BLACK` | `BG` |
| `BACKGROUND_GRAY`, `HOT_TRENDING_COLOR` | `SURFACE` |
| `GRAY5` | `LINE` |
| `GRAY4` | 다크 `#3A3F49` / 라이트 `#C9CFD8` (비활성·굵은 선) |
| `GRAY1`, `GRAY2`, `GRAY3`, `DARK_GRAY`, `BEIGE`, `KEEP_EMPTY` | `TEXT_MUTED` |
| `WHITE`, `TEXT_WHITE`, `LIGHT_GRAY`, `GRAY_E5` | `TEXT` |
| `VIOLET`, `VIOLET2`, `VIOLET3`, `VIOLET4`, `PURPLE`, `LIGHT_BLUE`, `MINT` | `ACCENT` |
| `KEEP_FILLED`, `YELLOW` | `SECONDARY` |
| `PINK`, `PINK2`, `PINK0`, `INDI_PINK`, `ORANGE` | 쓰이는 자리를 보고 `ACCENT`·`SECONDARY`·`TEXT_MUTED` 중 하나 |

`App.tsx`:
- 처음에 `useThemeStore.getState().init()`을 한 번 부른다. `ready`가 false면 `<View style={{flex: 1, backgroundColor: palettes.dark.BG}} />`만 그린다.
- `ready`가 true면 지금의 트리를 그리되, `GestureHandlerRootView` 바로 안쪽 가장 바깥 요소(`SafeAreaProvider`)에 `key={mode}`를 건다. 토스트와 `SafeAreaView`가 그 안에 있어야 한다.
- `<StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} />`.
- `linking`에 `getInitialURL: initialUrlOnce()로 만든 함수`(컴포넌트가 다시 올라가도 같은 함수여야 하므로 모듈 최상단이나 ref에 둔다).
- `FallBackComponent`의 `bg-black`·`#0000ff`는 `designatedColor.BG`·`designatedColor.ACCENT`로.
- `App` 자신의 효과(알림 리스너 등)는 다시 올라가지 않아야 한다 — `key`는 `App`이 그리는 자식에 건다.

`SettingScreen.tsx`: 기존 줄들과 같은 모양으로 "화면 모드" 한 줄을 더한다. 오른쪽에 `다크` / `라이트` 두 선택지, 지금 모드는 `ACCENT` 색. 누르면 `setMode`. (다시 그려져 홈으로 돌아가는 것은 의도된 동작이다.)

`ToggleButton.tsx`, `CircleButton.tsx`: 모듈 최상단 `StyleSheet.create`에서 색을 읽는 부분만 그리는 시점에 읽도록 옮긴다.

- [ ] **Step 1: 실패하는 테스트를 쓴다** (`__tests__/theme.test.ts`). AsyncStorage는 이 레포의 기존 테스트가 쓰는 방식으로 가짜를 둔다.

```ts
test('두 팔레트의 이름이 같다', () => {
  expect(Object.keys(palettes.light).sort()).toEqual(Object.keys(palettes.dark).sort());
});
test('모든 값이 #RRGGBB다', () => { /* 두 팔레트의 모든 값이 /^#[0-9A-Fa-f]{6}$/ */ });
test.each(['dark', 'light'] as const)('%s 대비 4.5 이상', mode => {
  const p = palettes[mode];
  for (const fg of [p.TEXT, p.TEXT_MUTED, p.ACCENT]) {
    for (const bg of [p.BG, p.SURFACE]) expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  }
  expect(contrast(p.ON_ACCENT, p.ACCENT)).toBeGreaterThanOrEqual(4.5);
});
test('contrast 기준값', () => {
  expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
  expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 1);
});
test('applyThemeMode가 designatedColor 값을 바꾼다', () => {
  applyThemeMode('light'); expect(designatedColor.BG).toBe(palettes.light.BG);
  applyThemeMode('dark');  expect(designatedColor.BG).toBe(palettes.dark.BG);
});
test('고정 색은 모드와 무관하다', () => {
  for (const k of ['KAKAO_YELLOW', 'TJORANGE', 'GREEN', 'RED', 'RED2', 'FIXED_WHITE', 'FIXED_BLACK'] as const)
    expect(palettes.light[k]).toBe(palettes.dark[k]);
});
test('init: 저장 값이 light면 light, ready가 true', async () => { /* getItem → 'light' */ });
test.each([null, '', 'blue'])('init: 저장 값 %p는 dark', async v => { /* mode dark, ready true */ });
test('init: 읽기가 실패해도 dark로 ready', async () => { /* getItem이 reject */ });
test('setMode: 값 적용·상태·저장', async () => {
  // setMode('light') → designatedColor.BG === palettes.light.BG, getState().mode === 'light',
  // setItem이 ('THEME_MODE', 'light')로 불렸다
});
test('setMode: 저장이 실패해도 모드는 바뀐다', async () => { /* setItem reject → mode light, 예외 없음 */ });
test('initialUrlOnce: 첫 번째만 링크를 준다', async () => {
  // Linking.getInitialURL을 'singsongsangsong://song/1'로 가짜 → 첫 호출 그 값, 둘째 호출 null,
  // Linking.getInitialURL은 한 번만 불렸다
});
```

- [ ] **Step 2: 실패 확인.** Run: `npx jest __tests__/theme.test.ts` → `palettes`가 없어 FAIL.
- [ ] **Step 3: `colors.ts`를 위 Interfaces대로 바꾼다.** 대비 테스트가 떨어지는 값은 같은 색상 계열 안에서 조정한다.
- [ ] **Step 4: `useThemeStore.ts`, `App.tsx`, `SettingScreen.tsx`, 두 버튼 파일을 고친다.**
- [ ] **Step 5: 통과 확인.** Run: `npx jest && npx tsc --noEmit` → 전부 통과, 타입 오류 0. (`designatedColor`의 타입이 글자 그대로의 값에서 `string`으로 바뀌어 생기는 타입 오류는 쓰는 쪽을 고친다.)
- [ ] **Step 6: 에뮬레이터 확인.** 작업 지시의 실행 방법으로 앱을 띄워: 다크로 뜬다 → 설정에서 라이트로 바꾸면 홈으로 돌아가며 배경·글자가 바뀐다 → 앱을 죽였다 켜도 라이트다 → 다시 다크로. 다크·라이트 홈과 설정 화면 캡처 4장을 보고서에 경로로 남긴다. (이 단계에서 라이트 모드에 안 보이는 글자가 남아 있는 것은 정상이다 — Task 2가 고친다.)
- [ ] **Step 7: 커밋.** `git commit -m "feat: dark/light theme foundation with setting toggle"`

---

### Task 2: 라이트 모드 점검 — 직접 적은 색과 안 보이는 아이콘

**Files:**
- Modify: `src/**/*.tsx`와 `App.tsx` 가운데 색을 직접 적은 곳(약 178곳: `text-white`, `bg-black`, `'#FFFFFF'`, `bg-[#…]` 등), 한 모드에서 안 보이는 단색 SVG(`src/assets/svg/*.svg`)와 그 쓰는 곳
- Create: `docs/superpowers/2026-12-04-design-check.md`

**Interfaces:**
- Consumes (Task 1): `designatedColor`의 새 이름(`BG`, `SURFACE`, `LINE`, `TEXT`, `TEXT_MUTED`, `ACCENT`, `ON_ACCENT`, `SECONDARY`, `FIXED_WHITE`, `FIXED_BLACK`), 설정의 "화면 모드".
- Produces: 확인표 `docs/superpowers/2026-12-04-design-check.md` — 화면 × (다크, 라이트) 표. Task 3·4가 같은 표에 줄을 채운다.

규칙:
- 컴포넌트 코드에 직접 적은 색은 뜻에 맞는 `designatedColor` 이름으로 바꾼다. 배경 위 글자 → `TEXT`/`TEXT_MUTED`, 화면 배경 → `BG`, 카드·입력창 → `SURFACE`, 선 → `LINE`.
- 한 이름이 두 뜻으로 쓰인 곳을 가른다: 색 버튼(카카오 노랑, `ACCENT` 채움, 빨강) 위 글자·아이콘은 `FIXED_BLACK`/`FIXED_WHITE`/`ON_ACCENT`, 반투명 가림막(`bg-black bg-opacity-50`)은 `FIXED_BLACK` 그대로, 사진 위 글자는 `FIXED_WHITE`.
- 주석 처리된 코드는 고치지 않는다.
- 단색 아이콘은 **어느 한 모드에서 안 보이는 것만** 고친다: SVG의 `fill`/`stroke`를 `currentColor`로 바꾸고 쓰는 곳에서 `color={designatedColor.…}`를 준다. 여러 색 그림(장르 아이콘, 로고, 캐릭터)은 두 모드에서 보이면 그대로 둔다.
- 입력창의 글자·안내 글자·커서 색, 탭 바, 스택 헤더, 토스트, 확인 창, 점 세 개 메뉴, 로딩 가림막도 대상이다.
- 모양(여백·크기·배치)은 이 작업에서 바꾸지 않는다. 색만.

- [ ] **Step 1: 고칠 곳 목록을 뽑는다.** Run:
  `grep -rnE "'#[0-9A-Fa-f]{3,8}'|\"#[0-9A-Fa-f]{3,8}\"|(bg|text|border)-\[#|\b(bg|text|border)-(black|white)\b" src App.tsx --include='*.tsx' | grep -v '^\S*:[0-9]*:\s*//'`
  결과 수를 보고서에 적는다.
- [ ] **Step 2: 위 규칙대로 고친다.** 끝난 뒤 같은 grep에 남는 줄은 전부 "의도적으로 고정"(`FIXED_*`로 못 바꾸는 서드파티 prop 등)이어야 하고, 남은 줄마다 이유를 보고서에 적는다.
- [ ] **Step 3: `npx jest && npx tsc --noEmit`** → 통과.
- [ ] **Step 4: 에뮬레이터에서 화면마다 두 모드로 연다.** 대상: 로그인, 홈, 검색(결과 있음·없음·최근 검색), 곡 상세, 댓글·답글, 보관함(빈·찬·편집), 곡 추가, 게시판(빈·찬), 글 상세와 점 세 개 메뉴, 글쓰기, 신고 화면, 장르 목록(빈·찬), 신곡 목록, 설정, 닉네임 변경, 차단 목록, 토스트, 확인 창(탈퇴 확인 창을 열었다 취소). 안 보이거나 어색한 글자·아이콘·선을 고치고 다시 연다.
- [ ] **Step 5: 확인표를 쓴다.** `docs/superpowers/2026-12-04-design-check.md`: 화면마다 다크/라이트 칸에 "확인함" 또는 "못 봄(이유)". 고친 두-뜻 색과 아이콘 목록. 캡처 파일은 레포에 넣지 않는다(보고서에 경로만).
- [ ] **Step 6: 커밋.** `git commit -m "feat: light mode — replace hard-coded colors, fix icons that vanish"`

---

### Task 3: A 방향 — 공통 컴포넌트

**Files:**
- Create: `src/components/message/EmptyState.tsx`(싱송이·생송이 + 안내 문구), `__tests__/EmptyState.test.tsx`
- Modify: 곡 줄 컴포넌트들(`src/components/item/`·`card/`·`list/`의 `SongItem`, `SongCard`, `NewSongCard`, `SearchSongItem`, `HotTrendingItem` 등 실제로 쓰이는 것), 구역 제목이 있는 모듈들(`src/components/module/`), 버튼들(`src/components/button/`), 태그(`src/components/tag/`), 빈 화면 안내가 있는 곳(아래 목록), `src/components/index.ts`

**Interfaces — Produces:**

```tsx
// src/components/message/EmptyState.tsx
type EmptyStateProps = {
  message: string;
  character?: 'singsong' | 'sangsong';   // 기본 'singsong'
  size?: number;                          // 캐릭터 높이, 기본 80 (70~90 사이로 쓴다)
};
export function EmptyState(props: EmptyStateProps): React.JSX.Element;
// 가운데 정렬: 캐릭터(src/assets/svg/singsong.svg 또는 sangsong.svg) → 12pt 아래 TEXT_MUTED 문구.
```

`EmptyState`로 바꿀 곳(문구는 지금 그대로): `RcdHomeScreen`(장르에 곡 없음), `BlacklistScreen`, `CommentScreen`(댓글 없음), `RecommentScreen`(답글 없음), `HotTrendingV2`(순위 없음 2곳 — 좁은 칸이면 `size` 70), `PlaygroundScreen`(게시글 없음), `KeepAdditionScreen`·`PostSongAdditionScreen`·`SearchFocusScreen`(검색 결과 없음), 보관함이 비었을 때, `AiLlmResult.screen`(추천 노래 없음). `SearchRecent`의 "최근 검색이 없습니다"는 좁은 줄이라 글자만 둔다.

모양 규칙(Global Constraints의 A 방향을 컴포넌트에 적용):
- 곡 줄: 왼쪽 그림 모서리 8, 제목 굵게 `TEXT`, 가수 `TEXT_MUTED`, 곡 번호는 오른쪽 알약(`SURFACE` 바탕, `ACCENT` 글자, 모서리 10). 줄 사이 선을 없애고 여백으로 나눈다. MR·LIVE 표시는 작은 `SURFACE` 알약.
- 구역 제목: 굵은 `TEXT` 한 줄, 오른쪽 링크는 `TEXT_MUTED`.
- 버튼: 주 버튼 `ACCENT` 채움 + `ON_ACCENT` 글자, 나머지 `SURFACE` + `TEXT`. 테두리·그림자 없음. 모서리 14(작은 버튼 10).
- 태그·알약: `SURFACE` 바탕. 고른 것만 `ACCENT`.
- 컴포넌트의 props·동작·누르는 영역은 바꾸지 않는다. 컴포넌트를 합치지 않는다.

- [ ] **Step 1: `EmptyState` 테스트를 먼저 쓴다.** 문구가 그려지는지, `character`에 따라 다른 그림이 쓰이는지(SVG는 이 레포의 jest가 다루는 방식에 맞춘다), 기본 `size`가 80인지.
- [ ] **Step 2: 실패 확인** → `EmptyState`가 없어 FAIL.
- [ ] **Step 3: `EmptyState`를 만들고 위 목록의 자리에 넣는다.**
- [ ] **Step 4: 곡 줄·구역 제목·버튼·태그를 규칙대로 고친다.**
- [ ] **Step 5: `npx jest && npx tsc --noEmit`** → 통과.
- [ ] **Step 6: 에뮬레이터에서 두 모드로 확인한다.** 홈(곡 줄·구역 제목·순위), 검색 결과, 보관함(빈·찬), 댓글(빈), 게시판(빈), 장르 목록(빈). 캐릭터가 목록 자리를 밀어내지 않는지 본다. 확인표에 줄을 더한다.
- [ ] **Step 7: 커밋.** `git commit -m "feat: A-style shared components and character empty states"`

---

### Task 4: A 방향 — 화면별 다듬기

**Files:**
- Modify: `src/screens/auth/LoginScreen.tsx`, `src/screens/splash/SplashScreen.tsx`, `src/screens/home/HomeScreen.tsx`와 홈 모듈들, `src/screens/search/*`, `src/screens/song/SongScreen.tsx`와 `src/components/module/songDetail/*`, `src/screens/keep/*`, `src/screens/playground/*`와 글·댓글 항목, `src/screens/home/SettingScreen.tsx`, `src/navigations/**`(탭 바·헤더 색과 모양), `docs/superpowers/2026-12-04-design-check.md`

**Interfaces:** Consumes Task 1의 색 이름, Task 3의 `EmptyState`와 공통 컴포넌트. 새로 만드는 인터페이스 없음.

화면별로 할 일:
- **로그인**: `singsongsangsong.svg`(둘이 같이 있는 그림)를 가운데 위에, 높이 90 안팎. 버튼은 Task 3 규칙(카카오 버튼은 카카오 노랑 + `FIXED_BLACK` 글자 그대로). 배경은 `BG`.
- **시작 화면**: `BG` 바탕에 캐릭터 또는 로고 하나. 지금 있는 것 이상으로 요소를 늘리지 않는다.
- **홈**: 구역 사이 간격을 고르게(위아래 24 안팎), 구역마다 카드로 감싸지 않는다. 큰 인사 카드를 넣지 않는다. 장르·태그 칸은 `SURFACE` 면에 모서리 14.
- **검색**: 입력창은 `SURFACE` 면, 모서리 14, 테두리 없음.
- **곡 상세**: 앨범 그림 모서리 14, 제목·가수·곡 번호 순서와 크기를 정돈, 평가·보관·멜론 버튼은 Task 3 버튼 규칙.
- **보관함·게시판·글·댓글**: 줄 사이 선 대신 여백, 글쓴이·시간은 `TEXT_MUTED`, 좋아요·댓글 수는 아이콘 + `TEXT_MUTED`.
- **설정**: 줄 높이를 고르게, 구역 사이 `LINE` 한 줄만.
- **탭 바·헤더**: 바탕 `BG`, 고른 탭 `ACCENT`, 안 고른 탭 `TEXT_MUTED`, 위쪽 선은 `LINE` 또는 없음.
- 화면의 기능·이동·문구는 바꾸지 않는다.

- [ ] **Step 1: 위 화면을 하나씩 고치고, 고칠 때마다 에뮬레이터에서 두 모드로 연다.**
- [ ] **Step 2: `npx jest && npx tsc --noEmit`** → 통과.
- [ ] **Step 3: 주요 흐름을 라이트 모드에서 한 번, 다크 모드에서 한 번 한다.** 손님 로그인 → 홈 → 검색 → 곡 상세 → 평가 → 댓글 쓰기 → 보관(+) → 보관함에서 확인 → 게시판 글 쓰기 → 글 삭제 → 앱 재실행 후 로그인 유지. 결과를 확인표에 적는다(된 것, 안 된 것, 못 해 본 것).
- [ ] **Step 4: 확인표를 마무리한다.** 스펙 "확인"의 화면 목록이 두 모드 모두 채워졌는지 본다.
- [ ] **Step 5: 커밋.** `git commit -m "feat: A-style polish for login, home, search, song, keep, playground, settings"`
