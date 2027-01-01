jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import * as amplitude from '@amplitude/analytics-react-native';
import {GenrePick} from '../src/components/module/GenrePick';
import type {Song} from '../src/types';

const songs = (n: number) =>
  Array.from({length: n}, (_, i) => ({
    songId: i + 1,
    songNumber: 1000 + i,
    songName: `노래${i + 1}`,
    singerName: `가수${i + 1}`,
  })) as Song[];

const render = (n: number) => {
  const onPressSong = jest.fn();
  const onMore = jest.fn();
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(
      <GenrePick songs={songs(n)} onPressSong={onPressSong} onMore={onMore} />,
    );
  });
  const press = (testID: string) =>
    act(() => r.root.findAllByProps({testID})[0].props.onPress());
  const shown = () =>
    [
      ...new Set(
        r.root
          .findAll(x => /^genre-pick-\d+$/.test(x.props.testID ?? ''))
          .map(x => x.props.testID as string),
      ),
    ].map(id => Number(id.replace('genre-pick-', '')));
  return {r, press, shown, onPressSong, onMore};
};

beforeEach(() => (amplitude.track as jest.Mock).mockClear());

test('누르면 3곡을 번호와 함께 보이고, 다시 뽑으면 다른 3곡이 나온다', () => {
  const {r, press, shown, onMore} = render(20);
  expect(shown()).toEqual([]);
  press('genre-pick-open');
  const first = shown();
  expect(first).toHaveLength(3);
  const text = JSON.stringify(r.toJSON());
  first.forEach(id => expect(text).toContain(String(999 + id)));
  press('genre-pick-again');
  expect(shown()).toHaveLength(3);
  expect(shown().some(id => first.includes(id))).toBe(false);
  expect(onMore).not.toHaveBeenCalled();
  expect((amplitude.track as jest.Mock).mock.calls).toEqual([
    ['genre_pick', {again: false}],
    ['genre_pick', {again: true}],
  ]);
});

test('곡을 누르면 창을 닫고 그 곡을 연다', () => {
  const {press, shown, onPressSong} = render(20);
  press('genre-pick-open');
  const id = shown()[0];
  press(`genre-pick-${id}`);
  expect(onPressSong).toHaveBeenCalledWith(
    expect.objectContaining({songId: id}),
  );
  expect(shown()).toEqual([]);
  expect(amplitude.track).toHaveBeenLastCalledWith('genre_pick_song');
});

test('안 나온 곡이 3곡보다 적게 남으면 목록을 더 불러온다', () => {
  const {press, onMore} = render(8);
  press('genre-pick-open');
  expect(onMore).not.toHaveBeenCalled();
  press('genre-pick-again');
  expect(onMore).toHaveBeenCalledTimes(1);
});

test('곡이 3곡보다 적으면 단추를 숨긴다', () => {
  expect(render(2).r.toJSON()).toBeNull();
});
