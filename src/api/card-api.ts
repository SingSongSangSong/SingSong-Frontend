import {API_EXPLORE} from '../constants/api';
import type {Lang} from '../i18n';
import {MyCard} from '../types';
import axiosInstance from './axiosIns';

export async function getMyCard(lang: Lang): Promise<MyCard> {
  const res = await axiosInstance.get(API_EXPLORE.ME_CARD, {
    params: lang === 'ko' ? undefined : {lang},
  });
  return res.data.data;
}
