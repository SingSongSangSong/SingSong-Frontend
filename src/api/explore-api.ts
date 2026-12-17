import {API_EXPLORE} from '../constants/api';
import {ExploreResponse} from '../types';
import axiosInstance from './axiosIns';

export async function getExplore(): Promise<ExploreResponse> {
  const res = await axiosInstance.get(API_EXPLORE.EXPLORE);
  return res.data.data;
}

export async function postSing(songId: number) {
  const res = await axiosInstance.post(API_EXPLORE.SING(songId));
  return res.data.data;
}

export async function deleteSing(songId: number) {
  const res = await axiosInstance.delete(API_EXPLORE.SING(songId));
  return res.data.data;
}
