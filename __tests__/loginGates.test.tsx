// 로그인 창을 닫으면 아무것도 남지 않고, 로그인하면 누른 일이 한 번 이어진다.
const mockLogin = jest.fn<Promise<boolean>, [string]>();
jest.mock('../src/utils/requireLogin', () => ({
  requireLogin: (where: string) => mockLogin(where),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
jest.mock('@react-navigation/native', () => ({useFocusEffect: () => {}}));
jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));
jest.mock('../src/utils', () => ({logButtonClick: jest.fn()}));
jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));
jest.mock('../src/utils/konoSong', () => ({
  offerKonoSong: jest.fn(),
  cancelKonoSong: jest.fn(),
}));
jest.mock('../src/api/queryClient', () => ({invalidateQueries: jest.fn()}));
jest.mock('../src/api/explore-api', () => ({
  postSing: jest.fn(),
  deleteSing: jest.fn(),
}));
jest.mock('../src/api/sung-api', () => ({putMyKey: jest.fn()}));
jest.mock('../src/api/song-api', () => ({
  getSongsReviews: jest.fn(async () => ({
    data: [
      {songReviewOptionId: 1, title: '쉬움', count: 0, selected: false},
      {songReviewOptionId: 2, title: '어려움', count: 0, selected: false},
    ],
  })),
  putSongReviews: jest.fn(),
  deleteSongsReviews: jest.fn(),
}));
jest.mock('../src/components/item/SongRow', () => ({
  SongRow: ({trailing}: {trailing: unknown}) => trailing,
}));
jest.mock('../src/assets/svg/keepFilledIcon.svg', () => 'Filled');
jest.mock('../src/assets/svg/keepIcon.svg', () => 'Empty');

import React from 'react';
import {Modal} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {deleteSing, postSing} from '../src/api/explore-api';
import {putSongReviews} from '../src/api/song-api';
import {SearchSongItem} from '../src/components/item/SearchSongItem';
import {SearchSongV2Item} from '../src/components/item/SearchSongV2Item';
import {SongItem} from '../src/components/item/SongItem';
import {MyKeyButton} from '../src/components/module/MyKeyButton';
import {SongReview} from '../src/components/module/songDetail/SongReview';
import useSing from '../src/hooks/useSing';

let tree: TestRenderer.ReactTestRenderer;
const render = (el: React.ReactElement) =>
  act(async () => {
    tree = TestRenderer.create(el);
  });
beforeEach(() => {
  jest.clearAllMocks();
  mockLogin.mockResolvedValue(true);
});
afterEach(() => act(() => tree.unmount()));

describe.each([
  ['SongItem', SongItem],
  ['SearchSongItem', SearchSongItem],
  ['SearchSongV2Item', SearchSongV2Item],
] as [string, React.ComponentType<any>][])('%s 하트', (_, Item) => {
  const add = jest.fn<Promise<boolean | null>, []>();
  const remove = jest.fn();
  const filled = () =>
    tree.root.findAll(n => (n.type as any) === 'Filled').length === 1;
  const tap = () =>
    act(async () => {
      tree.root.findAll(n => n.props.testID === 'keep-button')[0].props.onPress();
    });
  const item = (isKeep: boolean) => (
    <Item
      songId={1}
      songNumber={1}
      songName="a"
      singerName="b"
      album=""
      isKeep={isKeep}
      isShowKeepIcon
      onSongPress={() => {}}
      onKeepAddPress={add}
      onKeepRemovePress={remove}
    />
  );

  it('누르면 바로 차고, 로그인 창을 닫으면 되돌아간다', async () => {
    let close!: (v: null) => void;
    add.mockReturnValue(new Promise(r => (close = r)));
    await render(item(false));
    await tap();
    expect(filled()).toBe(true);
    await tap(); // 기다리는 동안은 무시한다
    expect(add).toHaveBeenCalledTimes(1);
    expect(remove).not.toHaveBeenCalled();
    await act(async () => close(null));
    expect(filled()).toBe(false);
  });

  it('실패하면 되돌리고 성공하면 찬 채로 둔다', async () => {
    add.mockRejectedValueOnce(new Error('500'));
    await render(item(false));
    await tap();
    expect(filled()).toBe(false);
    add.mockResolvedValueOnce(true);
    await tap();
    expect(filled()).toBe(true);
  });

  it('로그인해서 목록이 회원 것으로 바뀌면 따라간다', async () => {
    await render(item(false));
    await act(async () => tree.update(item(true)));
    expect(filled()).toBe(true);
  });
});

it('불렀어요는 로그인해야 적히고 취소는 그냥 된다', async () => {
  let hook!: ReturnType<typeof useSing>;
  const C = ({on}: {on: boolean}) => {
    hook = useSing(1, on);
    return null;
  };
  await render(<C on={false} />);
  mockLogin.mockResolvedValueOnce(false);
  await act(() => hook.toggle());
  expect(mockLogin).toHaveBeenCalledWith('sing');
  expect(postSing).not.toHaveBeenCalled();
  expect(hook.sung).toBe(false);
  await act(() => hook.toggle());
  expect(postSing).toHaveBeenCalledTimes(1);
  expect(hook.sung).toBe(true);
  mockLogin.mockClear();
  await act(() => hook.toggle());
  expect(deleteSing).toHaveBeenCalledTimes(1);
  expect(mockLogin).not.toHaveBeenCalled();
});

it('내 키 창은 로그인한 뒤에 연다', async () => {
  await render(<MyKeyButton songId={1} songName="a" myKey={null} />);
  const tap = () =>
    act(async () => {
      tree.root
        .findAll(n => n.props.accessibilityLabel === 'a 내 키 적기')[0]
        .props.onPress();
    });
  mockLogin.mockResolvedValueOnce(false);
  await tap();
  expect(mockLogin).toHaveBeenCalledWith('my_key');
  expect(tree.root.findByType(Modal).props.visible).toBe(false);
  await tap();
  expect(tree.root.findByType(Modal).props.visible).toBe(true);
});

it('쉬움·어려움은 로그인해야 적힌다', async () => {
  await render(<SongReview songId={1} />);
  const tap = () =>
    act(async () => {
      tree.root
        .findAll(n => typeof n.type !== 'string' && n.props.onPress)[0]
        .props.onPress();
    });
  mockLogin.mockResolvedValueOnce(false);
  await tap();
  expect(mockLogin).toHaveBeenCalledWith('review');
  expect(putSongReviews).not.toHaveBeenCalled();
  await tap();
  expect(putSongReviews).toHaveBeenCalledWith('1', 1);
});
