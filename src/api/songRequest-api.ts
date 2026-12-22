import {API_SONG_REQUEST} from '../constants/api';
import {SongRequestLink, SongRequests} from '../types';
import axiosInstance from './axiosIns';

export async function getSongRequests(): Promise<SongRequests> {
  const res = await axiosInstance.get(API_SONG_REQUEST.LIST);
  return res.data.data;
}

// 처음 만들 때는 displayName이 꼭 있어야 한다.
export async function putSongRequestLink(body: {
  displayName?: string;
  isOpen?: boolean;
}): Promise<SongRequestLink> {
  const res = await axiosInstance.put(API_SONG_REQUEST.LINK, body);
  return res.data.data;
}

export async function rotateSongRequestLink(): Promise<SongRequestLink> {
  const res = await axiosInstance.post(API_SONG_REQUEST.ROTATE);
  return res.data.data;
}

export async function doneSongRequest(songId: number): Promise<void> {
  await axiosInstance.post(API_SONG_REQUEST.DONE(songId));
}

export async function reportSongRequest(requestId: number): Promise<void> {
  await axiosInstance.post(API_SONG_REQUEST.REPORT(requestId));
}

export async function clearSongRequestBlocks(): Promise<void> {
  await axiosInstance.delete(API_SONG_REQUEST.BLOCKS);
}

// 받은 신청을 모두 뺀다.
export async function clearSongRequests(): Promise<void> {
  await axiosInstance.delete(API_SONG_REQUEST.LIST);
}
