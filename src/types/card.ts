export type MyCard = {
  ready: boolean;
  nickname: string;
  oneLine: string;
  genres: {name: string; ratio: number}[];
  artists: string[];
  topSongs: {
    songId: number;
    songName: string;
    singerName: string;
    album: string;
  }[];
  sungCount: number;
  keptCount: number;
};
