# 1단계 기능 확인 기록 (2026-12-04)

확인한 앱: 디버그 빌드, 버전 1.6.0, 실제 서버 `singsong.sunzip.org`.
확인한 기기: 에뮬레이터 두 대(API 36).

- 일반 화면: `Pixel_9`. 게스트 세션(Task 7에서 만든 것)을 그대로 썼다.
- 폴드 화면: `Fold_Test`(Pixel 9 Pro Fold). 게스트 로그인 1번.
  `adb emu fold` / `adb emu unfold`로 접고 펴서 봤다.

화면 캡처는 `.superpowers/sdd/2026-12-04-app-revival-stage1/task-8/`에 있다(git에 안 올림).
`p-`로 시작하면 일반 화면, `f-`로 시작하면 폴드 화면이다.

## 이번에 고친 것

| 문제 | 고친 곳 | 캡처(전 → 후) |
|---|---|---|
| 화면 위가 상태 표시줄 밑으로, 아래 탭 바가 내비게이션 바 밑으로 들어감(RN 0.88 edge-to-edge) | `App.tsx` 앱 뿌리에서 안드로이드만 시스템 바 안쪽으로 둠. 모든 화면에 한 번에 적용 | `p-home-before` → `p-home-after`, `p-3btn-home` |
| 키보드가 아래 댓글·답글 입력창을 가림(edge-to-edge에서는 창이 안 줄어듦) | `App.tsx` 앱 뿌리에 키보드 피하기(안드로이드만) | `p-comment-keyboard` → `p-comment-keyboard-after`, `f-comment-keyboard-unfolded` |
| 아래에서 올라오는 메뉴(댓글·답글·정렬·성별)의 "닫기"가 내비게이션 바에 걸림 | 메뉴 4곳의 바닥에 시스템 바 여백 | `p-recomment-menu` → `p-comment-menu-after`, `p-keep-sort-sheet`, `p-3btn-gender-sheet` |
| 홈 "이달의 노래방 신곡" ⓘ를 누르면 오류, 안내 말풍선이 안 뜸 | 말풍선 라이브러리 6.1.0(새 아키텍처에서 위치 재기 고침), 상태 표시줄 높이 중복 제거 | `p-home-newsong-popover` |
| 보관함 "곡 추가"·게시판 "곡 추가" 화면이 열리자마자 죽음(무한 렌더) | zustand 5에 맞게 선택자 2곳에 `useShallow` | `p-keep-add`, `p-post-song-add` |
| 보관함·검색·게시판 스택의 기본 뒤로 화살표가 안 눌림(예: 게시글 신고 화면) | 그 화살표가 스택 자신의 navigation으로 돌아가게 함 | (캡처 없음, 눌러서 돌아오는 것 확인) |

## 기능 표

결과: 됨 / 안 됨 / 미확인 / 숨김.
"안 봄"은 그 화면에서 따로 눌러 보지 않았다는 뜻이다(같은 코드, 일반 화면에서 확인).

