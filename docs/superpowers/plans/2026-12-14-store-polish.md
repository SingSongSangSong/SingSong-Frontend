# 스토어 출시 전 다듬기 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 홈 실시간 띠에서 게스트·내용 없는 댓글을 빼고, 게스트 글쓰기를 막고, 멜론 버튼을 없애고, AI 결과 화면을 대화형으로 바꾼 뒤 스토어 스크린샷을 다시 찍는다.

**Architecture:** 서버(Go, gin + sqlboiler, PostgreSQL)는 `internal/handler`의 핸들러 네 곳만 고친다. 앱(React Native)은 댓글 입력 공용 컴포넌트에서 게스트를 한 번에 막는다. AI 결과 화면은 새 머리말 컴포넌트 하나로 바꾸고, 문구를 만드는 순수 함수는 따로 테스트한다.

**Tech Stack:** Go 1.26 · testify · `pkg.NewTestPG`(TEST_DATABASE_URL) / React Native 0.8x · TypeScript · jest + react-test-renderer · twrnc

**Spec:** `docs/superpowers/specs/2026-12-14-store-polish-design.md` (이 레포)

## Global Constraints

- 게스트 판별: 서버는 `member.provider == "Anonymous"`, 앱은 `GuestStore().getGuestState()`(AsyncStorage `isGuest`)로 한다.
- 게스트 쓰기 거절 응답: HTTP **403**, 메시지 `error - guest cannot write`.
- 홈 띠 내용 기준: `length(regexp_replace(comment.content, '[^가-힣A-Za-z0-9]', '', 'g')) >= 4`.
- 막는 것은 곡 댓글 `POST /api/v1/comment`, 게시글 `POST /api/v1/posts`, 게시글 댓글 `POST /api/v1/posts/comments` 세 곳뿐이다. 좋아요·신고·곡 평가는 막지 않는다.
- 게스트 안내 문구: `로그인하고 댓글 남기기`(댓글 입력 자리), `로그인하고 글쓰기`(게시판 글쓰기 버튼 자리).
- AI 말풍선 문구: `‘{query}’에 맞는 노래 {N}곡을 골랐어요.`. 서버 message가 비어 있지 않고 `검색 결과가 없습니다.`가 아니면 다음 줄에 붙인다.
- 1순위 카드 제목: `싱송이의 1순위` / `생송이의 1순위`(character 파라미터 `singsong` / `sangsong`). 목록 제목: `이런 곡도 어때요`.
- 색은 `designatedColor`의 의미 이름(BG, SURFACE, TEXT, TEXT_MUTED, ACCENT, ON_ACCENT, SECONDARY)만 쓴다.
- 서버 테스트는 `go test -p 1 ./...`로 돌린다. 병렬이면 같은 테스트 DB를 지운다.
- 머지와 운영 배포는 사용자가 "머지해"라고 했을 때만 한다.

## Review Focus

1. 내용이 NULL이거나 자모만 있는 댓글(`ㅋㅋㅋㅋㅋ`) → 띠에 안 나와야 한다. Task 1 테스트에 넣는다.
2. 결과가 0곡 → 1순위 카드가 없고 "찾지 못했어요" 문구가 나와야 한다. 크래시가 나면 안 된다. Task 5 테스트에 넣는다.
3. `query` 파라미터 없이 결과 화면에 들어옴(예전 내비게이션 상태) → 내 말풍선을 숨기고 나머지는 그대로 나와야 한다. Task 5 테스트에 넣는다.
4. 게스트 상태를 아직 읽는 중 → 입력창이 잠깐 보였다 사라지면 안 된다. 읽기 전에는 아무것도 그리지 않는다. Task 3 테스트에 넣는다.
5. 아주 긴 질문(100자 이상) → 말풍선이 줄바꿈되고 화면 밖으로 나가지 않아야 한다. Task 5에서 `numberOfLines` 제한 없이 줄바꿈되는지 렌더 테스트로 확인한다.

---

## 서버 (레포 `SingSong-Backend`, 브랜치 `claude/store-polish` ← master)

### Task 1: 홈 띠에서 게스트·내용 없는 댓글 빼기

**Files:**
- Modify: `internal/handler/comment.go` (`GetLatestComments`, 약 531행부터의 `models.Comments(...)` 조건)
- Test: `internal/handler/latestComments_pg_test.go` (새 파일)

