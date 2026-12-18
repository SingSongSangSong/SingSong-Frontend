import {API_EXPLORE} from '../constants/api';
import {MyCard} from '../types';
import axiosInstance from './axiosIns';

export async function getMyCard(): Promise<MyCard> {
  const res = await axiosInstance.get(API_EXPLORE.ME_CARD);
  return res.data.data;
}
