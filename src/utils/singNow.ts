import type {Song} from '../types';

// Song fields stay so the card can open song detail with the same params as other home cards.
export type SingNowItem = Song & {reason?: string; kept: boolean};

const MAX = 30;

// 추천 먼저(보관곡이면 kept 표시), 같은 songId는 한 번, 최대 30개
export const mergeSingNow = (keeps: Song[], recs: Song[]): SingNowItem[] => {
  const seen = new Set<number>();
  const keptIds = new Set(keeps.map(s => s.songId));
  return [
    ...recs.map(s => ({
      ...s,
      reason: s.reasons?.[0],
      kept: keptIds.has(s.songId),
    })),
    ...keeps.map(s => ({...s, kept: true})),
  ]
    .filter(s => !seen.has(s.songId) && !!seen.add(s.songId))
    .slice(0, MAX);
};
