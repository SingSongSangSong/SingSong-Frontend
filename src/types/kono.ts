export type KonoItem = 'mic' | 'echo' | 'sound' | 'clean' | 'newSongs' | 'wait';

export type KonoMachine = 'TJ' | 'KY' | 'BOTH';

// 천 원에 몇 곡. 4는 4곡 이상, 0은 시간제
export type KonoSongsPer1000 = 0 | 1 | 2 | 3 | 4;

export interface KonoPin {
  konoId: number;
  name: string;
  lat: number;
  lng: number;
  coin: boolean | null;
  rated: boolean;
}

export interface KonoList {
  konos: KonoPin[];
  truncated: boolean;
}

// 코노 지도에 7일 떠 있는 노래. 누가 언제 불렀는지는 오지 않는다
export interface KonoSong {
  songId: number;
  songNumber: number; // 0이면 번호를 모른다
  songName: string;
  artistName: string;
  mine: boolean;
}

export type KonoSongSpot = KonoPin & {songs: KonoSong[]};

export interface KonoSongs {
  konos: KonoSongSpot[];
  nearest: {lat: number; lng: number} | null; // 범위 안에 없을 때 가장 가까운 곳
}

export interface KonoRatingItem {
  avg: number | null;
  count: number;
}

export interface KonoDetail {
  konoId: number;
  name: string;
  address: string;
  coin: boolean | null;
  raters: number;
  ratings: Record<KonoItem, KonoRatingItem>;
  machine: KonoMachine | null;
  songsPer1000?: KonoSongsPer1000 | null; // 옛 서버는 안 보낸다
  phone: string | null;
  placeUrl: string | null;
}

export type KonoRatingBody = Partial<Record<KonoItem, 1 | 2 | 3>> & {
  machine?: KonoMachine;
  isCoin?: boolean;
  songsPer1000?: KonoSongsPer1000;
};
