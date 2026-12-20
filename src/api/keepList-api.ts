import {API_KEEP_LIST} from '../constants/api';
import {
  ExploreSong,
  KeepListItem,
  KeepListSlots,
  PublicKeepList,
  SimilarPlaylist,
} from '../types';
import axiosInstance from './axiosIns';

export async function getKeepLists(): Promise<KeepListItem[]> {
  const res = await axiosInstance.get(API_KEEP_LIST.LISTS);
  return res.data.data;
}

export async function createKeepList(
  name: string,
  isPublic?: boolean,
): Promise<KeepListItem> {
  const res = await axiosInstance.post(API_KEEP_LIST.LISTS, {name, isPublic});
  return res.data.data;
}

export async function getKeepListSlots(): Promise<KeepListSlots> {
  const res = await axiosInstance.get(API_KEEP_LIST.SLOTS);
  return res.data.data;
}

export async function renameKeepList(
  id: number,
  name?: string,
  isPublic?: boolean,
): Promise<KeepListItem> {
  // 서버는 빈 이름 PATCH를 400으로 거절한다 — 값 있는 필드만 보낸다
  const body: {name?: string; isPublic?: boolean} = {};
  if (name) {
    body.name = name;
  }
  if (isPublic !== undefined) {
    body.isPublic = isPublic;
  }
  const res = await axiosInstance.patch(API_KEEP_LIST.LIST(id), body);
  return res.data.data;
}

export async function deleteKeepList(id: number): Promise<void> {
  await axiosInstance.delete(API_KEEP_LIST.LIST(id));
}

// Same return shape as getKeepV2 ({data: {songs, lastCursor}}) so consumers are interchangeable.
export async function getKeepListSongs(
  id: number,
  filter: string,
  cursor: number,
  size: number,
) {
  const params: {filter: string; cursor?: number; size: number} = {
    filter,
    size,
  };
  if (cursor !== -1) {
    params.cursor = cursor;
  }
  const res = await axiosInstance.get(API_KEEP_LIST.SONGS(id), {params});
  return res.data;
}

export async function addKeepListSongs(id: number, songIds: number[]) {
  await axiosInstance.post(API_KEEP_LIST.SONGS(id), {songIds});
}

export async function removeKeepListSongs(id: number, songIds: number[]) {
  await axiosInstance.delete(API_KEEP_LIST.SONGS(id), {data: {songIds}});
}

export async function getSongKeepLists(songId: number): Promise<number[]> {
  const res = await axiosInstance.get(API_KEEP_LIST.SONG_KEEP_LISTS(songId));
  return res.data.data.keepListIds;
}

export async function getKeepListRecommend(
  id: number,
): Promise<{songs: ExploreSong[]; playlists: SimilarPlaylist[]}> {
  const res = await axiosInstance.get(API_KEEP_LIST.RECOMMEND(id));
  const {songs, playlists} = res.data.data;
  return {songs, playlists: playlists ?? []}; // 옛 서버는 playlists가 없다
}

export async function getPublicKeepLists(
  sort: 'similar' | 'popular',
  offset: number,
): Promise<{lists: PublicKeepList[]; nextOffset: number | null}> {
  const res = await axiosInstance.get(API_KEEP_LIST.PUBLIC, {
    params: {sort, offset},
  });
  return res.data.data;
}

export async function getPublicKeepListSongs(
  id: number,
): Promise<{list: PublicKeepList; songs: ExploreSong[]}> {
  const res = await axiosInstance.get(API_KEEP_LIST.PUBLIC_SONGS(id));
  return res.data.data;
}

// 서버는 body가 없으면 400이라 빈 사유도 항상 보낸다
export async function reportKeepList(id: number, reason: string) {
  await axiosInstance.post(API_KEEP_LIST.PUBLIC_REPORT(id), {reason});
}

export async function likeKeepList(id: number) {
  await axiosInstance.post(API_KEEP_LIST.LIKE(id));
}
