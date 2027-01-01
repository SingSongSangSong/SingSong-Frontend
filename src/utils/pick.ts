import {PickSong} from '../types';
import {shuffle} from './party';

// seen에 없는 곡 중 하나를 랜덤으로. 다 봤으면 seen을 비우고 처음부터(호출자가 고른 곡을 seen에 넣는다).
export function nextPick(
  pool: PickSong[],
  seen: Set<number>,
  rand: () => number,
): PickSong | null {
  if (pool.length === 0) {
    return null;
  }
  let left = pool.filter(p => !seen.has(p.songId));
  if (left.length === 0) {
    seen.clear();
    left = pool;
  }
  return left[Math.floor(rand() * left.length)];
}

// 안 나온 곡에서 서로 다른 n곡. 모자라면 seen을 비우고 처음부터. 고른 곡은 seen에 넣는다.
export function nextPicks<T extends {songId: number}>(
  pool: T[],
  seen: Set<number>,
  n: number,
  rand: () => number,
): T[] {
  const all = [...new Map(pool.map(p => [p.songId, p])).values()];
  let left = all.filter(p => !seen.has(p.songId));
  if (left.length < n) {
    seen.clear();
    left = all;
  }
  const picked = shuffle(left, rand).slice(0, n);
  picked.forEach(p => seen.add(p.songId));
  return picked;
}
