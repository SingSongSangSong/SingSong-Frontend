# 떠 있는 하단 탭바 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** 하단 탭바를 떠 있는 캡슐 + 한 세트 아이콘으로 바꾼다.
**Architecture:** `@react-navigation/bottom-tabs`의 `tabBar` prop에 `FloatingTabBar`를 넣는다. 화면 흐름 안에 배치(겹치지 않음).
**Tech Stack:** RN 0.88, bottom-tabs 7, react-native-svg + svg-transformer, jest + react-test-renderer.
**Spec:** `docs/superpowers/specs/2026-12-17-floating-tabbar-design.md`

## Global Constraints
- 색은 `designatedColor`만 쓴다(다크/라이트 모두). 선택 알약 = `ACCENT` + 알파 `26`.
- 캡슐: 좌우 14, 높이 64, radius 32. 아이콘 22, 라벨 11.
- 아이콘은 `src/assets/svg/tab*.svg`, lucide 경로, `stroke="currentColor"`, `stroke-width="2"`, 둥근 끝.

## Review Focus
- 댓글·상세 등 숨김 화면에서 캡슐이 사라지는가(`tabBarStyle.display === 'none'`).
- 이미 선택된 탭을 다시 눌러도 navigate하지 않는가(스택 맨 위로 가는 기본 동작은 `tabPress` 이벤트로 유지).
- 안드로이드 키보드가 열리면 숨는가.
- 큰 글씨 설정에서 라벨이 캡슐을 넘치지 않는가(`maxFontSizeMultiplier` 1.3).
- 아래 안전 영역(iOS 홈 인디케이터) 위에 뜨는가.

### Task 1: FloatingTabBar + 아이콘

**Files:** Create `src/components/navigation/FloatingTabBar.tsx`, `src/assets/svg/tabHome.svg`, `tabSearch.svg`, `tabKeep.svg`, `tabPlay.svg`; Modify `src/navigations/tab/MainTabNavigator.tsx`; Test `__tests__/floatingTabBar.test.tsx`.

**Interfaces:** `FloatingTabBar(props: BottomTabBarProps)`; 탭 아이콘은 `options.tabBarIcon({focused, color, size})`.

- [ ] 실패하는 테스트: 라벨 4개, 선택 탭 `accessibilityState.selected`, 다른 탭 누르면 `tabPress` emit + `navigate(name)`, 선택 탭 다시 누르면 navigate 안 함, 선택 화면의 `tabBarStyle.display==='none'`이면 아무것도 안 그림.
- [ ] `npx jest __tests__/floatingTabBar.test.tsx` → FAIL(모듈 없음).
- [ ] 컴포넌트·SVG 4개 작성, `MainTabNavigator`에서 `tabBar` 연결, 아이콘 교체, 숨김은 `tabBarStyle: {display:'none'}`.
- [ ] 같은 테스트 PASS, `npx jest` 전체 + `npx tsc --noEmit` 통과.
- [ ] 커밋.

### Task 2: 에뮬레이터 확인
- [ ] 홈·검색·보관함·게시판 스크린샷, 숨김 화면(곡 상세) 1개, 검색 키보드 1개.
