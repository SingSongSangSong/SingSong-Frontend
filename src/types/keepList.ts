import {Song} from './songs';

export interface KeepListItem {
  keepListId: number;
  name: string;
  songCount: number;
  covers: string[];
  isDefault: boolean;
  isPublic: boolean;
}

export interface PublicKeepList {
  keepListId: number;
  name: string;
  nickname: string;
  memberId: number;
  songCount: number;
  likes: number;
  liked: boolean;
  covers: string[];
}

export interface SimilarPlaylist {
  kind: 'weekly' | 'user';
  id: number;
  title: string;
  nickname?: string;
  songCount: number;
  covers: string[];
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
  // 오늘 부른 곡(최근 앞 6곡)마다 비슷한 곡. 옛 서버는 없음
  sungSimilar?: {songId: number; songs: ExploreSong[]}[];
  keepLists: {keepListId: number; name: string; songs: ExploreSong[]}[];
}