| 기능 | 일반 화면 | 폴드 화면 | 결과 | 메모 |
|---|---|---|---|---|
| 스플래시 | 지나감 | 지나감 | 됨 | 앱을 켜면 스플래시 뒤 로그인/홈으로 간다. 짧아서 캡처는 못 함 |
| 버전 확인(Remote Config) | 값 읽음 | 안 봄 | 됨 | 로그에 최신 1.5.8, 강제 1.5.8. 앱이 1.6.0이라 안내 없음 |
| 업데이트 안내 | - | - | 미확인 | 실제 Remote Config 값을 올려야 뜬다 |
| 카카오 로그인 | 버튼 보임 | 버튼 보임 | 미확인 | 콘솔 키 해시 등록 전, 실제 계정 필요 |
| 게스트(익명) 로그인 | 세션 유지 | 됨 | 됨 | `f-login-unfolded` → `f-home-unfolded` |
| 약관 동의·추가 정보 입력 | - | - | 미확인 | 게스트는 약관을 건너뜀. 카카오 새 회원 필요 |
| 로그아웃 | 안 봄 | 됨(게스트) | 됨 | 게스트의 "로그인하러 가기"로 토큰 지우고 로그인 화면, 다시 켜도 로그인 화면(`f-guest-to-login`). 카카오 회원 로그아웃은 미확인 |
| 탈퇴 | 확인 창까지 | 안 봄 | 미확인 | 되돌릴 수 없어 확인 창에서 "취소"(`p-withdraw-dialog`) |
| 닉네임 변경 | 됨 | 안 봄 | 됨 | 바꾼 이름이 댓글에도 보임(`p-nickname-done`) |
| 태그 목록 | 됨 | 됨 | 됨 | 12개 태그 아이콘 |
| 태그별 곡 | 빈 화면 | 안 봄 | 안 됨 | 서버가 모든 태그에 빈 목록을 줌(서버 문제 3번, `p-search-tag`) |
| 인기 차트 | 됨 | 됨 | 됨 | 나이·성별 바꾸기 포함. 오래 끌다 놓은 뒤에도 눌림(setNativeProps 동작) |
| 신곡 | 됨 | 안 봄 | 됨 | 홈 카드, 전체 보기, 곡 열기(`p-home-newsong-all`) |
| 최근 댓글 | 됨 | 안 봄 | 됨 | 댓글 0개일 땐 빈 띠. 테스트 댓글을 달자 떴다(`p-home-latest-comment`) |
| 추천 곡 카드와 새로 고침 | - | - | 숨김 | 1.5.8 홈에서도 이미 주석 처리됨. 태그 화면의 당겨서 새로 고침은 서버가 빈 목록 |
| 키워드 | - | - | 숨김(AI, 스펙 7번) | AI 모듈 안에 있음. 1.5.8 홈에서도 주석 |
| 통합 검색 | 됨 | 안 봄 | 됨 | `p-search-iu` |
| 곡명 검색 | 됨 | 안 봄 | 됨 | "노래제목" 탭 |
| 가수 검색 | 됨 | 안 봄 | 됨 | "IU"로 찾음. "아이유"는 서버 문제 2번 |
| 곡번호 검색 | 됨 | 됨 | 됨 | `p-search-number`, `f-search-unfolded` |
| 최근 검색어 | 됨 | 안 봄 | 됨 | 검색한 말이 날짜와 함께 남음 |
| 곡 상세 | 됨 | 됨 | 됨 | 펼친 화면은 위쪽 빈 공간이 크다. 스크롤하면 다 보이고 눌림(`f-song-unfolded`) |
| 평가(리뷰) | 됨 | 안 봄 | 됨 | "쉬워요" 눌러 1명 참여 → 다시 눌러 취소 |
| 댓글 | 됨 | 입력창만 | 됨 | 쓰기·삭제(`p-comment-posted`, `p-comment-deleted`) |
| 답글 | 됨 | 안 봄 | 됨 | 쓰기·삭제(`p-recomment-posted`) |
| 좋아요(댓글) | 됨 | 안 봄 | 됨 | 0 → 1 |
| 신고(댓글) | 됨 | 안 봄 | 됨 | 내 테스트 댓글만 신고, "신고가 완료되었습니다"(`p-report-submit`) |
| 멜론 열기 | 안내만 | 안 봄 | 미확인 | 서버 곡 정보에 앨범·멜론 주소가 없어 "곧 업데이트 될 예정입니다"(서버 문제 2번) |
| 유튜브 열기(TJ) | 안내만 | 안 봄 | 미확인 | 서버 곡 정보에 유튜브 주소가 비어 같은 안내(서버 문제 2번) |
| 공유 딥링크 | 됨 | 안 봄 | 됨 | 서버 푸시 모양(곡 이름·가수 포함) 주소로 곡 화면이 제목까지 뜸(`p-deeplink-full`). 아래 "곡 제목이 빈 딥링크" 참고 |
| 보관함 목록 | 됨 | 됨 | 됨 | 정렬(최신순·오래된순) 포함 |
| 보관함 추가(검색에서) | 됨 | 안 봄 | 됨 | 이번에 고친 뒤 됨(`p-keep-add-selected` → `p-keep-list`) |
| 보관함 추가(추천에서) | - | - | 숨김(AI, 스펙 7번) | 검색어 없을 땐 빈 화면(`p-keep-add`) |
| 보관함 편집·삭제 | 됨 | 안 봄 | 됨 | `p-keep-edit-selected` → `p-keep-after-delete` |
| 게시판 글 목록 | 됨 | 됨 | 됨 | 지금 서버에 글이 없음(아래 관찰) |
| 글 작성(곡 첨부) | 됨 | 안 봄 | 됨 | 곡 추가 화면은 이번에 고친 뒤 됨(`p-post-write-filled`) |
| 글 상세 | 됨 | 안 봄 | 됨 | `p-post-detail` |
| 글 삭제 | 됨 | 안 봄 | 됨 | `p-post-deleted` |
| 게시글 좋아요 | 됨 | 안 봄 | 됨 | 0 → 1. 취소는 원래 없음 |
| 게시글 댓글·답글 | 됨 | 안 봄 | 됨 | 쓰기·답글·삭제(`p-post-reply`) |
| 게시글 신고 | 화면까지 | 안 봄 | 미확인 | 글·댓글 신고 화면이 열리고 뒤로 돌아옴. 신고를 더 남기지 않으려고 제출은 안 함(곡 댓글 신고 제출은 됨) |
| 차단 목록 관리 | 화면 | 안 봄 | 됨 | "차단한 유저가 없어요". 다른 사람을 차단해 보지는 않음 |
| 약관·개인정보처리방침 열기 | 됨 | 안 봄 | 됨 | 설정 "서비스 정책" → 브라우저에서 개인정보 처리방침(`p-policy`) |
| 푸시 수신 | - | 권한 창 | 미확인 | 실제 FCM 수신 미확인. 알림 권한 창은 폴드에서 떴음(`f-permission-dialog`) |
| 알림 눌러 해당 화면으로 | 딥링크만 | - | 미확인 | 실제 알림은 못 받음. 같은 주소를 adb로 열면 곡 화면이 뜸. 서버 문제 1번 |
| 가입 후 재방문 알림 | - | - | 미확인 | 약관 동의(카카오 새 회원) 때 예약됨 |
| Amplitude 이벤트 | - | - | 미확인 | 키 없음 |
| Firebase 애널리틱스 | - | - | 미확인 | 콘솔에서 봐야 함 |

