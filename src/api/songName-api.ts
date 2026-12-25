import {API_SONG} from '../constants/api';
import type {SongForeignName} from '../types';
import axiosInstance from './axiosIns';

// 최대 100곡. 이름이 하나도 없는 곡은 빠져서 온다.
export async function postSongNames(
  songIds: number[],
): Promise<SongForeignName[]> {
  const res = await axiosInstance.post(API_SONG.SONG_NAMES, {songIds});
  return res.data.data ?? [];
}
