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

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import ExploreSections from '../src/screens/search/ExploreSections';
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