센 것(48줄): 됨 32, 안 됨 1, 미확인 12(아래 목록), 숨김 3.
"안 됨" 1줄(태그별 곡)은 서버 문제다.

## Review Focus 확인

- 비행기 모드로 앱 켜기: 죽지 않음. 약 6초 안에 홈이 뜨고(차트 자리는 회색 칸), 무한 스피너 없음.
  당겨서 새로 고침도 10초 안에 끝남. 안내 문구는 따로 안 뜬다.
  비행기 모드를 끄고 당기면 차트가 채워짐(`p-offline-10s`, `p-offline-40s`, `p-online-after-refresh`).
  검색도 10초 안에 로딩이 끝나고 빈 화면(`p-offline-search-12s`).
  참고: 디버그 빌드는 Metro에서 JS를 받아야 해서 확인할 때만 Metro 주소를 `localhost:8081`로 바꿨다(끝나고 지움).
- 검색창에 `a/b?c#d%`: 로딩은 끝남. 결과는 빈 화면이고 "검색 결과가 없습니다" 문구는 없음.
  서버가 `/`(`%2F`)가 든 주소에 404를 준다(서버 문제 4번).
  `/`를 뺀 `b?c#d%`는 "검색 결과가 없습니다"가 뜸(`p-search-special`, `p-search-special2`).
- 신곡·차트가 비어도 홈이 뜸: 지금 서버엔 신곡이 있다. 비행기 모드(둘 다 빈 상태)에서도 홈이 뜸.

## AI 진입점 켜 보기(`AI_ENABLED=true` 왕복)

잠깐 `true`로 바꿔 다시 불러옴 → 홈에 문장 검색 칸(`p-ai-on-home`),
보관함 추가에 "이런 노래는 어떠신가요?"(빈 목록, `p-ai-on-keep-add`)가 돌아옴. 죽지 않음.
다시 `false`로 돌림(커밋된 값은 `false`).

## 이전 작업에서 넘어온 점검

