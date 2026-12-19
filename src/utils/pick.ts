import {PickSong} from '../types';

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
