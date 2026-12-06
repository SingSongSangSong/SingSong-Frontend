import React from 'react';
import {TouchableOpacity} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {SongRow} from '../src/components/item/SongRow';
import {SongItem} from '../src/components/item/SongItem';
import {KeepSongV2Item} from '../src/components/item/KeepSongV2Item';
import {HotTrendingItem} from '../src/components/item/HotTrendingItem';

jest.mock('../src/assets/svg/whiteLogo.svg', () => {
  const {View: V} = require('react-native');
  return (p: object) => <V {...p} />;
});
jest.mock('../src/assets/svg/keepIcon.svg', () => {
  const {View: V} = require('react-native');
  return (p: object) => <V {...p} />;
});
jest.mock('../src/assets/svg/keepFilledIcon.svg', () => {
  const {View: V} = require('react-native');
  return (p: object) => <V {...p} />;
});
jest.mock('@react-navigation/native', () => ({useFocusEffect: jest.fn()}));

const render = (el: React.ReactElement) => {
  let r: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(el);
  });
  return r!.root;
};

const song = {
  songId: 7,
  songNumber: 14684,
  songName: '가시',
  singerName: '버즈',
  album: '',
};

it('KeepSongV2Item draws one SongRow with the song number', () => {
  const root = render(
    <KeepSongV2Item
      {...song}
      melonLink=""
      isMr={false}
      isLive
      onSongPress={jest.fn()}
    />,
  );
  expect(root.findAllByType(SongRow)).toHaveLength(1);
  expect(root.findByType(SongRow).props.songNumber).toBe(14684);
});

it('SongItem keep star calls onKeepAddPress once with nothing else', () => {
  const onKeepAddPress = jest.fn();
  const root = render(
    <SongItem
      {...song}
      isKeep={false}
      isShowKeepIcon
      onSongPress={jest.fn()}
      onKeepAddPress={onKeepAddPress}
    />,
  );
  const trailing = root.findByType(SongRow).props.trailing;
  expect(trailing).toBeTruthy();
  act(() =>
    root
      .findAllByType(TouchableOpacity)
      .find(n => n.props.testID === 'keep-button')!
      .props.onPress(),
  );
  expect(onKeepAddPress).toHaveBeenCalledTimes(1);
});

it('SongItem has no trailing without the keep icon and shows info', () => {
  const root = render(
    <SongItem
      {...song}
      isKeep={false}
      isShowKeepIcon={false}
      isShowInfo
      keepCount={3}
      commentCount={2}
      onSongPress={jest.fn()}
    />,
  );
  expect(root.findByType(SongRow).props.trailing).toBeUndefined();
  expect(root.findByType(SongRow).props.info).toBe('★ 3 · 댓글 2');
});

it('SongItem passes isRecentlyUpdated as isNew', () => {
  const root = render(
    <SongItem
      {...song}
      isKeep
      isShowKeepIcon={false}
      isRecentlyUpdated
      onSongPress={jest.fn()}
    />,
  );
  expect(root.findByType(SongRow).props.isNew).toBe(true);
});

it('HotTrendingItem passes ranking as rank', () => {
  const root = render(
    <HotTrendingItem
      artistName="버즈"
      isMr={false}
      isNew
      ranking={4}
      rankingChange={0}
      songName="가시"
      songNumber={14684}
      isLive={false}
      album=""
      melonLink=""
      isScrollingHome={{current: null}}
    />,
  );
  expect(root.findByType(SongRow).props.rank).toBe(4);
});