| 점검 | 결과 |
|---|---|
| 홈 헤더가 상태 표시줄 밑으로 들어감 | 고침(`p-home-after`) |
| SafeAreaView deprecated 경고 | 이번에 손댄 파일(`App.tsx`, `RecommentScreen`)은 바꿈. 경고는 아직 남음: 다른 화면 12곳이 RN `SafeAreaView`를 씀(안드로이드에선 동작 차이 없음, 2단계) |
| 약관 체크박스 화면 | 미확인(카카오 새 회원 필요) |
| NewSongModule 팝오버 | 안 됐음 → 고침 |
| 나머지 팝오버 4곳(Playground, PostDetail, PostCommentItem, PostRecommentItem) | 같은 `statusBarTranslucent={false}` 추가(코드 점검만, 기기 확인 안 함) |
| 게스트 로그인 실패 시 로딩 화면이 안 풀림 | 고침: 실패하면 토스트를 띄우고 로딩을 끈다(`__tests__/useLogin.test.tsx`) |
| 토큰 재발급이 네트워크 오류로 실패하면 로그아웃됨 | 고침: 서버 응답이 없으면 토큰을 지우지 않는다(`__tests__/TokenStore.test.ts`). 게스트는 재로그인하면 새 회원이라 킵 목록을 잃기 때문 |
| AI 결과 popTo 흐름 | 미확인(AI 숨김, 서버 AI 빈 결과) |
| keep·playground·post 화면 | 위 기능 표대로 확인. 곡 추가 두 화면이 죽던 것 고침 |
| HomeScreen setNativeProps(pointerEvents, opacity) | 됨: 홈을 끌다 놓은 뒤에도 차트 곡이 눌림 |
| 게스트 배너 밑 빈 띠 | 최근 댓글 모듈(높이 고정)이고 서버에 최근 댓글이 0개라 빈 것. 댓글을 달자 채워짐. 팝오버 탓 아님 |
| ReactNoCrashSoftException(onWindowFocusChange) 로그 | 앱 시작 때 React가 준비되기 전 포커스 신호가 와서 남는 경고. 앱 동작엔 영향 없음 |
| Task 4: 실제 FCM 수신, 포그라운드 토스트, 알림 탭 경로 | 미확인 |
| Task 4: 권한 대화상자 | 됨(폴드, 게스트 로그인 뒤) |
| Task 4: 약관 동의 경로의 예약 | 미확인(카카오 새 회원 필요) |
| Task 7: 보관함 추가에서 검색어 없을 때 | 빈 화면(추천 탭 숨김 결과, `p-keep-add`) |
| Task 7: 검색 화면 | 됨 |
| 곡 제목이 빈 딥링크(`task-7-song.png`) | 고치지 않음. `songId`만 있는 주소는 실제로 안 쓰인다: 서버 푸시는 곡 이름·가수를 같이 보내고 앱 안에 공유 버튼이 없다. 서버 모양 주소로는 제목이 뜸(`p-deeplink-full`) |
| 아래 탭 바가 시스템 내비게이션 바와 겹침 | 고침(`p-home-after`, 3버튼 내비 `p-3btn-home`) |
| prettier 설정 불일치 | 그대로(2단계). 손댄 줄만 기존 모양으로 맞춤 |

## 서버 문제

앱에서 억지로 맞추지 않았다. 백엔드 정비로 넘긴다.

1. 서버 설정에 `DEEP_LINK_BASE`가 없다.
   푸시의 딥링크가 스킴 없이 나가 앱이 무시한다(알림을 눌러도 해당 화면으로 안 감).
2. 곡 데이터: 가수 "아이유"가 "IU"로 저장돼 한글 이름으로 못 찾는다.
   결과가 하나여도 `nextPage=2`. 멜론 주소가 기본값이고 앨범·유튜브가 비어 있어
   곡 화면의 멜론·TJ 버튼이 "곧 업데이트 될 예정입니다"만 띄운다.
3. 태그별 곡(`v2/recommend/refresh`)이 모든 태그에 빈 목록을 준다.
   홈·검색의 태그를 누르면 빈 화면이다.
4. 검색어에 `/`가 있으면 `v2/search/…`가 404다(인코딩된 `%2F`를 경로로 풀어 버림).
   앱은 로딩을 끝내고 빈 화면을 보여 준다.
