import {Song} from './songs';

export interface KeepListItem {
  keepListId: number;
  name: string;
  songCount: number;
  covers: string[];
  isDefault: boolean;
}

// 보관함 한도: 1 + 평가한 코노 수 / konosPerSlot (서버가 정한다)
export interface KeepListSlots {
  used: number;
  allowed: number;
  ratedKonos: number;
  konosPerSlot: number;
  nextSlotIn: number;
}

export type ExploreSong = Song & {
  reasons?: string[];
  isSungToday: boolean;
  isKeep: boolean;
};

export type SeedKind = 'sung' | 'recent' | 'taste' | 'popular';

export interface ExploreResponse {
  sungToday: ExploreSong[];
  seedKind: SeedKind;
  next: ExploreSong[];
  keepLists: {keepListId: number; name: string; songs: ExploreSong[]}[];
}
