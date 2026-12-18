export type VideoKind = 'lyrics' | 'tj';

export function videoPlan(
  lyricsId?: string,
  tjId?: string,
): {initial: VideoKind | null; canSwitch: boolean} {
  const initial = lyricsId ? 'lyrics' : tjId ? 'tj' : null;
  return {initial, canSwitch: !!lyricsId && !!tjId};
}

export const youtubeSearchUrl = (title: string, artist: string) =>
  'https://www.youtube.com/results?search_query=' +
  encodeURIComponent(`${title} ${artist}`);
