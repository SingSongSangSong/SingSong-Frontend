import {API_EXPLORE} from '../constants/api';
import {ExploreSong} from '../types';
import axiosInstance from './axiosIns';

export async function postUnknown(songId: number) {
  const res = await axiosInstance.post(API_EXPLORE.UNKNOWN(songId));
  return res.data.data;
}

export async function deleteUnknown(songId: number) {
  const res = await axiosInstance.delete(API_EXPLORE.UNKNOWN(songId));
  return res.data.data;
}

export async function getUnknownSongs(): Promise<ExploreSong[]> {
  const res = await axiosInstance.get(API_EXPLORE.UNKNOWN_LIST);
  return res.data.data;
}