**Interfaces:**
- Produces: 없음(응답 모양 `[]LatestCommentResponse` 그대로)

- [ ] **Step 1: 실패하는 테스트 작성** — `TestGetLatestCommentsFiltersGuestAndEmpty`
  - `db := pkg.NewTestPG(t)`. 회원 둘을 넣는다: 일반(`provider 'KAKAO'`, nickname `가수왕`), 게스트(`provider 'Anonymous'`, nickname `Anonymous`). 곡 하나를 넣는다(`song_info`에 필수 칸만).
  - 일반 회원 댓글: `노래방 필수곡이에요`, `***`, `ㅋㅋㅋㅋㅋ`, `good`, 내용 NULL. 게스트 댓글: `게스트가 쓴 긴 댓글입니다`.
  - `c, w := pkg.NewTestGinContext("GET", "/v1/comment/latest?size=10", "")`, `c.Set("memberId", 일반회원ID)`, `GetLatestComments(db)(c)`
  - assert: `w.Code == 200`, 본문에 `노래방 필수곡이에요`와 `good`이 있고 `***`, `ㅋㅋㅋㅋㅋ`, `게스트가 쓴`이 없다. data 길이는 2다.
- [ ] **Step 2: 실패 확인** — `TEST_DATABASE_URL=… go test -p 1 ./internal/handler -run TestGetLatestCommentsFiltersGuestAndEmpty` → FAIL(게스트·짧은 댓글이 포함됨)
- [ ] **Step 3: 구현** — 기존 `qm.LeftOuterJoin("member …")` 뒤에 두 조건을 더한다: `qm.Where("member.provider <> 'Anonymous'")`, `qm.Where("length(regexp_replace(comment.content, '[^가-힣A-Za-z0-9]', '', 'g')) >= 4")`
- [ ] **Step 4: 통과 확인** — 같은 명령 → PASS. 이어서 `go test -p 1 ./internal/handler` 전체 PASS
- [ ] **Step 5: 커밋** — `fix(comment): hide guest and empty comments from the home latest strip`

### Task 2: 게스트 글쓰기 403

**Files:**
- Create: `internal/handler/guest.go`
- Modify: `internal/handler/comment.go` (`CommentOnSong`, member 조회 바로 뒤), `internal/handler/post.go` (`CreatePost`: `Exists` 확인을 member `One` 조회로 바꾸고 그 뒤), `internal/handler/postComment.go` (`CommentOnPost`, member 조회 바로 뒤)
- Test: `internal/handler/guest_pg_test.go`

**Interfaces:**
- Produces: `func isGuest(m *models.Member) bool` — `m.Provider == "Anonymous"`. `func rejectGuest(c *gin.Context, m *models.Member) bool` — 게스트면 `pkg.BaseResponse(c, 403, "error - guest cannot write", nil)`를 하고 true를 돌려준다.

- [ ] **Step 1: 실패하는 테스트 작성** — `TestGuestCannotWrite`(하위 테스트 3개: song comment, post, post comment)
  - `pkg.NewTestPG(t)`에 게스트 회원과 곡 하나를 넣는다.
  - 각 핸들러를 `NewTestGinContext("POST", …, 유효한 본문)` + `c.Set("memberId", 게스트ID)`로 부른다. firebaseApp 인자는 nil이다.
  - assert: `w.Code == 403`, 본문에 `guest cannot write`가 있고, 해당 표(comment / post / post_comment) 행 수가 0이다.
  - 대조군 `TestMemberCanStillComment`: 일반 회원이 곡 댓글을 쓰면 200이고 행이 1개다.
- [ ] **Step 2: 실패 확인** — `go test -p 1 ./internal/handler -run 'TestGuestCannotWrite|TestMemberCanStillComment'` → 게스트 케이스 FAIL(200)
- [ ] **Step 3: 구현** — `guest.go`에 두 함수를 만든다. 세 핸들러는 member를 읽은 직후 `if rejectGuest(c, member) { return }` 한 줄을 넣는다.
- [ ] **Step 4: 통과 확인** — 같은 명령 PASS, `go test -p 1 ./...` 전체 PASS, `go vet ./...` 깨끗
- [ ] **Step 5: 커밋** — `feat(auth): guests cannot write song comments, posts or post comments`
- [ ] **Step 6: PR** — 백엔드 PR을 연다(본문에 안드로이드 게스트가 403 토스트를 보게 된다는 점을 적는다). 머지·배포는 "머지해" 뒤에 한다.

