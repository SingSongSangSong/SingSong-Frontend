jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {show: jest.fn()},
}));
jest.mock('../src/hooks/useSing', () => ({
  __esModule: true,
  default: () => ({sung: false, toggle: jest.fn()}),
}));
const mockToggle = jest.fn();
const mockSetters: Record<number, (v: boolean) => void> = {};
jest.mock('../src/hooks/useUnknown', () => ({
  __esModule: true,
  default: (id: number) => {
    const React = require('react');
    const [unknown, set] = React.useState(false);
    mockSetters[id] = set;
    return {
      unknown,
      toggle: async () => {
        mockToggle();
        set(true);
      },
    };
  },
}));
jest.mock('../src/assets/svg/whiteLogo.svg', () => 'Logo');
const mockAddKeep = jest.fn();
const mockRemoveKeep = jest.fn();
jest.mock('../src/utils/keepActions', () => ({
  addKeep: (...a: unknown[]) => mockAddKeep(...a),
  removeKeep: (...a: unknown[]) => mockRemoveKeep(...a),
}));

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {ExploreSongRow} from '../src/components/item/ExploreSongRow';
import ExploreSections from '../src/screens/search/ExploreSections';
import Toast from 'react-native-toast-message';
import type {ExploreResponse, ExploreSong} from '../src/types';

const song = (id: number): ExploreSong => ({
  songId: id,
  songNumber: 1000 + id,
  songName: `노래${id}`,
  singerName: `가수${id}`,
  album: '',
  isMr: false,
  isSungToday: false,
  isKeep: false,
});
const data: ExploreResponse = {
  sungToday: [],
  seedKind: 'popular',
  next: [song(1), song(2)],
  keepLists: [{keepListId: 1, name: '회식', songs: [4, 5, 6, 7, 8].map(song)}],
};

const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');

const mount = () => {
  let r: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(
      <ExploreSections data={data} onPressSong={jest.fn()} />,
    );
  });
  return r!;
};

test('보관함 줄은 3곡만 보여 주고 더 보기로 전부 펼친다', () => {
  const r = mount();
  expect(texts(r)).toContain('노래6');
  expect(texts(r)).not.toContain('노래7');
  act(() => r.root.findByProps({testID: 'more-1'}).props.onPress());
  expect(texts(r)).toContain('노래8');
  expect(texts(r)).toContain('접기');
  act(() => r.root.findByProps({testID: 'more-1'}).props.onPress());
  expect(texts(r)).not.toContain('노래7');
});

test('더 보기 문구', () => {
  expect(texts(mount())).toContain('더 보기 ›');
});

test('몰라요를 누르면 행과 카드가 사라진다', async () => {
  const r = mount();
  await act(async () =>
    r.root.findByProps({testID: 'unknown-4'}).props.onPress(),
  );
  expect(mockToggle).toHaveBeenCalled();
  expect(texts(r)).not.toContain('노래4');
  await act(async () =>
    r.root.findByProps({testID: 'unknown-1'}).props.onPress(),
  );
  expect(texts(r)).not.toContain('|노래1|');
});

test('몰라요로 숨겨도 접힌 줄은 3곡을 유지한다', async () => {
  const r = mount();
  await act(async () =>
    r.root.findByProps({testID: 'unknown-4'}).props.onPress(),
  );
  const t = texts(r);
  expect(t).not.toContain('노래4');
  ['노래5', '노래6', '노래7'].forEach(n => expect(t).toContain(n));
  expect(t).not.toContain('노래8');
});

test('몰라요가 실패해 되돌아오면 행이 다시 보이고 3줄을 채운다', async () => {
  const r = mount();
  await act(async () =>
    r.root.findByProps({testID: 'unknown-4'}).props.onPress(),
  );
  expect(texts(r)).toContain('노래7');
  await act(async () => mockSetters[4](false)); // useUnknown의 실패 되돌림
  const t = texts(r);
  ['노래4', '노래5', '노래6'].forEach(n => expect(t).toContain(n));
  expect(t).not.toContain('노래7');
  expect(t).toContain('더 보기 ›');
});

