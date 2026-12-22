jest.mock('../src/api/songRequest-api', () => ({getSongRequests: jest.fn()}));
let mockFocus: () => void = () => {};
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (cb: () => void) => {
    mockFocus = cb;
  },
}));

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import SongRequestCard from '../src/components/module/SongRequestCard';
import {getSongRequests} from '../src/api/songRequest-api';

const api = getSongRequests as jest.Mock;
const onPress = jest.fn();
const link = {url: 'u', displayName: '선우', isOpen: true};
const song = (n: number) => ({
  songId: n,
  songNumber: n,
  songName: '곡',
  singerName: '가수',
  album: '',
  requests: Array.from({length: n}, (_, i) => ({
    requestId: i,
    nickname: 'a',
    createdAt: '',
  })),
});
const flush = () =>
  act(async () => {
    await new Promise<void>(res => setTimeout(res, 20));
  });
let r: TestRenderer.ReactTestRenderer;
let qc: QueryClient;
const mount = async () => {
  qc = new QueryClient({defaultOptions: {queries: {gcTime: Infinity}}});
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={qc}>
        <SongRequestCard onPress={onPress} />
      </QueryClientProvider>,
    );
  });
  await flush();
};
const text = () =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');

beforeEach(() => api.mockReset());
afterEach(() => qc.clear());

test.each([
  [
    '링크 없음',
    {link: null, songs: []},
    ['친구에게 신청곡 받기', '설치 없이 링크로 곡을 보내 줘요'],
  ],
  ['신청 3개', {link, songs: [song(2), song(1)]}, ['받은 신청곡 3']],
  ['신청 0개', {link, songs: []}, ['신청곡', '아직 신청곡이 없어요']],
  [
    '닫힘',
    {link: {...link, isOpen: false}, songs: []},
    ['신청 받기가 꺼져 있어요'],
  ],
])('%s', async (_, data, wants) => {
  api.mockResolvedValue(data);
  await mount();
  wants.forEach(w => expect(text()).toContain(w));
  r.root.find(n => n.props.accessibilityRole === 'button').props.onPress();
  expect(onPress).toHaveBeenCalled();
});

test('옛 서버(404)면 안 보이고 다른 오류면 남는다', async () => {
  api.mockRejectedValue({response: {status: 404}});
  await mount();
  expect(r.toJSON()).toBeNull();
  api.mockRejectedValue({response: {status: 500}});
  await mount();
  expect(text()).toContain('신청곡');
});

test('화면으로 돌아오면 다시 읽는다', async () => {
  api.mockResolvedValue({link, songs: []});
  await mount();
  api.mockResolvedValue({link, songs: [song(1)]});
  await act(async () => mockFocus());
  await flush();
  expect(text()).toContain('받은 신청곡 1');
});
