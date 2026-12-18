import {nextPick} from '../src/utils/pick';
import {PickSong} from '../src/types';

const s = (id: number): PickSong => ({
  rank: id,
  songId: id,
  songName: `S${id}`,
  singerName: `A${id}`,
  songNumber: 100 + id,
  album: '',
});
const pool = [s(1), s(2), s(3)];

describe('nextPick', () => {
  it('returns null for an empty pool', () => {
    expect(nextPick([], new Set(), () => 0)).toBeNull();
  });

  it('never returns a seen song', () => {
    const seen = new Set([1, 3]);
    expect(nextPick(pool, seen, () => 0)?.songId).toBe(2);
    expect(nextPick(pool, seen, () => 0.99)?.songId).toBe(2);
  });

  it('clears seen and restarts once every song was seen', () => {
    const seen = new Set([1, 2, 3]);
    const got = nextPick(pool, seen, () => 0);
    expect(got?.songId).toBe(1);
    expect(seen.size).toBe(0);
  });

  it('picks by rand over the unseen songs', () => {
    expect(nextPick(pool, new Set(), () => 0.5)?.songId).toBe(2);
  });
});
