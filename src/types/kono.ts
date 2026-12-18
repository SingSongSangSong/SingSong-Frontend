export type KonoItem = 'mic' | 'echo' | 'sound' | 'clean' | 'newSongs' | 'wait';

export type KonoMachine = 'TJ' | 'KY' | 'BOTH';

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
  phone: string | null;
  placeUrl: string | null;
}

export type KonoRatingBody = Partial<Record<KonoItem, 1 | 2 | 3>> & {
  machine?: KonoMachine;
  isCoin?: boolean;
};
