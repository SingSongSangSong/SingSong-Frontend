jest.mock('../src/utils/keepActions', () => ({addKeep: jest.fn()}));
jest.mock('../src/api/queryClient', () => ({invalidateQueries: jest.fn()}));
jest.mock('../src/api/pick-api', () => ({getPick: jest.fn()}));
jest.mock('../src/api/unknown-api', () => ({postUnknown: jest.fn()}));
jest.mock('../src/hooks/useGuestLogin', () => () => ({
  isGuest: false,
  goLogin: jest.fn(),
}));
jest.mock('../src/utils', () => ({
  logButtonClick: jest.fn(),
  logPageView: jest.fn(),
  showToast: jest.fn(),
}));

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import SongPickScreen from '../src/screens/playground/SongPickScreen';
import {getPick} from '../src/api/pick-api';

const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');
let qc: QueryClient;
const mount = async () => {
  qc = new QueryClient({defaultOptions: {queries: {retry: false}}});
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={qc}>
        <SongPickScreen {...({route: {name: 'p'}} as any)} />
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 20));
  });
  return r;
};

afterEach(() => qc.clear());

describe('SongPickScreen', () => {
  it('shows the empty message when no song matches', async () => {
    (getPick as jest.Mock).mockResolvedValue([]);
    const r = await mount();
    expect(texts(r)).toContain('조건에 맞는 곡이 없어요');
    expect(texts(r)).not.toContain('뽑기 돌리기');
  });

  it('offers the spin button when songs exist', async () => {
    (getPick as jest.Mock).mockResolvedValue([
      {
        rank: 1,
        songId: 1,
        songName: 'S',
        singerName: 'A',
        songNumber: 9,
        album: '',
      },
    ]);
    const r = await mount();
    expect(texts(r)).toContain('뽑기 돌리기');
    expect(texts(r)).toContain('나온 곡은 무조건 부르기!');
  });
});
