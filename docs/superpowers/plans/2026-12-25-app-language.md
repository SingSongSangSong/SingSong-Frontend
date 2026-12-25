# 앱 번역 1 (언어 고르기, 검색·곡·보관함·로그인·설정) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 앱을 한국어·영어·베트남어·태국어·인도네시아어로 바꿔 쓸 수 있게 하고, 로그인·설정·검색·곡·보관함 화면을 네 언어로 옮긴다.

**Architecture:** 한국어 문장이 열쇠인 `t()`와 언어별 표 넷. 언어는 `useThemeStore`와 같은 방식으로 저장하고, 바꾸면 `App.tsx`의 `key`로 화면을 새로 그린다. 곡의 영어 제목은 곡 id를 모아 `POST /v1/songs/names`로 받아 그릴 때만 바꾼다.

**Tech Stack:** React Native 0.88, zustand, jest, typescript(테스트에서 코드 읽기). 새 라이브러리 없음.

**Spec:** SingSong-Backend `docs/superpowers/specs/2026-12-25-foreign-users-design.md` 3절 (브랜치 `claude/kono-international-users-53df6d`)

## Global Constraints
- 한국어 화면은 한 글자도 달라지지 않는다. 이미 쓰던 사람은 폰 언어와 관계없이 한국어로 시작한다.
- 새 설치는 폰 언어(ko·en·vi·th·id), 그 밖은 영어.
- 번역이 없으면 영어, 영어도 없으면 한국어.
- 서버로 보내는 값(태그 이름, 신고 사유 `value`, 검색어), 화면 이름, 분석 이벤트 이름은 바꾸지 않는다.
- 이름을 못 받아 와도 원래 제목으로 그린다. 한국어일 때는 이름을 묻지 않는다.
- 이 PR만으로는 앱을 내보내지 않는다. 다음 계획(홈·지도·AI·놀이터·커뮤니티·알림, 코노 방 웹)까지 끝난 뒤 한 번에.

## Review Focus
1. 저장소 읽기가 실패하거나 모르는 언어 값이 저장돼 있다 → 앱이 켜지고 한국어 또는 폰 언어로 보인다.
2. 영어 이름에 `{`나 `$&`가 든 곡 → `t`의 자리 채우기가 글자를 망가뜨리지 않는다.
3. 목록이 100곡을 넘거나 이름 요청이 실패한다 → 100곡씩 나눠 묻고, 실패하면 원래 제목 그대로, 끝없이 다시 묻지 않는다.
4. 영어로 바꾼 뒤 신고 "기타"를 고른다 → 입력칸이 열리고 서버에는 전과 같은 값이 간다.
5. 서버가 앱이 모르는 새 한국어 문구를 보낸다 → 빈칸이 아니라 받은 그대로 보인다.

## Task 1: `t()`, 언어 저장, 고르는 줄
**Files:** Create `src/i18n/index.ts`, `src/i18n/{en,vi,th,id}.ts`, `src/store/useLangStore.ts`, `src/components/button/LanguageButton.tsx`. Modify `App.tsx`, `src/screens/home/SettingScreen.tsx`, `src/screens/auth/LoginScreen.tsx`. Test `__tests__/i18n.test.ts`, `__tests__/langStore.test.ts`.

**Interfaces — Produces:**
- `type Lang = 'ko'|'en'|'vi'|'th'|'id'`, `LANGS: {code: Lang; label: string}[]` (한국어, English, Tiếng Việt, ภาษาไทย, Bahasa Indonesia)
- `t(ko: string, vars?: Record<string, string|number>): string`; `msg(ko: string): string` (그대로 돌려준다. 파일을 읽을 때 정해지는 상수에 쓰고, 그릴 때 `t`로 감싼다)
- `getLang(): Lang`, `applyLang(lang: Lang): void`
- `useLangStore`: `{lang, ready, notice, init(), setLang(lang)}`, 저장 열쇠 `LANG`

- [ ] 실패하는 테스트: ko에서 `t('{n}곡 담기',{n:3})` → `3곡 담기`; en에서 `Add 3 songs`, n=1이면 `Add 1 song`(`{n|song|songs}`); 표에 없으면 영어, 그다음 한국어; 값에 `{n}`이나 `$&`가 있어도 그대로.
- [ ] 실패하는 테스트: 저장된 값이 우선; 처음이고 저장된 로그인·설정이 없으면 폰 언어(`vi-VN`→vi, `in`→id, `fr`→en); `ACCESS_TOKEN`·`REFRESH_TOKEN`·`isGuest`·`THEME_MODE` 중 하나라도 있으면 ko이고 폰 언어가 ko가 아니면 `notice`; 읽기 실패는 ko; `ready`는 늘 true가 된다.
- [ ] 구현. 폰 언어는 `Intl.DateTimeFormat().resolvedOptions().locale`. `App.tsx`: 언어가 준비될 때까지 기존 테마와 같은 빈 화면, `key={`${mode}-${lang}`}`, 앰플리튜드에 `app_language`, `notice`면 첫 화면에서 폰 언어로 한 번 토스트.
- [ ] 설정의 "언어 / Language" 줄과 로그인 화면 위쪽 단추 → 다섯 언어 목록. 통과 확인, 커밋.

