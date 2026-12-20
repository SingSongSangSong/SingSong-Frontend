import {firstSongs, chunkSongs, chartDefaults} from '../src/utils/chart';
import {ChartSong} from '../src/types/songs';

const song = (ranking: number, songId = ranking) =>
  ({ranking, songId} as ChartSong);
const page = (from: number, n: number) =>
  Array.from({length: n}, (_, i) => song(from + i));

it('joins pages and keeps the first n in order', () => {
  const out = firstSongs([page(1, 5), page(6, 5), page(11, 5)], 10);
  expect(out.map(s => s.ranking)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

it('skips placeholder songs (songId 0)', () => {
  const out = firstSongs([[song(1), song(2, 0), song(3)]], 10);
  expect(out.map(s => s.ranking)).toEqual([1, 3]);
});

it('returns [] when every slot is a placeholder', () => {
  expect(firstSongs([[song(1, 0), song(2, 0)]], 10)).toEqual([]);
});

it('returns all when fewer than n', () => {
  expect(firstSongs([page(1, 5), page(6, 2)], 10)).toHaveLength(7);
});

describe('chunkSongs', () => {
  const nums = (n: number) => Array.from({length: n}, (_, i) => i + 1);
  it('splits 10 into two pages of 5', () => {
    expect(chunkSongs(nums(10), 5)).toEqual([
      [1, 2, 3, 4, 5],
      [6, 7, 8, 9, 10],
    ]);
  });
  it('keeps the remainder as a short last page', () => {
    expect(chunkSongs(nums(7), 5).map(p => p.length)).toEqual([5, 2]);
  });
  it('returns [] for an empty list', () => {
    expect(chunkSongs([], 5)).toEqual([]);
  });
});

describe('chartDefaults', () => {
  it('prefers the chosen sing gender, then the account gender, else MIXED', () => {
    expect(chartDefaults('Unknown', '20', 'male')).toEqual({
      gender: 'MALE',
      ageGroup: '20',
    });
    expect(chartDefaults('FEMALE', '30', 'any')).toEqual({
      gender: 'MIXED',
      ageGroup: '30',
    });
    expect(chartDefaults('FEMALE', '30', undefined)).toEqual({
      gender: 'FEMALE',
      ageGroup: '30',
    });
    expect(chartDefaults('Unknown', '', undefined)).toEqual({
      gender: 'MIXED',
      ageGroup: 'ALL',
    });
  });
});
