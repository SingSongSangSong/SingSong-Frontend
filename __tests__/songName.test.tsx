import React from 'react';
import {Text} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import axiosInstance from '../src/api/axiosIns';
import useSongName, {
  loadSongNames,
  resetSongNames,
  shownSong,
} from '../src/hooks/useSongName';
import {applyLang} from '../src/i18n';

jest.unmock('../src/api/songName-api');
jest.mock('../src/api/axiosIns', () => ({
  __esModule: true,
  default: {post: jest.fn()},
}));
const post = axiosInstance.post as jest.Mock;

type Row = [number | undefined, string, string];
const Song = ({row}: {row: Row}) => {
  const {title, sub} = useSongName(...row);
  return <Text>{`${title} / ${sub}`}</Text>;
};

let tree: TestRenderer.ReactTestRenderer | undefined;
const draw = async (rows: Row[]) => {
  await act(async () => {
    tree = TestRenderer.create(
      <>
        {rows.map((row, i) => (
          <Song key={i} row={row} />
        ))}
      </>,
    );
  });
  await act(async () => {
    await jest.advanceTimersByTimeAsync(100);
  });
  return tree!.root.findAllByType(Text).map(n => n.props.children);
};
const answer = (...names: object[]) =>
  post.mockResolvedValue({data: {data: names}});
const ids = (call: number) => post.mock.calls[call][1].songIds;

beforeEach(() => {
  jest.useFakeTimers();
  post.mockReset();
  resetSongNames();
  applyLang('en');
});
afterEach(() => {
  act(() => tree?.unmount());
  jest.useRealTimers();
  applyLang('ko');
});

test('한국어면 묻지 않고 그대로 보인다', async () => {
  applyLang('ko');
  expect(await draw([[1, '봄날', '방탄소년단']])).toEqual([
    '봄날 / 방탄소년단',
  ]);
  expect(post).not.toHaveBeenCalled();
});

test('영어 제목을 앞에, 가수와 원래 제목과 발음을 아래에', async () => {
  answer({
    songId: 1,
    nameEn: 'Spring Day',
    nameRoman: 'bom nal',
    artistEn: 'BTS',
  });
  expect(await draw([[1, '봄날', '방탄소년단']])).toEqual([
    'Spring Day / BTS · 봄날 (bom nal)',
  ]);
});

test('영어 제목이 없으면 발음이 첫 줄이다', async () => {
  answer({songId: 1, nameEn: '', nameRoman: 'bom nal', artistEn: 'BTS'});
  expect(await draw([[1, '봄날', '방탄소년단']])).toEqual([
    'bom nal / BTS · 봄날',
  ]);
});

test('원래 영어 제목이면 가수만 바꾼다', async () => {
  answer({songId: 1, nameEn: 'Dynamite', nameRoman: '', artistEn: 'BTS'});
  expect(await draw([[1, 'Dynamite', '방탄소년단']])).toEqual([
    'Dynamite / BTS',
  ]);
});

test('모르는 곡과 곡 id가 없는 줄은 그대로', async () => {
  answer();
  expect(
    await draw([
      [1, '봄날', '방탄소년단'],
      [undefined, '봄날', '방탄소년단'],
    ]),
  ).toEqual(['봄날 / 방탄소년단', '봄날 / 방탄소년단']);
  expect(ids(0)).toEqual([1]);
});

test('같이 그린 곡은 한 번에, 100곡씩 묻는다', async () => {
  answer();
  const rows = Array.from({length: 150}, (_, i): Row => [i + 1, '곡', '가수']);
  await draw([...rows, [1, '곡', '가수']]);
  expect(post).toHaveBeenCalledTimes(2);
  expect(ids(0)).toHaveLength(100);
  expect(ids(1)).toHaveLength(50);
});

test('받은 곡과 이름이 없는 곡은 다시 묻지 않는다', async () => {
  answer({songId: 1, nameEn: 'Spring Day', nameRoman: '', artistEn: ''});
  await draw([
    [1, '봄날', '방탄소년단'],
    [2, '곡', '가수'],
  ]);
  act(() => tree!.unmount());
  expect(
    await draw([
      [1, '봄날', '방탄소년단'],
      [2, '곡', '가수'],
    ]),
  ).toEqual(['Spring Day / 방탄소년단 · 봄날', '곡 / 가수']);
  expect(post).toHaveBeenCalledTimes(1);
});

test('실패하면 원래 제목으로 두고 30초 쉰다', async () => {
  post.mockRejectedValue(new Error('404'));
  const rows: Row[] = [[1, '봄날', '방탄소년단']];
  expect(await draw(rows)).toEqual(['봄날 / 방탄소년단']);
  act(() => tree!.unmount());
  await draw(rows);
  expect(post).toHaveBeenCalledTimes(1);
});

const wait = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

test('한 번 끊겨도 보고 있는 화면에 30초 뒤 이름이 나온다', async () => {
  post.mockRejectedValueOnce(new Error('network'));
  answer(
    {songId: 1, nameEn: 'Spring Day', nameRoman: '', artistEn: 'BTS'},
    {songId: 2, nameEn: 'eight', nameRoman: '', artistEn: 'IU'},
  );
  await draw([[1, '봄날', '방탄소년단']]);
  // 쉬는 동안 새로 뜬 줄도 같이 묻는다
  await draw([
    [1, '봄날', '방탄소년단'],
    [2, '에잇', '아이유'],
  ]);
  await wait(31_000);
  expect(tree!.root.findAllByType(Text).map(n => n.props.children)).toEqual([
    'Spring Day / BTS · 봄날',
    'eight / IU · 에잇',
  ]);
  expect(post).toHaveBeenCalledTimes(2);
});

test('서버에 이 기능이 없으면 세 번만 더 묻고 그만둔다', async () => {
  post.mockRejectedValue(new Error('404'));
  await draw([[1, '봄날', '방탄소년단']]);
  await wait(600_000);
  expect(post).toHaveBeenCalledTimes(4);
});

test('공유할 글처럼 화면 밖에서 쓸 이름은 미리 받아 둔다', async () => {
  answer({songId: 1, nameEn: 'Spring Day', nameRoman: '', artistEn: 'BTS'});
  await loadSongNames([1, 2]);
  expect(shownSong(1, '봄날', '방탄소년단')).toMatchObject({
    title: 'Spring Day',
    singer: 'BTS',
  });
  await loadSongNames([1, 2]);
  expect(post).toHaveBeenCalledTimes(1);
});

test('이름을 못 받아도 멈추지 않는다', async () => {
  post.mockRejectedValue(new Error('404'));
  await loadSongNames([1]);
  expect(shownSong(1, '봄날', '방탄소년단').title).toBe('봄날');
});

test('한국어면 미리 받지 않는다', async () => {
  applyLang('ko');
  await loadSongNames([1]);
  expect(post).not.toHaveBeenCalled();
});
