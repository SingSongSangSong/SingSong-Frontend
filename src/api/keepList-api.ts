import {API_KEEP_LIST} from '../constants/api';
import {ExploreSong, KeepListItem, KeepListSlots} from '../types';
import axiosInstance from './axiosIns';

export async function getKeepLists(): Promise<KeepListItem[]> {
  const res = await axiosInstance.get(API_KEEP_LIST.LISTS);
  return res.data.data;
}

export async function createKeepList(name: string): Promise<KeepListItem> {
  const res = await axiosInstance.post(API_KEEP_LIST.LISTS, {name});
  return res.data.data;
}

export async function getKeepListSlots(): Promise<KeepListSlots> {
  const res = await axiosInstance.get(API_KEEP_LIST.SLOTS);
  return res.data.data;
}

export async function renameKeepList(
  id: number,
  name: string,
): Promise<KeepListItem> {
  const res = await axiosInstance.patch(API_KEEP_LIST.LIST(id), {name});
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

export async function getKeepListRecommend(id: number): Promise<ExploreSong[]> {
  const res = await axiosInstance.get(API_KEEP_LIST.RECOMMEND(id));
  return res.data.data.songs;
}
