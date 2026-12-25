# 온보딩 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** 처음 온 사람이 취향을 고르고 첫 곡을 담은 뒤 할 일을 골라 앱에 들어온다.
**Architecture:** 앱 스택에 `Onboarding` 화면 하나(내부 3단계, `from: 'signup' | 'home'`). 기존 API(`memberPreference`, `sing-now`, `chart`, `v1/keep`)만 쓴다.
**Spec:** docs/superpowers/specs/2026-12-25-onboarding-design.md

## Review Focus
- 추천이 비었거나 실패 → 인기차트, 그것도 실패 → "다음"으로 지나간다
- 담기 버튼 연타 → 한 번만 저장
- 안드로이드 뒤로 가기: 2단계→1단계, 3단계→홈, 홈에서 연 화면→홈
- "다른 곡 보기"를 눌러도 앞에서 고른 곡이 남는다
- 이미 담은 곡은 목록에 없다

### Task 1: 첫 곡 저장
Files: `src/utils/keepActions.ts`, `src/utils/reminder.ts`; tests `keepActions.test.ts`, `reminder.test.ts`
- [ ] 테스트: `addFirstSongs([1,2])` → `postKeep([1,2])` 한 번, `onKeepChanged(true, true)`, `keepLists` 새로고침. `onKeepChanged(true, true)`는 바로 묻지 않고 `trackReminderRoute('_Home')`에서 묻는다
- [ ] 구현 `addFirstSongs(songIds: number[]): Promise<void>`, `onKeepChanged(added: boolean, atHome = false): void`

### Task 2: 온보딩 화면
Files: create `src/screens/auth/OnboardingScreen.tsx`, `src/hooks/useFirstSongs.ts`; test `onboardingScreen.test.tsx`; `TASTE_TAGS`에서 고른 `FIRST_TAGS`는 화면 안에
- [ ] 테스트: 3단계를 끝까지, 건너뛰기, 저장 실패, 곡 없음, 연타, 뒤로 가기, `from: 'home'`
- [ ] `useFirstSongs(enabled): {songs, isLoading, isFetching, more}` — 한 쪽 6곡, 끝까지 보면 새로 받는다

### Task 3: 연결
Files: `navigations.ts`, `types/navigation.ts`, `AppStackNavigator.tsx`, `useLogin.ts`(게스트), `useTerms.ts`(새 회원)
- [ ] 테스트: 게스트와 약관 뒤 `replace('Onboarding', {from: 'signup'})`, 기존 회원은 `Main`

### Task 4: 홈 카드
Files: create `src/components/module/FirstSongsCard.tsx`, `src/hooks/useRecentKeeps.ts`; `SingNowModule.tsx`, `HomeScreen.tsx`; test `firstSongsCard.test.tsx`, `homeOrder.test.tsx`
- [ ] 테스트: 0~2곡이면 보이고 3곡·불러오는 중·실패면 안 보인다
- [ ] 쿼리 키는 `['keepLists', 'recent']` — 담고 뺄 때 이미 새로고침되는 앞자리를 쓴다

마지막: jest 전체, tsc, eslint, 리뷰 한 번, iOS·안드로이드 화면 확인, PR.
