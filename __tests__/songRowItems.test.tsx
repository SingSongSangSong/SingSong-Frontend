import React from 'react';
import {TouchableOpacity} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {SongRow} from '../src/components/item/SongRow';
import {SongItem} from '../src/components/item/SongItem';
import {KeepSongV2Item} from '../src/components/item/KeepSongV2Item';
import {HotTrendingItem} from '../src/components/item/HotTrendingItem';
import {SearchSongItem} from '../src/components/item/SearchSongItem';
import {SearchSongV2Item} from '../src/components/item/SearchSongV2Item';
import {KeepAdditionSongItem} from '../src/components/item/KeepAdditionSongItem';
import {PostSearchSongItem} from '../src/components/item/PostSearchSongItem';
import {SearchKeepItem} from '../src/components/item/SearchKeepItem';
import {PostInSongItem} from '../src/components/item/PostInSongItem';
import {SonglistEditItem} from '../src/components/item/SonglistEditItem';
import usePostSongStore from '../src/store/usePostSongStore';
import useKeepAdditionSongStore from '../src/store/useKeepAdditionSongStore';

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
jest.mock('../src/assets/svg/checkCircle.svg', () => () => null);
jest.mock('../src/assets/svg/plusCircle.svg', () => () => null);
jest.mock('../src/utils', () => ({logTrack: jest.fn(), showToast: jest.fn()}));
jest.mock('../src/components', () => ({
  CircleButton: () => null,
}));
jest.mock('@react-navigation/native', () => ({useFocusEffect: jest.fn()}));

const mounted: TestRenderer.ReactTestRenderer[] = [];
const render = (el: React.ReactElement) => {
  let r: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(el);
  });
  mounted.push(r!);
  return r!.root;
};
afterEach(() => {
  act(() => mounted.splice(0).forEach(r => r.unmount()));
});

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

it('SongItem keep star calls onKeepAddPress once with nothing else', async () => {
  const onKeepAddPress = jest.fn(async () => true);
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
  await act(async () =>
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
      songId={1}
      artistName="버즈"
      isMr={false}
      isNew
      ranking={4}
      songName="가시"
      songNumber={14684}
      isLive={false}
      album=""
      melonLink=""
    />,
  );
  expect(root.findByType(SongRow).props.rank).toBe(4);
});

const row = (root: TestRenderer.ReactTestInstance) => root.findByType(SongRow);
const tap = (fn: () => void) => act(fn);

it.each([
  ['SongItem', SongItem],
  ['SearchSongItem', SearchSongItem],
  ['SearchSongV2Item', SearchSongV2Item],
])('%s row press fires once until refocus', (_n, Item: any) => {
  const onSongPress = jest.fn();
  const root = render(
    <Item {...song} isKeep isShowKeepIcon={false} onSongPress={onSongPress} />,
  );
  tap(() => row(root).props.onPress());
  tap(() => row(root).props.onPress());
  expect(onSongPress).toHaveBeenCalledTimes(1);
});

it.each([
  ['SearchSongItem', SearchSongItem],
  ['SearchSongV2Item', SearchSongV2Item],
])('%s keep star removes then adds', async (_n, Item: any) => {
  const add = jest.fn(async () => true);
  const remove = jest.fn(async () => false);
  const root = render(
    <Item
      {...song}
      isKeep
      isShowKeepIcon
      onSongPress={jest.fn()}
      onKeepAddPress={add}
      onKeepRemovePress={remove}
    />,
  );
  await act(async () => row(root).props.trailing.props.onPress());
  expect(remove).toHaveBeenCalledTimes(1);
  await act(async () => row(root).props.trailing.props.onPress());
  expect(add).toHaveBeenCalledTimes(1);
});

describe('HotTrendingItem press', () => {
  const hot = (extra: object) =>
    render(
      <HotTrendingItem
        songId={1}
        artistName="버즈"
        isMr={false}
        isNew={false}
        ranking={1}
        songName="가시"
        songNumber={14684}
        isLive={false}
        album=""
        melonLink=""
        {...extra}
      />,
    );
  it('does nothing while disabled (default)', () => {
    const onPress = jest.fn();
    expect(row(hot({onPress})).props.onPress).toBeUndefined();
  });
  it('fires when enabled', () => {
    const onPress = jest.fn();
    const r = row(hot({onPress, disabled: false}));
    tap(() => r.props.onPress());
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('circle-button items reach their own handlers', () => {
  const full = {
    ...song,
    song: song as any,
    isKeep: false,
    isMr: false,
    isLive: false,
    melonLink: '',
  };
  beforeEach(() => {
    act(() => {
      usePostSongStore.setState({postSong: []});
      useKeepAdditionSongStore.setState({keepAdditionSong: []});
    });
  });

  it('KeepAdditionSongItem adds to the keep-addition store', () => {
    const root = render(<KeepAdditionSongItem {...full} />);
    tap(() => row(root).props.trailing.props.onPress());
    expect(useKeepAdditionSongStore.getState().keepAdditionSong).toHaveLength(
      1,
    );
  });
  it('PostSearchSongItem adds to the post store', () => {
    const root = render(<PostSearchSongItem {...full} />);
    tap(() => row(root).props.trailing.props.onPress());
    expect(usePostSongStore.getState().postSong).toHaveLength(1);
  });
  it('SearchKeepItem adds to the post store', () => {
    const root = render(<SearchKeepItem {...full} />);
    tap(() => row(root).props.trailing.props.onPress());
    expect(usePostSongStore.getState().postSong).toHaveLength(1);
  });
  it('PostInSongItem removes from the post store', () => {
    act(() => usePostSongStore.setState({postSong: [song as any]}));
    const root = render(<PostInSongItem {...full} />);
    tap(() => row(root).props.trailing.props.onPress());
    expect(usePostSongStore.getState().postSong).toHaveLength(0);
  });
  it('SonglistEditItem row and circle call onPressIn with the songId', () => {
    const onPressIn = jest.fn();
    const root = render(
      <SonglistEditItem
        {...song}
        onPressIn={onPressIn}
        onPressOut={jest.fn()}
        isAllSelected={false}
        isAllDeleted={false}
      />,
    );
    tap(() => row(root).props.onPress());
    expect(onPressIn).toHaveBeenLastCalledWith(7);
    tap(() => row(root).props.trailing.props.children.props.onPressOut());
    expect(onPressIn).toHaveBeenCalledTimes(1);
  });
});