---

## 앱 (레포 `~/dev/singsong-ios`, 브랜치 `claude/store-polish` ← `claude/ios-release`)

### Task 3: 게스트는 댓글·글쓰기 대신 로그인 안내

**Files:**
- Create: `src/hooks/useGuestLogin.ts`
- Modify: `src/components/comment/CommentKeyboard.tsx`, `src/screens/playground/PlaygroundScreen.tsx`(글쓰기 버튼 세 곳: 107·155·178행 근처), `src/screens/home/SettingScreen.tsx`(`handleOnPressLoginButton`을 훅으로 바꾼다)
- Test: `__tests__/guestComment.test.tsx`

**Interfaces:**
- Produces: `useGuestLogin(): { isGuest: boolean | null; goLogin: () => Promise<void> }`
  - `isGuest`는 읽기 전에는 `null`이다.
  - `goLogin`은 SettingScreen에 있던 `handleOnPressLoginButton` 본문(토큰 두 개 지우기, clearMemberInfo, clearProvider, resetKeepList, `setGuestState(false)`, `CommonActions.reset` → `appStackNavigations.LOGIN`)을 그대로 옮긴 것이다. `useNavigation()`을 쓴다.

- [ ] **Step 1: 실패하는 테스트 작성** — `__tests__/guestComment.test.tsx`
  - AsyncStorage mock `isGuest = "true"` → `<CommentKeyboard onSendPress={jest.fn()} />`을 렌더하고 비동기를 기다리면 `로그인하고 댓글 남기기`가 보이고 TextInput은 없다.
  - `isGuest = "false"` → TextInput이 있고 안내 문구는 없다.
  - 읽기 전(첫 렌더 직후, await 전) → TextInput도 안내도 없다(Review Focus 4).
  - 안내를 누르면 `goLogin`이 불린다(`useGuestLogin`을 jest.mock으로 바꿔 확인).
- [ ] **Step 2: 실패 확인** — `npx jest __tests__/guestComment.test.tsx` → FAIL
- [ ] **Step 3: 구현**
  - `CommentKeyboard`: `const {isGuest, goLogin} = useGuestLogin()`. `null`이면 아무것도 그리지 않는다. true면 SURFACE 한 줄 버튼(`로그인하고 댓글 남기기`, 누르면 `goLogin`)을 그린다. false면 지금 화면 그대로 둔다.
  - `PlaygroundScreen` 글쓰기 버튼 세 곳: 게스트면 글자를 `로그인하고 글쓰기`로 바꾸고 `goLogin`을 부른다.
  - `SettingScreen`: `handleOnPressLoginButton` 대신 `goLogin`을 쓴다.
- [ ] **Step 4: 통과 확인** — `npx jest` 전체 PASS, `npx tsc --noEmit` 오류 0
- [ ] **Step 5: 커밋** — `feat(guest): ask guests to log in instead of showing comment and write inputs`

### Task 4: 멜론에서 듣기 버튼 삭제

**Files:**
- Modify: `src/components/module/songDetail/SongInfo2.tsx` (약 296–310행 두 번째 `TouchableOpacity`)

- [ ] **Step 1:** 멜론 버튼 `TouchableOpacity`를 지운다. 보관함 버튼의 `flex-1 mr-2`는 `flex-1`로 바꾼다. 이 때문에 안 쓰게 된 import(`Linking`, `showToast` 등)도 지운다. 다른 곳에서 쓰면 남긴다.
- [ ] **Step 2:** `grep -rn "멜론에서 듣기" src` → 0줄. `npx tsc --noEmit` 오류 0, `npx jest` PASS
- [ ] **Step 3: 커밋** — `refactor(song): drop the Melon listen button`

### Task 5: AI 결과 화면 A 대화형

