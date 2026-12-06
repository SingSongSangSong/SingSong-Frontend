import {ChartSong} from '../types/songs';

// 빈 칸(songId 0)을 빼고 앞에서 n곡.
export function firstSongs(pages: ChartSong[][], n: number): ChartSong[] {
  return pages
    .flat()
    .filter(song => song.songId !== 0)
    .slice(0, n);
}
