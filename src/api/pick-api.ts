import {API_EXPLORE} from '../constants/api';
import {PickGender, PickGenre, PickSong} from '../types';
import axiosInstance from './axiosIns';

export async function getPick(
  genre: PickGenre,
  gender: PickGender,
): Promise<PickSong[]> {
  const res = await axiosInstance.get(API_EXPLORE.PICK, {
    params: {genre, gender},
  });
  return res.data.data;
}