**Files:**
- Create: `src/components/module/ai/AiResultHeader.tsx`, `src/utils/aiPickMessage.ts`
- Modify: `src/screens/llm/AiLlmResult.screen.tsx`(헤더·화살표 애니메이션을 `AiResultHeader`로 바꾼다), `src/navigations/stack/HomeStackNavigator.tsx`(314행)·`SearchStackNavigator.tsx`(96행)의 결과 화면 `headerTitle: ''` → `'AI 추천'`, `src/types/navigation.ts`(67·121행 근처 두 곳에 `query?: string`), `src/hooks/useAiLlm.ts`(`onSuccess: (tempData, sentence) => …`, navigate 두 곳에 `query: sentence`)
- Test: `__tests__/aiResultHeader.test.tsx`

**Interfaces:**
- Produces:
  - `aiPickMessage(query: string | undefined, count: number, serverMessage?: string): string[]` — 말풍선 줄 목록
    - count > 0: 첫 줄 `‘{query}’에 맞는 노래 {count}곡을 골랐어요.`(query가 없으면 `맞는 노래 {count}곡을 골랐어요.`). 서버 메시지가 trim 후 비어 있지 않고 `검색 결과가 없습니다.`가 아니면 둘째 줄로 붙인다.
    - count = 0: `맞는 노래를 찾지 못했어요.` 한 줄.
  - `AiResultHeader(props: { query?: string; songs: Song[]; message?: string; character: string; onPressSong: (song: Song) => void; onKeepAddPress: (songId: number) => void; onKeepRemovePress: (songId: number) => void })`
    - `songs`는 `aiLlmResultHandler.searchResult`(보관 상태가 갱신되는 목록)를 받는다. keep 핸들러는 `useAiLlmResult`의 `handleOnKeepAddPress/RemovePress`를 그대로 넘긴다.
    - 순서: 내 말풍선(query 있을 때만, 오른쪽, ACCENT 배경, ON_ACCENT 글자) → 캐릭터 아이콘(작게) + SURFACE 말풍선(`aiPickMessage` 줄들) → songs[0]이 있으면 1순위 카드 → songs가 2곡 이상이면 `이런 곡도 어때요` 제목
    - 1순위 카드: `{싱송이|생송이}의 1순위`(SECONDARY 색), 앨범 이미지 72×72(`song.album`, 없으면 SURFACE 상자), 제목, `가수 · 번호`, `song.reasons` 태그(기존 `SongRow`의 태그 모양을 쓴다), 오른쪽 보관 별(`SongItem`의 KeepIcon/KeepFilledIcon, `isKeep`에 따라 add/remove), 카드 누르면 `onPressSong(songs[0])`
- Consumes: `Song` 타입(`src/types/songs.ts`, `reasons?: string[]` 포함)

- [ ] **Step 1: 실패하는 테스트 작성** — `__tests__/aiResultHeader.test.tsx`
  - `aiPickMessage('비 오는 날 발라드', 20, '')` → `['‘비 오는 날 발라드’에 맞는 노래 20곡을 골랐어요.']`
  - `aiPickMessage('x', 3, '고음 자신 있음 기준으로 골랐어요')` → 길이 2이고 둘째 줄이 그 메시지
  - `aiPickMessage('x', 0, '검색 결과가 없습니다.')` → `['맞는 노래를 찾지 못했어요.']`
  - `aiPickMessage(undefined, 5)` → `['맞는 노래 5곡을 골랐어요.']`
  - 렌더: songs 3곡(첫 곡 `거리에서`, `성시경`, 16503, reasons `['발라드','비 오는 날']`), character `sangsong`, query 있음 → `생송이의 1순위`, `거리에서`, `16503`, `비 오는 날`, `이런 곡도 어때요`, query 문장이 보인다.
  - 렌더: songs `[]` → `1순위`와 `이런 곡도 어때요`가 없고 `찾지 못했어요`가 있다(Review Focus 2).
  - 렌더: songs 1곡 → 1순위 카드는 있고 `이런 곡도 어때요`는 없다. 화면은 `searchResult`가 비었을 때만 빈 화면을 그린다(1곡이면 `slice(1)`이 비어도 빈 화면 금지).
  - 렌더: query 없음 → 내 말풍선 없이 캐릭터 말풍선은 있다(Review Focus 3).
  - 렌더: 120자 query → 말풍선 Text에 `numberOfLines`가 없다(Review Focus 5).
  - 1순위 카드를 누르면 `onPressSong`이 첫 곡으로 불린다. 별을 누르면 `isKeep:false`일 때 `onKeepAddPress(첫 곡 songId)`가 불린다.
