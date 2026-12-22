export type SongRequestLink = {
  url: string;
  displayName: string;
  isOpen: boolean;
};
export type SongRequestItem = {
  requestId: number;
  nickname: string;
  createdAt: string;
};
export type RequestedSong = {
  songId: number;
  songNumber: number;
  songName: string;
  singerName: string;
  album: string;
  requests: SongRequestItem[]; // 최근 순
};
export type SongRequests = {
  link: SongRequestLink | null; // 아직 안 만들었으면 null
  songs: RequestedSong[];
};
