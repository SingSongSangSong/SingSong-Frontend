import {API_KONO} from '../constants/api';
import {KonoDetail, KonoList, KonoRatingBody} from '../types';
import {Box} from '../utils/konoGeo';
import axiosInstance from './axiosIns';

// Return the inner data, like game-api.
export async function getKonos(box: Box, coinOnly: boolean): Promise<KonoList> {
  const res = await axiosInstance.get(API_KONO.LIST, {
    params: {...box, ...(coinOnly && {coin: true})},
  });
  return res.data.data;
}

export async function getKono(id: number): Promise<KonoDetail> {
  const res = await axiosInstance.get(API_KONO.DETAIL(id));
  return res.data.data;
}

export async function rateKono(
  id: number,
  body: KonoRatingBody,
): Promise<void> {
  await axiosInstance.put(API_KONO.RATING(id), body);
}
