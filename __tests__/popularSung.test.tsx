jest.mock('../src/api/song-api', () => ({getPopularSung: jest.fn()}));

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {PopularSungModule} from '../src/components/module/PopularSungModule';
import {getPopularSung} from '../src/api/song-api';
import {SingNowCard} from '../src/components/card/SingNowCard';
import type {Song} from '../src/types';

const song = (id: number): Song => ({
  songId: id,
  songNumber: 1000 + id,
  songName: `노래${id}`,
  singerName: `가수${id}`,
  album: '',
  isMr: false,
  reasons: [],
});

const mounted: TestRenderer.ReactTestRenderer[] = [];
afterEach(() => {
  act(() => mounted.splice(0).forEach(r => r.unmount()));
  jest.clearAllMocks();
});

const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');

async function render(onPress = jest.fn()) {
  const client = new QueryClient({defaultOptions: {queries: {retry: false}}});
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={client}>
        <PopularSungModule onPressSongButton={onPress} refreshing={false} />
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 50)); // let the query settle
  });
  mounted.push(r);
  return r;
}

it('shows the section title and one card per song, without people counts', async () => {
  (getPopularSung as jest.Mock).mockResolvedValue([song(1), song(2)]);
  const onPress = jest.fn();
  const r = await render(onPress);
  const t = texts(r);
  expect(t).toContain('요즘 많이 부르고 담은 노래');
  expect(t).toContain('노래1');
  expect(t).toContain('노래2');
  expect(t).not.toMatch(/명/);
  await act(async () => {
    r.root.findAllByType(SingNowCard)[0].props.onPress();
  });
  expect(onPress).toHaveBeenCalledWith(1, 1001, '노래1', '가수1', '', '', false, false, '');
});

it('renders nothing for an empty list', async () => {
  (getPopularSung as jest.Mock).mockResolvedValue([]);
  const r = await render();
  expect(r.toJSON()).toBeNull();
});

it('renders nothing when the server fails or is old (404)', async () => {
  (getPopularSung as jest.Mock).mockRejectedValue(new Error('404'));
  const r = await render();
  expect(r.toJSON()).toBeNull();
});
