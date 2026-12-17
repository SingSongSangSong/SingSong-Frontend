# 앱 빠른 수정(㉮) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** iOS에서 AI 검색 입력창이 키보드에 가리지 않게 하고, 홈 모듈 순서를 바꾸고, "최근 댓글 달린 노래"를 앱에서 뺀다.

**Architecture:** 입력창이 `absolute bottom-0`이고 화면에 `KeyboardAvoidingView`가 없어 iOS 키보드가 덮는다(안드로이드는 `adjustResize`). 입력 영역을 일반 흐름(flex 열 맨 끝)으로 옮기고 화면 뿌리에 `useKeyboardHeight`(iOS `keyboardWillShow/Hide` 높이, 안드로이드 0)만큼 `paddingBottom`을 준다. 헤더 높이를 몰라도 되고(스택 v7은 `useHeaderHeight`를 직접 내보내지 않음) 안드로이드 `adjustResize`와 겹치지 않는다. 같은 증상인 댓글 입력(`CommentKeyboard`) 화면 3개에도 같은 훅을 쓴다.

**Tech Stack:** React Native(twrnc), @react-navigation/stack, jest(react-test-renderer).

**Spec:** SingSong-Backend `docs/superpowers/specs/2026-12-17-testflight-feedback-design.md` "㉮ 앱 빠른 수정"

## Global Constraints

- 새 의존성 추가 없음.
- `PreferenceSheet`·`SingNowModule`·`SearchScreen`·탭 내비게이션·보관함 화면·`SongInfo2`는 건드리지 않는다(㉯·㉰ 몫).
- 서버 `v1/recent/comment` API는 그대로(앱에서만 뺀다).
- 홈 순서: 검색창 → 지금 부를 노래 → 장르 태그(`TaglistModule`) → HOT TRENDING → AI 검색(`LlmModule`) → 댓글 띠(`LatestCommentModule`) → 신곡.
- 입력창은 iOS 시뮬레이터에서 글자가 보이는 것을 눈으로 확인(스크린샷).

## Review Focus

- 안드로이드: `adjustResize`에 `KeyboardAvoidingView`가 겹쳐 두 번 밀려 올라가면 안 된다 → behavior는 iOS에서만.
- 홈 인디케이터 기기(iPhone X 이후): 키보드가 닫혔을 때 입력창이 홈 인디케이터에 겹치지 않는다(기존 `insets.bottom` 여백 유지).
- 검색 탭 쪽 AI 검색(`SEARCH_AI_LLM`) 경로도 같은 화면이므로 함께 고쳐진다.
- 검색 중 로딩 덮개(`absolute` 전체)는 그대로 덮어야 한다.
- 여러 줄 입력이 길어져도 입력창이 키보드 위에 남는다.

---

### Task 1: 홈 순서 + RecentCommentSongModule 제거

**Files:**
- Modify: `src/screens/home/HomeScreen.tsx`
- Delete: `src/components/module/RecentCommentSongModule.tsx`, export in `src/components/index.ts`
- Modify: `src/api/comment-api.ts`(`getRecentComment` 삭제), `src/constants/api.ts`(`COMMENT_RECENT`), `src/types/songs.ts`(`GetRecentCommentResponse`) — 다른 사용처가 없을 때만
- Test: `__tests__/homeOrder.test.tsx`

- [ ] Step 1: 실패 테스트 — 홈의 모듈을 이름 있는 가짜로 mock하고 렌더한 뒤 순서가 `HomeSearchBar, SingNowModule, TaglistModule, HotTrendingModule, LlmModule, LatestCommentModule, NewSongModule`와 같고 `RecentCommentSongModule`이 없는지 본다.
- [ ] Step 2: `npx jest __tests__/homeOrder.test.tsx` → FAIL(순서 다름)
- [ ] Step 3: `HomeScreen` JSX 순서 변경, `RecentCommentSongModule`·핸들러 제거, 쓰이지 않는 컴포넌트·API·상수·타입 삭제
- [ ] Step 4: jest PASS, `npx tsc --noEmit` 통과
- [ ] Step 5: 커밋

### Task 2: AI 검색 입력창 키보드

**Files:**
- Modify: `src/screens/llm/AiLlmScreen.tsx`
- (같은 증상 확인 시) `src/screens/song/CommentScreen.tsx`, `RecommentScreen.tsx`, `src/screens/playground/PostDetailScreen.tsx`

- [ ] Step 1: 시뮬레이터에서 재현 스크린샷(키보드가 입력창을 덮음)
- [ ] Step 2: `src/hooks/useKeyboardHeight.ts`(테스트 `__tests__/keyboardHeight.test.tsx`) → 뿌리 `paddingBottom: keyboardHeight || insets.bottom`(iOS), 입력 영역 `absolute` 제거(흐름 맨 끝), ScrollView `pb-40` 보정 제거
- [ ] Step 3: 시뮬레이터 스크린샷으로 글자가 키보드 위에 보이는지 확인, 키보드 닫힘 상태도 확인
- [ ] Step 4: jest·tsc 통과, 커밋
- [ ] Step 5: 안드로이드 에뮬레이터 회귀(가능하면)

### Task 3: PR

- [ ] verification-before-completion → `gh pr create --base main`, 머지 안 함
