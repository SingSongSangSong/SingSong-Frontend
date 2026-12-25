# 외국인용 싱송 4단계 앱 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** 3단계에서 남긴 69개 파일(홈·지도·AI·놀이터·커뮤니티·알림)을 네 언어로 보이고, 앱의 언어를 서버에 알린다.

**Architecture:** 3단계의 `t()`·`msg()`·`tServer()`·`useSongName`·`<SongName>`을 그대로 쓴다. 새 라이브러리 없음. 번역은 `tr3.tsv` → `gen.py`로 표를 만든다.

**Spec:** SingSong-Backend `docs/superpowers/specs/2026-12-25-foreign-users-design.md`
**서버 짝:** SingSong-Backend `claude/foreign-server` (PUT /v1/member/lang, 로그인 `lang`, 플리 `titleEn`·`descriptionEn`, `/v1/me/card?lang=`, 방 화면 `?lang=`)

## Global Constraints
- 한국어 화면은 한 글자도 바뀌지 않는다. 저장된 값·서버로 보내는 값·비교에 쓰는 한국어는 그대로 둔다.
- 사람이 쓴 글(글·댓글·닉네임·보관함 이름)과 코노 이름은 번역하지 않는다.
- 광고 알림은 어느 언어든 "(광고)"로 시작하고 수신거부 방법이 있다.
- 새 앱은 옛 서버에서도 돈다: `titleEn`이 없으면 플리를 숨기고, `/member/lang` 실패는 조용히 다음에 다시 보낸다.

## Review Focus
- 언어를 바꾼 뒤 이미 예약된 폰 알림이 옛 언어로 온다 → 다시 예약한다.
- 룰렛의 주제·벌칙처럼 한국어를 열쇠로 쓰는 곳이 번역 뒤 못 찾는다.
- 지역 변수 `t`가 번역 함수를 가린다 → 테스트로 막는다.
- 방 화면 주소에 `lang`이 붙어 앱이 방 링크를 못 알아본다.
- 외국어에서 긴 글이 단추·표에서 잘린다 → 태국어·베트남어로 눈으로 본다.

## Tasks
### Task 1: 화면 문장 (LATER 69개 → 0개)
**Files:** `__tests__/translations.test.ts`의 LATER에 있는 파일 전부, `src/i18n/{en,vi,th,id,server}.ts`
- [ ] LATER를 비우고 실패를 본다 → `wrap.js` → 손으로 섞인 문장·비교·열쇠를 고친다 → `tr3.tsv` → 통과
- [ ] `t`를 가리는 지역 변수가 없다는 테스트를 더한다
- [ ] 곡이 보이는 남은 줄을 `SongName`으로
### Task 2: 언어마다 다르게 보이는 것
- [ ] 홈 글자 "싱송생송" → SingSong, 한국어가 아니면 "코노 이용법" 줄(웹 `/api/sing`)
- [ ] 지도 `locale`, 노래 퀴즈 숨김(한국어 퀴즈), 플리는 `titleEn`이 있을 때만
- [ ] 방: `roomUrl`에 `?lang=`, `isRoomUrl`은 lang을 무시. 카드 `?lang=`
- [ ] 설정의 "번역이 이상해요" 메일 줄, 앰플리튜드 앱 언어
### Task 3: 서버에 언어 알리기
- [ ] 로그인 `lang`, 언어를 바꿀 때와 켤 때 `PUT /v1/member/lang`(보낸 언어·토큰이 같으면 안 보낸다)
- [ ] 폰 알림: 채널 이름·문구, 언어를 바꾸면 다시 예약
### Task 4: 앱 이름과 권한 문구
- [ ] iOS `*.lproj/InfoPlist.strings`, 안드 `values-xx/strings.xml`: 한국어 폰은 싱송생송, 나머지는 SingSong
### Task 5: 기기 확인
- [ ] iOS·안드에서 네 언어로 홈·지도·AI·놀이터 12개 화면·커뮤니티·알림