- [ ] **Step 2: 실패 확인** — `npx jest __tests__/aiResultHeader.test.tsx` → FAIL(모듈 없음)
- [ ] **Step 3: 구현** — `aiPickMessage`와 `AiResultHeader`를 만든다.
  - `AiLlmResult.screen.tsx`의 `renderHeader`를 `<AiResultHeader query={params.query} songs={params.resultSong} message={params.resultMessage} character={params.character} onPressSong={…} />`로 바꾼다. `onPressSong`은 song 필드를 풀어 `aiLlmResultHandler.handleOnSongPress(songId, songNumber, songName, singerName, album, melonLink, isMr, isLive, lyricsVideoId, …)`를 부른다(SongsList가 부르는 방식과 같게).
    - 목록 `SongsList`의 `songlistData`에는 첫 곡을 뺀 `(searchResult || []).slice(1)`을 넘긴다.
  - `Animated`, 화살표, 큰 캐릭터, `ResultMessage` 사용을 지운다. `ResultMessage` 컴포넌트 파일과 기존 테스트는 그대로 둔다.
  - 빈 결과일 때 `renderEmptyComponent`는 지금 것을 그대로 쓴다.
- [ ] **Step 4: 통과 확인** — `npx jest` 전체 PASS, `npx tsc --noEmit` 오류 0
- [ ] **Step 5: 시뮬레이터 확인** — Release 시뮬레이터 빌드(`xcodebuild … -configuration Release -sdk iphonesimulator -derivedDataPath build/dd build`) → 게스트로 AI 질문 "비 오는 날 부르기 좋은 잔잔한 발라드" → 시안 A처럼 보이는지 확인한다. 다크·라이트 모드 둘 다 본다.
- [ ] **Step 6: 커밋** — `feat(ai): conversational AI result screen with a top pick card`
- [ ] **Step 7: PR** — `claude/store-polish` → base `claude/ios-release`로 PR을 연다. 머지는 "머지해" 뒤에 한다.

---

## 마무리

### Task 6: 서버 배포 (사용자 "머지해" 뒤)

- [ ] 백엔드 PR 머지 → master 이미지 빌드 성공 확인(GitHub Actions)
- [ ] my-k8s-platform `values-singsong.yaml`의 서버 이미지 태그를 머지 sha로 바꾸는 PR → "머지해" 뒤 머지 → ArgoCD 롤아웃 → 파드 Ready
- [ ] 운영 확인: port-forward(`kubectl --server=https://100.76.147.16:6443 port-forward -n dev-avp svc/singsong 18080:80`)로 게스트 토큰을 써서 `/api/v1/comment/latest`에 `Anonymous`가 없는지, 게스트 `POST /api/v1/comment`가 403인지 본다. **게스트 회원을 새로 만들지 않도록** 기존 eval 게스트 토큰(`song-desc/eval/.guest`)을 쓴다.
- [ ] Actions가 결제 문제로 2~4초 만에 실패하면 Python-Server CLAUDE.md §3의 수동 배포 절차를 따른다.

### Task 7: 스크린샷 다시 찍기와 문서

**Files:**
- Modify: `docs/appstore/screenshots/iphone-6.9/01-home.png`, `02-ai.png`, `05-song.png`, `docs/appstore/ios-listing.md`

- [ ] Task 5 빌드와 Task 6 배포가 끝난 뒤 iPhone 17 Pro Max 시뮬레이터(한국어, 상태바 9:41)에서 홈, AI 결과, 곡 상세 "거리에서"를 다시 찍는다.
- [ ] 문구 틀(`scratchpad/shot/template.html` + `render.py`)로 그린다. 05는 유튜브 흐림에 더해 노래방 번호 배지 영역도 흐린다. 배지 위치는 원본에서 잰다.
- [ ] `sips -g pixelWidth -g pixelHeight -g hasAlpha` → 1320 / 2868 / no
- [ ] `ios-listing.md` 스크린샷 표의 02·05 설명을 고친다("멜론 버튼 없음", "번호 흐림").
- [ ] 커밋 — `docs(appstore): reshoot home, AI and song screenshots`
