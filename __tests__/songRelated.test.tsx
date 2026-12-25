jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {show: jest.fn()},
}));
jest.mock('../src/api/song-api', () => ({getSongsRelated: jest.fn()}));
jest.mock('../src/utils', () => ({
  logButtonClick: jest.fn(),
  logRefresh: jest.fn(),
}));
jest.mock('../src/utils/keepActions', () => ({
  addKeep: jest.fn(),
  removeKeep: jest.fn(),
}));
jest.mock('../src/components/list/Relatedlist', () => ({
  Relatedlist: 'Relatedlist',
}));

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {SongRelated} from '../src/components/module/songDetail/SongRelated';
import {getSongsRelated} from '../src/api/song-api';

const api = getSongsRelated as jest.Mock;
const page = (ids: number[], nextPage: number) => ({
  data: {songs: ids.map(songId => ({songId})), nextPage},
});

const open = async () => {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(<SongRelated songId={7} onSongPress={jest.fn()} />);
  });
  const list = () => r.root.findByType('Relatedlist' as any).props;
  // the loading footer changes the list height, so the real list calls this again after every answer
  const reachEnd = () =>
    act(async () => {
      list().handleRefreshRelatedSongs();
    });
  return {list, reachEnd};
};

beforeEach(() => api.mockReset());

test('다음 쪽을 이어 붙이고, 빈 쪽을 받으면 더 부르지 않는다', async () => {
  api
    .mockResolvedValueOnce(page([1, 2], 2))
    .mockResolvedValueOnce(page([3], 3))
    .mockResolvedValue(page([], 1));
  const {list, reachEnd} = await open();
  for (let i = 0; i < 5; i++) {
    await reachEnd();
  }
  expect(list().relatedlistData.map((s: any) => s.songId)).toEqual([1, 2, 3]);
  expect(api.mock.calls.map(c => c[1])).toEqual([1, 2, 3]);
  expect(list().isLoading).toBe(false);
});

test('다음 쪽을 못 받아도 되풀이해 부르지 않는다', async () => {
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  api
    .mockResolvedValueOnce(page([1], 2))
    .mockRejectedValue(new Error('offline'));
  const {list, reachEnd} = await open();
  for (let i = 0; i < 3; i++) {
    await reachEnd();
  }
  expect(api).toHaveBeenCalledTimes(2);
  expect(list().relatedlistData).toHaveLength(1);
  error.mockRestore();
});
