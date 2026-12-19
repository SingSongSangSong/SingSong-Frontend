export type PickGenre =
  | 'all'
  | 'ballad'
  | 'dance'
  | 'hiphop'
  | 'rnb'
  | 'rock'
  | 'trot'
  | 'pop'
  | 'jpop';
export type PickGender = 'male' | 'female' | 'any';

export interface PickSong {
  rank: number;
  songId: number;
  songName: string;
  singerName: string;
  songNumber: number;
  album: string;
}
