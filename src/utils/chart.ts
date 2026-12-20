import {ChartSong} from '../types/songs';

// 빈 칸(songId 0)을 빼고 앞에서 n곡.
export function firstSongs(pages: ChartSong[][], n: number): ChartSong[] {
  return pages
    .flat()
    .filter(song => song.songId !== 0)
    .slice(0, n);
}

// 곡 목록을 size개씩 쪽으로 나눈다. 마지막 쪽은 짧을 수 있다.
export function chunkSongs<T>(songs: T[], size: number): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < songs.length; i += size) {
    pages.push(songs.slice(i, i + size));
  }
  return pages;
}

// 핫 트렌딩 첫 화면: 고른 노래 성별 > 계정 성별(MALE/FEMALE만) > 전체. 서버와 같은 규칙.
export function chartDefaults(
  chartGender: string | undefined,
  ageGroup: string,
  singGender?: 'male' | 'female' | 'any',
): {gender: 'MALE' | 'FEMALE' | 'MIXED'; ageGroup: string} {
  const fromAccount =
    chartGender === 'MALE' || chartGender === 'FEMALE' ? chartGender : 'MIXED';
  const gender =
    singGender === 'male'
      ? 'MALE'
      : singGender === 'female'
      ? 'FEMALE'
      : singGender === 'any'
      ? 'MIXED'
      : fromAccount;
  return {gender, ageGroup: ageGroup || 'ALL'};
}