5. AI 추천(벡터 검색)이 빈 목록을 준다(이미 알려짐, 앱에서 숨김).

관찰(문제인지 아직 모름):

- 게시판에 글이 하나도 없다. 예전 글을 옮기지 않은 것인지 확인 필요.
- 게시글 댓글을 지운 뒤 상세 화면의 댓글 수가 바로 줄지 않았다(2로 남음). 원인 미확인.
- 홈을 당겨 새로 고침하면 태그 목록은 다시 안 불러온다. 비행기 모드에서 켠 뒤엔 앱을 다시 켜야 태그가 보인다(1.5.8과 같은 코드).

## 미확인 목록

| 항목 | 이유 |
|---|---|
| 카카오 로그인 | 콘솔 키 해시 등록 전, 실제 계정 필요 |
| 약관 동의·추가 정보 입력 | 카카오 새 회원으로만 들어가는 화면 |
| 탈퇴 | 되돌릴 수 없어 확인 창에서 취소 |
| 업데이트 안내 | Remote Config 실제 값을 바꿔야 뜸 |
| 멜론·유튜브 열기 | 서버 곡 정보에 주소가 없음(서버 문제 2번) |
| 푸시 수신 | 실제 FCM 수신 필요 |
| 알림 눌러 이동 | 실제 알림 필요, 서버 딥링크 스킴 없음(서버 문제 1번) |
| 가입 후 재방문 알림 | 약관 동의(카카오) 때 예약됨 |
| Amplitude 이벤트 | 키 없음 |
| Firebase 애널리틱스 | 콘솔 확인 필요 |
| 실제 갤럭시 기기 | 사용자가 확인 |
| 게시글 딥링크 | 확인할 때 서버에 글이 없었음 |
| 게시글 신고 제출 | 신고를 더 남기지 않으려고 화면까지만 봄 |
| 안드로이드 10 이하(API 24~29) 키보드 동작 | API 36에서만 확인함 |
| 스토어 1.5.8 위에 덮어 설치(업그레이드) | 로그인 세션이 AsyncStorage RKStorage → Room 이전 뒤에도 남는지. 업로드 키 재설정 뒤 내부 테스트 트랙에서 확인 |

## 참고: 동시 401 재발급

401이 동시에 여러 번 나도 지금 서버에서는 안전하다. 백엔드 `jwtReissue.go`가 옛 리프레시 토큰을 지우지 않는다(`redis.Del`이 주석 처리됨, 55~59줄 근처).
백엔드가 토큰 회전을 켜면 앱이 요청들 사이에서 재발급 Promise 하나를 같이 써야 한다.

## 실제 서버에 남긴 것

텍스트는 `[test] 1.6.0 check`를 썼다.
adb로는 한글을 칠 수 없어 `[테스트] 1.6.0 점검` 대신 영어로 적었다.

- 곡 댓글 1, 답글 1, 댓글 좋아요 1: 모두 지움(댓글과 함께).
- 곡 평가 1: 다시 눌러 취소함.
- 보관함 추가 1: 지움.
- 게시글 1(곡 첨부), 게시글 좋아요 1, 게시글 댓글 1, 답글 1: 댓글을 지우고 글을 지움.
- 위 한도보다 댓글 1, 답글 1, 좋아요 1을 하나씩 더 만들었고, 모두 지웠다.
- 남은 것: 내 테스트 댓글에 대한 신고 1건(사유 `[test] 1.6.0 check own comment`).
  게스트 계정 2개(`Pixel_9`은 Task 7 것, `Fold_Test`는 이번 것)와 `Pixel_9` 게스트의 닉네임 `test160`.
- 릴리스 확인(Task 9): 게스트 로그인 1번 → 게스트 계정 1개가 더 남음(`Pixel_9`, 릴리스 앱). 그 밖에 쓴 것 없음(검색·곡 상세는 읽기만).

## 릴리스 확인 (Task 9)

**임시 키로 서명한 빌드다. Play에 올리면 안 된다.**
예전 업로드 키를 잃어버려서, 빌드 과정만 확인하려고 임시 키(`~/singsong-temp-upload.jks`, `CN=SingSong Temp Upload`)로 서명했다.
실제 출시는 Play Console에서 업로드 키 재설정을 받은 뒤 새 키로 다시 빌드한다.

