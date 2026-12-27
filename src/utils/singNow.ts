import type {Song} from '../types';

// Song fields stay so the card can open song detail with the same params as other home cards.
export type SingNowSource = 'recent' | 'recommend' | 'keep';
export type SingNowItem = Song & {
  reason?: string;
  kept: boolean;
  source?: SingNowSource;
};

const MAX = 30;

// 최근 본 곡, 추천, 보관곡 순서(보관곡이면 kept 표시), 같은 songId는 한 번, 최대 30개
export const mergeSingNow = (
  keeps: Song[],
  recs: Song[],
  recent: Song[] = [],
): SingNowItem[] => {
  const seen = new Set<number>();
  const keptIds = new Set(keeps.map(s => s.songId));
  const picked = (songs: Song[], source: SingNowSource): SingNowItem[] =>
    songs.map(s => ({
      ...s,
      reason: s.reasons?.[0],
      kept: keptIds.has(s.songId),
      source,
    }));
  return [
    ...picked(recent, 'recent'),
    ...picked(recs, 'recommend'),
    ...keeps.map(s => ({...s, kept: true, source: 'keep' as const})),
  ]
    .filter(s => !seen.has(s.songId) && !!seen.add(s.songId))
    .slice(0, MAX);
};
