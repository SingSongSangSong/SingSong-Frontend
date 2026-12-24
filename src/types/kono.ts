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
