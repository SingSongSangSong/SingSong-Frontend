import type {Song} from '../types';

// Song fields stay so the card can open song detail with the same params as other home cards.
export type SingNowItem = Song & {reason?: string; kept: boolean};

const MAX = 30;

// 보관곡 먼저, 같은 songId는 한 번, 최대 30개
export const mergeSingNow = (keeps: Song[], recs: Song[]): SingNowItem[] => {
  const seen = new Set<number>();
  return [
    ...keeps.map(s => ({...s, kept: true})),
    ...recs.map(s => ({...s, reason: s.reasons?.[0], kept: false})),
  ]
    .filter(s => !seen.has(s.songId) && !!seen.add(s.songId))
    .slice(0, MAX);
};
