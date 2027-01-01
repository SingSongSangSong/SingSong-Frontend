import {getLang} from '../i18n';
import {API_SONG} from '../constants/api';
import type {SongKind} from '../constants/songKinds';
import {
  ExploreSong,
  GetRcdRecommendationResponse,
  LlmSongResponse,
  NewSong,
  SearchLogResponse,
  Song,
  TagProps,
} from '../types';
import axiosInstance from './axiosIns';

// The server sends `data: []` (not `{songs: []}`) when there are no new songs.
export function toNewSongs(data: unknown): NewSong[] {
  const songs = (data as {songs?: NewSong[] | null} | null | undefined)?.songs;
  return Array.isArray(songs) ? songs : [];
}

export async function getSongsNew(cursor: number, size: number) {
  const params: {cursor?: number; size: number} = {size: size};
  if (cursor !== -1) {
    params.cursor = cursor;
  }
  const res = await axiosInstance.get('v1/songs/new', {
    params,
  });
  return res.data;
}

export async function deleteSongsReviews(songNumber: string) {
  const res = await axiosInstance.delete(API_SONG.SONG_REVIEW(songNumber));
  return res.data;
}

export async function getV2Chart() {
  const res = await axiosInstance.get(API_SONG.SONG_CHART);
  return res.data;
}

export async function getSongReviewOptions() {
  const res = await axiosInstance.get(API_SONG.SONG_REVIEW_OPTIONS);
  return res.data;
}

export async function getSongs(songNumber: string) {
  const res = await axiosInstance.get(API_SONG.SONG_DETAIL(songNumber));
  return res.data;
}

export async function getSongsRelated(
  songNumber: string,
  page: number,
  size: number,
) {
  const res = await axiosInstance.get(API_SONG.SONG_RELATED(songNumber), {
    params: {page, size},
  });

  return res.data;
}

export async function getSongsReviews(songNumber: string) {
  const res = await axiosInstance.get(API_SONG.SONG_REVIEW(songNumber));
  return res.data;
}

export async function putSongReviews(
  songNumber: string,
  songReviewOptionId: number,
) {
  const res = await axiosInstance.put(API_SONG.SONG_REVIEW(songNumber), {
    songReviewOptionId,
  });

  return res.data;
}

export async function getRcdHomeSongs() {
  const res = await axiosInstance.get(API_SONG.SONG_RECOMMEND_HOME);
  return res.data;
}

export async function postRcdHome(tags: TagProps) {
  const res = await axiosInstance.post(API_SONG.SONG_RECOMMEND_HOME, tags);
  return res.data;
}

// 'popular' = 멜론 좋아요 순. 옛 서버는 sort를 무시하고 추천순으로 준다
export type TagSort = 'recommend' | 'popular';
// 옛 서버는 필터를 무시한다. decade 1990 = 1990~1999년
export type TagFilter = {
  noMr?: boolean;
  gender?: 'male' | 'female' | 'mixed';
  decade?: number;
};

export async function postRcdRefreshV2(
  page: number,
  tag: string,
  sort: TagSort = 'recommend',
  filter: TagFilter = {},
) {
  const res = await axiosInstance.post(API_SONG.SONG_RECOMMEND_REFRESH, {
    page,
    tag,
    sort,
    ...filter,
  });
  return res.data;
}

export async function getTags() {
  const res = await axiosInstance.get(API_SONG.SONG_TAG);
  return res.data;
}

export async function getRcdRecommendation(pageId: number) {
  const res = await axiosInstance.get<GetRcdRecommendationResponse>(
    `v2/recommend/recommendation/${pageId}`,
  );
  return res.data;
}

export async function getRcdRecommendationSearchLog() {
  const res = await axiosInstance.get<SearchLogResponse>(
    'v2/recommend/recommendation/searchLog',
  );
  return res.data;
}

// Same Song shape as the AI search result, so no mapping is needed.
// basis: the line the server builds ("발라드·이별 · 남자 노래"), translated by tServer; absent on an old server.
// recent: up to 3 songs the member opened last; absent on an old server.
export async function getSingNow(): Promise<{
  songs: Song[];
  recent?: Song[];
  needsTaste: boolean;
  basis?: string;
}> {
  const res = await axiosInstance.get<{
    data: {
      songs: Song[];
      recent?: Song[];
      needsTaste: boolean;
      basis?: string;
    };
    message: string;
  }>(API_SONG.SING_NOW);
  return res.data.data;
}

// 요즘 많이 부르고 담은 노래: the server sends [] until enough members sang or kept songs.
export async function getPopularSung(): Promise<Song[]> {
  const res = await axiosInstance.get<{data: {songs: Song[]}; message: string}>(
    API_SONG.POPULAR_SUNG,
  );
  return res.data.data.songs;
}

// 고른 1~3곡과 비슷한 노래. 못 찾으면 빈 배열
export async function getSimilarSongs(
  songIds: number[],
  otherArtists: boolean,
): Promise<ExploreSong[]> {
  const res = await axiosInstance.get<{data: {songs: ExploreSong[]}}>(
    API_SONG.SIMILAR,
    {params: {songIds: songIds.join(','), otherArtists}},
  );
  return res.data.data.songs;
}

// 사람이 고른 종류별 대표곡. 종류를 번갈아 준다. 옛 서버에는 없다.
export type StarterSong = Song & {kind: SongKind};

export async function getStarterSongs(
  kinds: SongKind[],
): Promise<StarterSong[]> {
  const res = await axiosInstance.get<{
    data: (Omit<StarterSong, 'singerName'> & {artistName: string})[];
    message: string;
  }>(`${API_SONG.STARTER}?kinds=${kinds.join(',')}`);
  return res.data.data.map(s => ({...s, singerName: s.artistName}));
}

export async function postRcdRecommendationLlm(userInput: string) {
  const res = await axiosInstance.post<LlmSongResponse>(
    'v2/recommend/recommendation/functionCallingWithTypes',
    {userInput, lang: getLang()},
  );
  return res.data;
}

// AI 답(logId)이 좋았는지 남긴다. 다시 보내면 바뀐다
export async function putAiFeedback(
  logId: number,
  good: boolean,
): Promise<void> {
  await axiosInstance.put(
    `v2/recommend/recommendation/searchLog/${logId}/feedback`,
    {good},
  );
}

export async function postAiBonus() {
  const res = await axiosInstance.post<{
    data: {granted: boolean; remaining: number};
    message: string;
  }>('v2/recommend/recommendation/ai-bonus');
  return res.data.data;
}