빌드 위치: 레포 경로에 한글(`프로젝트`)이 있어 릴리스 JS 번들 단계가 실패하므로, ASCII 경로에 복제해서 빌드했다(README "빌드·출시" 참고). 복제본은 임시 폴더(scratchpad)에 있으며 확인이 끝나면 지운다.

### 빌드
- `./gradlew bundleRelease` → `BUILD SUCCESSFUL in 10m 18s` (처음, 4개 ABI 전체).
- AD_ID 제거 후 `./gradlew bundleRelease assembleRelease` → `BUILD SUCCESSFUL in 1m 30s`.
- AAB 서명: `jarsigner -verify` → `jar verified.`, 인증서 `CN=SingSong Temp Upload`.
- APK 서명: `apksigner verify` → v2 서명 확인, `CN=SingSong Temp Upload`.

### `aapt2 dump badging` (릴리스 APK)
```
package: name='com.singsongsangsong_frontend' versionCode='28' versionName='1.6.0' ... compileSdkVersion='37'
minSdkVersion:'24'
targetSdkVersion:'36'
native-code: 'arm64-v8a' 'armeabi-v7a' 'x86' 'x86_64'
```
(bundletool이 없어 APK로 봤다.)

### 권한 (병합된 릴리스 매니페스트)
- 앱이 직접: `INTERNET`, `VIBRATE`, `RECEIVE_BOOT_COMPLETED`, `POST_NOTIFICATIONS`
- 라이브러리가 추가: `ACCESS_NETWORK_STATE`(Amplitude, firebase analytics), `WAKE_LOCK`(firebase analytics·messaging), `FOREGROUND_SERVICE`·`ACCESS_NOTIFICATION_POLICY`(react-native-notify-kit), `com.google.android.c2dm.permission.RECEIVE`(FCM), `ACCESS_ADSERVICES_ATTRIBUTION`·`ACCESS_ADSERVICES_AD_ID`(play-services-measurement-api), `com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE`(play-services-measurement), `com.singsongsangsong_frontend.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`(androidx.core)
- 뺀 것: `com.google.android.gms.permission.AD_ID` — firebase analytics(`play-services-measurement-api:24.0.0`)가 넣음. 앱은 광고 ID를 쓰지 않아 `tools:node="remove"`로 뺐다. 그래서 Play Console 광고 ID 신고는 "사용하지 않음"으로 해야 한다.
- `SCHEDULE_EXACT_ALARM`: 여전히 빠져 있음(병합 보고서 `REJECTED from [:react-native-notify-kit]`).
- `RECORD_AUDIO`, `*_EXTERNAL_STORAGE`: 없음.

### cleartext
병합된 릴리스 매니페스트: `android:usesCleartextTraffic="false" >` (`true` 없음).

### 16KB 페이지 정렬
- AAB 안 `base/lib/arm64-v8a/*.so` 26개 전부 LOAD 정렬 `0x4000` (NDK `llvm-readelf -l`). `0x4000` 미만 0개.
- 참고로 `x86_64` 26개도 전부 `0x4000`.
- 릴리스 APK `zipalign -c -P 16 -v 4` → `Verification successful`.

### 릴리스 앱 실행 (에뮬레이터 `Pixel_9`, API 36)
- 디버그 앱을 지우고(서명이 달라서) 릴리스 APK를 깔았다. Metro 없이 실행.
- 게스트 로그인 → 홈 → 검색 탭에서 `IU` 검색(노래 제목 결과 나옴) → `I Understand`(12470, 조규찬) 곡 상세까지 됨.
- 화면: `.superpowers/sdd/2026-12-04-app-revival-stage1/task-9/`의 `r-1-launch.png`, `r-2-home.png`, `r-3-search-iu.png`, `r-4-song-detail.png`(git에 안 올림).
- logcat: `FATAL EXCEPTION` 0줄, `E ReactNativeJS` 0줄. 경고는 SafeAreaView deprecated(이미 아는 것).
- 에뮬레이터에는 이제 디버그 앱 대신 릴리스 앱(게스트 세션)이 깔려 있다.
