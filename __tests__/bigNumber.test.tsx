jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));
jest.mock('@react-navigation/native', () => ({useFocusEffect: jest.fn()}));
jest.mock('../src/assets/svg/keepIcon.svg', () => 'Svg');
jest.mock('../src/assets/svg/keepFilledIcon.svg', () => 'Svg');

import React from 'react';
import {Keyboard, Modal, View} from 'react-native';
import * as amplitude from '@amplitude/analytics-react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {postSongNames} from '../src/api/songName-api';
import {KeepSongV2Item} from '../src/components/item/KeepSongV2Item';
import {SearchSongItem} from '../src/components/item/SearchSongItem';
import {SongRow} from '../src/components/item/SongRow';
import {BigNumberSheet} from '../src/components/message/BigNumberSheet';
import {resetSongNames} from '../src/hooks/useSongName';
import {applyLang} from '../src/i18n';
import useBigNumberStore from '../src/store/useBigNumberStore';

const song = {
  songId: 1,
  songNumber: 48570,
  songName: '봄날',
  singerName: '방탄소년단',
};
const onPress = jest.fn();
const search = (
  <SearchSongItem
    {...song}
    album=""
    isKeep={false}
    isShowKeepIcon
    onSongPress={onPress}
  />
);
const keep = (
  <KeepSongV2Item
    {...song}
    album=""
    melonLink=""
    isMr={false}
    isLive={false}
    onSongPress={onPress}
  />
);

let r: TestRenderer.ReactTestRenderer;
const mount = async (row: React.ReactElement) => {
  await act(async () => {
    r = TestRenderer.create(
      <View>
        {row}
        <BigNumberSheet />
      </View>,
    );
  });
  await act(async () => {
    await new Promise<void>(done => setTimeout(done, 60)); // 이름을 받는다
  });
};
const button = (label: string) =>
  r.root.findAll(
    n =>
      typeof n.type !== 'string' &&
      n.props.accessibilityLabel === label &&
      n.props.onPress,
  )[0];
const texts = () =>
  r.root
    .findByType(Modal)
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''));
const tap = (label: string) => act(() => button(label).props.onPress());
// 화면을 읽어 주는 기능이 번호도 읽어야 한다
const NUMBER = '48570 Show the number large';

beforeEach(() => {
  jest.clearAllMocks();
  resetSongNames();
  applyLang('en');
  (postSongNames as jest.Mock).mockResolvedValue([
    {songId: 1, nameEn: 'Spring Day', nameRoman: 'bomnal', artistEn: 'BTS'},
  ]);
});
afterEach(() => {
  act(() => r.unmount());
  useBigNumberStore.setState({song: null});
  applyLang('ko');
});

it.each([
  ['검색 결과', search, 'search'],
  ['보관함', keep, 'keep'],
  [
    '대표곡',
    <SongRow {...song} numberFrom="starter" onPress={onPress} />,
    'starter',
  ],
])(
  '%s의 번호를 누르면 크게 보이고 곡 화면은 열리지 않는다',
  async (_, row, from) => {
    await mount(row);
    expect(r.root.findAllByType(Modal)).toHaveLength(0);
    tap(NUMBER);
    expect(texts()).toEqual([
      '봄날',
      'Spring Day · BTS',
      '48570',
      'Type this number on the remote, then press Start (시작)',
      'Close',
    ]);
    expect(onPress).not.toHaveBeenCalled();
    expect((amplitude.track as jest.Mock).mock.calls).toEqual([
      ['big_number_open', {from}],
    ]);
  },
);

it('번호를 크게 볼 때 키보드를 내린다', async () => {
  const dismiss = jest.spyOn(Keyboard, 'dismiss');
  await mount(search);
  expect(dismiss).not.toHaveBeenCalled();
  tap(NUMBER);
  expect(dismiss).toHaveBeenCalledTimes(1);
});

it('닫기와 뒤로가기로 닫힌다', async () => {
  await mount(search);
  tap(NUMBER);
  tap('Close');
  expect(r.root.findAllByType(Modal)).toHaveLength(0);
  tap(NUMBER);
  act(() => r.root.findByType(Modal).props.onRequestClose());
  expect(r.root.findAllByType(Modal)).toHaveLength(0);
});

it('영어 제목이 없는 곡은 원래 제목과 가수만 한 번씩 보인다', async () => {
  (postSongNames as jest.Mock).mockResolvedValue([]);
  await mount(search);
  tap(NUMBER);
  expect(texts().slice(0, 3)).toEqual(['봄날', '방탄소년단', '48570']);
});

it('한국어이거나 번호 누르기를 안 켠 줄은 지금 그대로다', async () => {
  await mount(<SongRow {...song} onPress={onPress} />);
  expect(button(NUMBER)).toBeUndefined();
  act(() => r.unmount());
  applyLang('ko');
  await mount(search);
  expect(button('48570 번호 크게 보기')).toBeUndefined();
  expect(r.root.findAllByType(Modal)).toHaveLength(0);
});
