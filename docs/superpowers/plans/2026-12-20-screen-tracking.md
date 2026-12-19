# Screen Tracking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Send one `Screen Viewed {screen, previous_screen}` event per screen change from the navigation root.

**Architecture:** `trackScreen(name)` in `src/utils/amplitude.ts` keeps the last screen name. It tracks only when the name changes. `App.tsx` calls it from `NavigationContainer` `onReady`/`onStateChange` with `navigationRef.getCurrentRoute()?.name`. Every `logPageView` call is deleted.

**Tech Stack:** React Native, @react-navigation/native, @amplitude/analytics-react-native, jest

**Spec:** docs/superpowers/specs/2026-12-20-screen-tracking-design.md

## Global Constraints
- Event name `Screen Viewed`; properties `screen`, `previous_screen` (snake_case).
- Do not touch button-click events.

## Review Focus
- If the same screen is reported twice in a row (a re-render or param change), no event is sent. Covered in Task 1.
- An undefined name (navigation not ready) sends no event. Covered in Task 1.
- Opening the app from a deep link: `onReady` sends the first screen with no previous. Checked manually on the simulator.

---

### Task 1: trackScreen

**Files:** Modify `src/utils/amplitude.ts`; Test `__tests__/trackScreen.test.ts`

- [ ] **Step 1: Write the failing test.** Mock amplitude. Call `trackScreen('_Home')`, `trackScreen('_Home')`, `trackScreen(undefined)`, then `trackScreen('_Search')`. Expected `track` calls, in order:
  - `('Screen Viewed', {screen: '_Home', previous_screen: undefined})`
  - `('Screen Viewed', {screen: '_Search', previous_screen: '_Home'})`

  Exactly 2 calls in total.
- [ ] **Step 2: Run it.** Command: `npx jest __tests__/trackScreen.test.ts`. Expected: FAIL (`trackScreen` is not exported).
- [ ] **Step 3: Implement.** Add `trackScreen(name?: string): void` with a module-level `lastScreen`.
- [ ] **Step 4: Run it again.** Expected: PASS.

### Task 2: Wire into App and remove logPageView

**Files:** Modify `App.tsx`, `src/utils/amplitude.ts`, and every `src/**` file that calls `logPageView`.

- [ ] **Step 1: Wire the handlers.** On `NavigationContainer`, add `onReady` and `onStateChange`, each as `() => trackScreen(navigationRef.getCurrentRoute()?.name)`.
- [ ] **Step 2: Remove logPageView.** Delete every `logPageView(...)` call, and the `useEffect` blocks that existed only for it. Drop the import, then delete `logPageView`.
- [ ] **Step 3: Verify.** Run `grep -rn logPageView src` (expected: nothing), `npx tsc --noEmit` (expected: no new errors), and `npx jest --runInBand` (expected: all pass).
- [ ] **Step 4: Check on the simulator.** In a release build, move Home → Search → song detail. Amplitude should show `Screen Viewed` with the right `previous_screen`.
- [ ] **Step 5: Commit, push, and open a PR** based on `claude/amplitude-storage`.
