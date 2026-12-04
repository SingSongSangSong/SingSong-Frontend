import {toNewSongs} from '../src/api/song-api';

jest.mock('../src/api/axiosIns', () => ({
  __esModule: true,
  default: {get: jest.fn(), delete: jest.fn(), post: jest.fn()},
}));

test.each([[[]], [null], [undefined], [{songs: null}], [{}]])(
  'toNewSongs(%p) is []',
  data => {
    expect(toNewSongs(data)).toEqual([]);
  },
);

test('toNewSongs returns the songs array', () => {
  expect(toNewSongs({songs: [{songId: 1}], lastCursor: 0})).toEqual([
    {songId: 1},
  ]);
});
