import axiosInstance from '../src/api/axiosIns';
import {
  clearSongRequestBlocks,
  clearSongRequests,
  doneSongRequest,
  getSongRequests,
  putSongRequestLink,
  reportSongRequest,
  rotateSongRequestLink,
} from '../src/api/songRequest-api';
import {
  defaultRequestName,
  requestCount,
  requesterText,
  requestShareText,
} from '../src/utils/songRequest';

jest.mock('../src/api/axiosIns', () => ({
  __esModule: true,
  default: {get: jest.fn(), delete: jest.fn(), post: jest.fn(), put: jest.fn()},
}));
const http = axiosInstance as unknown as Record<
  'get' | 'put' | 'post' | 'delete',
  jest.Mock
>;
const link = {url: 'https://x/api/r/a', displayName: '선우', isOpen: true};
const reqs = (...names: string[]) =>
  names.map((nickname, i) => ({requestId: i, nickname, createdAt: ''}));

test('API 경로와 메서드', async () => {
  const body = {link, songs: []};
  http.get.mockResolvedValue({data: {data: body}});
  expect(await getSongRequests()).toEqual(body);
  expect(http.get).toHaveBeenCalledWith('v1/song-requests');

  http.put.mockResolvedValue({data: {data: link}});
  expect(await putSongRequestLink({isOpen: false})).toEqual(link);
  expect(http.put).toHaveBeenCalledWith('v1/song-requests/link', {
    isOpen: false,
  });

  http.post.mockResolvedValue({data: {data: link}});
  expect(await rotateSongRequestLink()).toEqual(link);
  expect(http.post).toHaveBeenLastCalledWith('v1/song-requests/link/rotate');
  await doneSongRequest(7);
  expect(http.post).toHaveBeenLastCalledWith('v1/song-requests/songs/7/done');
  await reportSongRequest(9);
  expect(http.post).toHaveBeenLastCalledWith('v1/song-requests/9/report');

  http.delete.mockResolvedValue({data: {}});
  await clearSongRequestBlocks();
  expect(http.delete).toHaveBeenLastCalledWith('v1/song-requests/blocks');
  await clearSongRequests();
  expect(http.delete).toHaveBeenLastCalledWith('v1/song-requests');
});

test.each([
  [['민수'], '민수'],
  [['민수', '지은'], '민수, 지은'],
  [['민수', '지은', '철수', '영희'], '민수, 지은 외 2명'],
  [['익명', '민수', '익명'], '민수, 익명 외 1명'],
])('requesterText %p', (names, want) => {
  expect(requesterText(reqs(...names))).toBe(want);
});

test('requestCount는 곡 수가 아니라 신청 수', () => {
  const song = {songNumber: 1, songName: '', singerName: '', album: ''};
  expect(
    requestCount([
      {...song, songId: 1, requests: reqs('a', 'b')},
      {...song, songId: 2, requests: reqs('c')},
    ]),
  ).toBe(3);
});

test.each([
  [undefined, ''],
  ['Anonymous', ''],
  ['(알수없음)', ''],
  ['선우', '선우'],
  ['가나다라마바사아자차', '가나다라마바사아'],
  ['가나다라마바사🎤자', '가나다라마바사🎤'],
])('defaultRequestName %p', (nickname, want) => {
  expect(defaultRequestName(nickname)).toBe(want);
});

test('공유 글', () => {
  expect(requestShareText('https://x')).toBe(
    '나 노래방에서 뭐 부를까? 신청곡 받아요 🎤\nhttps://x',
  );
});
