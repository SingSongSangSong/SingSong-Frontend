import {Song} from './songs';

export interface KeepListItem {
  keepListId: number;
  name: string;
  songCount: number;
  covers: string[];
  isDefault: boolean;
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
