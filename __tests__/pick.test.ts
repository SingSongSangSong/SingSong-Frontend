import {nextPick, nextPicks} from '../src/utils/pick';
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

describe('nextPicks', () => {
  const ten = Array.from({length: 10}, (_, i) => s(i + 1));
  const ids = (songs: PickSong[]) => songs.map(p => p.songId);

  it('서로 다른 곡을 뽑고, 다시 뽑으면 앞에 나온 곡은 빠진다', () => {
    const seen = new Set<number>();
    const all = [1, 2, 3].flatMap(() =>
      ids(nextPicks(ten, seen, 3, Math.random)),
    );
    expect(new Set(all).size).toBe(9);
  });

  it('남은 곡이 모자라면 처음부터 다시 뽑는다', () => {
    const seen = new Set([1, 2, 3, 4, 5, 6, 7, 8]);
    const got = ids(nextPicks(ten, seen, 3, () => 0));
    expect(new Set(got).size).toBe(3);
    expect([...seen].sort()).toEqual([...got].sort());
  });

  it('목록에 같은 곡이 두 번 있어도 한 번만 뽑는다', () => {
    const got = nextPicks([s(1), s(1), s(2), s(3)], new Set(), 3, () => 0.99);
    expect(ids(got).sort()).toEqual([1, 2, 3]);
  });
});
