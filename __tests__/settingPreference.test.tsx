jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {preferenceSummary} from '../src/utils/preferenceSummary';
import {PreferenceSheet} from '../src/components/message/PreferenceSheet';

describe('preferenceSummary', () => {
  it.each([
    [{vocalRange: 'high', preferEasy: true}, '고음 · 쉬운 곡'],
    [{vocalRange: 'mid', preferEasy: null}, '보통'],
    [{vocalRange: null, preferEasy: null}, '설정 안 함'],
    [{vocalRange: 'low', preferEasy: false}, '저음'],
    [{vocalRange: null, preferEasy: true}, '쉬운 곡'],
  ] as const)('%j -> %s', (p, expected) => {
    expect(preferenceSummary(p)).toBe(expected);
  });
});

it('sheet uses saveLabel when given', () => {
  let r: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(
      <PreferenceSheet
        visible
        saveLabel="저장"
        onSave={jest.fn()}
        onSkip={jest.fn()}
        onClose={jest.fn()}
      />,
    );
  });
  const json = JSON.stringify(r!.toJSON());
  expect(json).not.toContain('저장하고 검색');
  expect(r!.root.findByProps({testID: 'pref-save'})).toBeTruthy();
  expect(json).toContain('"저장"');
});