const keepLabel = (r: TestRenderer.ReactTestRenderer, id: number) =>
  []
    .concat(
      r.root
        .findByProps({testID: `keep-${id}`})
        .findAll(n => (n.type as string) === 'Text')[0].props.children,
    )
    .join('');

const mountRow = (isKeep: boolean) => {
  let r: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(
      <ExploreSongRow song={{...song(1), isKeep}} onPressSong={jest.fn()} />,
    );
  });
  return r!;
};

test('칩이 글자로 보인다', () => {
  const t = texts(mountRow(false));
  expect(t).toContain('✓ 불렀어요');
  expect(t).toContain('몰라요');
});

test('☆는 칩 줄이 아니라 곡 번호 옆 칸에 있어 칩 줄이 두 줄로 안 넘친다', () => {
  const r = mountRow(false);
  const chips = r.root.findByProps({testID: 'chips-1'});
  expect(chips.findAllByProps({testID: 'keep-1'})).toHaveLength(0);
  expect(r.root.findAllByProps({testID: 'keep-1'}).length).toBeGreaterThan(0);
});

test('☆를 누르면 보관하고 ★이 된다', async () => {
  mockAddKeep.mockResolvedValue(true);
  const r = mountRow(false);
  await act(async () => r.root.findByProps({testID: 'keep-1'}).props.onPress());
  expect(mockAddKeep).toHaveBeenCalledTimes(1);
  expect(keepLabel(r, 1)).toBe('★');
});

test('보관함 고르기를 취소하면 ☆ 그대로', async () => {
  mockAddKeep.mockResolvedValue(null);
  const r = mountRow(false);
  await act(async () => r.root.findByProps({testID: 'keep-1'}).props.onPress());
  expect(keepLabel(r, 1)).toBe('☆');
});

test('이미 보관한 곡은 누르면 뺀다', async () => {
  mockRemoveKeep.mockResolvedValue(false);
  const r = mountRow(true);
  expect(keepLabel(r, 1)).toBe('★');
  await act(async () => r.root.findByProps({testID: 'keep-1'}).props.onPress());
  expect(mockRemoveKeep).toHaveBeenCalledWith(1);
  expect(keepLabel(r, 1)).toBe('☆');
});

test('onAdd를 주면 ☆ 대신 담기 칩', () => {
  const onAdd = jest.fn();
  let r: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(
      <ExploreSongRow song={song(1)} onPressSong={jest.fn()} onAdd={onAdd} />,
    );
  });
  expect(texts(r!)).toContain('+ 담기');
  expect(r!.root.findAllByProps({testID: 'keep-1'})).toHaveLength(0);
  act(() =>
    r!.root.findByProps({accessibilityLabel: '노래1 담기'}).props.onPress(),
  );
  expect(onAdd).toHaveBeenCalled();
});

test('보관이 실패하면 토스트를 띄우고 ☆ 그대로', async () => {
  mockAddKeep.mockRejectedValue(new Error('x'));
  const r = mountRow(false);
  await act(async () => r.root.findByProps({testID: 'keep-1'}).props.onPress());
  expect(Toast.show).toHaveBeenCalled();
  expect(keepLabel(r, 1)).toBe('☆');
});

test('보관 중 다시 눌러도 한 번만 부른다', async () => {
  let done: (v: boolean) => void = () => {};
  mockAddKeep.mockClear();
  mockAddKeep.mockReturnValue(new Promise<boolean>(res => (done = res)));
  const r = mountRow(false);
  await act(async () => {
    r.root.findByProps({testID: 'keep-1'}).props.onPress();
    r.root.findByProps({testID: 'keep-1'}).props.onPress();
  });
  expect(mockAddKeep).toHaveBeenCalledTimes(1);
  await act(async () => done(true));
});

test('칩 접근성 라벨에 곡명이 들어간다', () => {
  const r = mountRow(false);
  ['노래1 불렀어요', '노래1 몰라요', '노래1 보관'].forEach(l =>
    expect(
      r.root.findAllByProps({accessibilityLabel: l}).length,
    ).toBeGreaterThan(0),
  );
});
