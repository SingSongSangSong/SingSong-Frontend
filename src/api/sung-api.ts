import {API_EXPLORE} from '../constants/api';
import {SungSong} from '../types';
import axiosInstance from './axiosIns';

export async function getSungSongs(): Promise<SungSong[]> {
  const res = await axiosInstance.get(API_EXPLORE.SUNG);
  return res.data.data;
}

// 새로 적힌 곡 수를 돌려준다(방금 적은 곡은 서버가 건너뛴다)
export async function postSungSongs(songIds: number[]): Promise<number> {
  const res = await axiosInstance.post(API_EXPLORE.SUNG, {songIds});
  return res.data.data.added;
}

export async function deleteSungSong(sungId: number) {
  await axiosInstance.delete(API_EXPLORE.SUNG_ONE(sungId));
}

export async function putMyKey(songId: number, key: number | null) {
  await axiosInstance.put(API_EXPLORE.MY_KEY(songId), {key});
}