## Task 2: 빠뜨린 번역을 잡는 테스트
**Files:** Create `__tests__/translations.test.ts`

- [ ] typescript로 `src`와 `App.tsx`를 읽어 다음이면 실패하게 한다: ① 한글 문장이 `t()`나 `msg()` 밖에 있다(주석, `console.*`, `LATER` 목록의 파일, `NOT_SHOWN` 목록의 값은 뺀다) ② `t`/`msg`의 문장이 네 표 중 하나에 없다 ③ `{n}` 자리가 번역과 다르다 ④ `LATER`에 있는데 남은 한글이 없다(목록이 저절로 줄어든다) ⑤ 표에 있는데 아무도 안 쓰는 문장.
- [ ] `LATER`는 다음 계획의 파일. 이번 범위의 파일이 실패하는 것을 본다.

## Task 3: 서버가 보내는 문구
**Files:** Create `src/i18n/server.ts`. Test `__tests__/i18nServer.test.ts`
**Interfaces — Produces:** `tServer(text: string): string`

- [ ] 실패하는 테스트(영어): `발라드송`→`Ballads`, `좋은 날과 비슷`→`Like 좋은 날`, `1990년대`→`1990s`, `남자 발라드`→`Male Ballad`, `발라드·이별 · 남자 노래`→각 조각이 옮겨짐, `오늘 AI 추천 5번을 다 썼어요`, 모르는 문구는 그대로, 한국어에서는 늘 그대로.
- [ ] 구현: 서버의 태그(`listTagsV4.go`), `TagLabel`, `reasons`, `genderWord`, `d1Reason`을 `msg`로 적는다.

## Task 4: 곡의 영어 제목
**Files:** Create `src/hooks/useSongName.ts`. Modify `src/api/song-api.ts`, `src/constants/api.ts`, `SongRow.tsx`와 부르는 곳, `ExploreSongRow`, `SongCard`, `NewSongCard`, `SingNowCard`, `SongInfo2`, `SungSongs`, `UnknownSongsScreen`, `SungAdditionScreen`, `OnboardingScreen`. Test `__tests__/songName.test.tsx`
**Interfaces — Produces:** `useSongName(songId: number|undefined, name: string, artist: string): {title: string; sub: string}`

- [ ] 실패하는 테스트: ko면 요청 없이 `{title: name, sub: artist}`; en이면 `Spring Day` / `봄날 (bom nal) · BTS`; 영어 제목이 없으면 발음이 첫 줄, `봄날 · BTS`가 둘째 줄; 제목이 이미 영어면 둘째 줄은 가수만; 한 번에 그린 곡들은 요청 하나, 150곡은 둘; 실패하면 원래 제목, 같은 곡을 그 자리에서 다시 묻지 않는다.
- [ ] 구현하고 모든 곡 줄에 붙인다. 유튜브 검색과 화면 이동에 넘기는 값은 원래 제목 그대로.

## Task 5: 화면 옮기기
**Files:** `src/screens/{auth,home/Setting·Blacklist·NicknameChange,search,song,keep}`, 쓰이는 `components`·`hooks`·`utils`·`navigations`·`constants`, `src/i18n/*.ts`

- [ ] 문장을 `t()`/`msg()`로 바꾼다. 값이 든 문장은 문장째. Task 2 테스트가 통과할 때까지.
- [ ] 한국어가 아닐 때: 로그인은 애플·구글·둘러보기·카카오 순서, 로고는 `SingSong`, 곡 소개 칸은 숨긴다. 신고 사유는 `label`만 옮긴다(테스트).
- [ ] 한국어 화면을 보는 기존 테스트 664개가 그대로 통과한다. 커밋.

## Task 6: 확인과 PR
- [ ] iOS 시뮬레이터와 안드로이드 에뮬레이터에서 네 언어로 화면을 열어 잘리는 글, 태국어 성조 기호, 언어 바꾸고 껐다 켜기, 폰 언어 읽기를 본다.
- [ ] 전체 테스트, `tsc`, 새 눈의 검토 한 번, PR(머지하지 않음).

## 다음 계획으로 넘기는 것
가입할 때 언어 보내기(별명·첫 보관함 이름), 푸시 언어, 이번 주 플레이리스트 영어 칸 — 서버 PR 하나로 묶는다. 권한 문구와 앱 이름, 홈의 "코노 이용법", 지도 언어도 다음 계획.
