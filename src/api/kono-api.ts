import {API_KONO, API_MEMBER} from '../constants/api';
import {KonoDetail, KonoList, KonoRatingBody, KonoSongs} from '../types';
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

// 내가 이 코노를 한 번이라도 평가했는지. 홈 평가 카드가 다시 묻지 않게.
export async function getMyKonoRating(id: number): Promise<boolean> {
  const res = await axiosInstance.get(API_KONO.RATING(id));
  return res.data.data.rated;
}

export async function rateKono(
  id: number,
  body: KonoRatingBody,
): Promise<void> {
  await axiosInstance.put(API_KONO.RATING(id), body);
}

export async function getKonoSongs(box: Box): Promise<KonoSongs> {
  const res = await axiosInstance.get(API_KONO.SONGS, {params: box});
  return res.data.data;
}

// 코노 번호는 접속 기록에 남지 않게 주소가 아니라 본문으로 보낸다
export async function floatKonoSong(
  konoId: number,
  songId: number,
  on: boolean,
): Promise<void> {
  await axiosInstance.put(API_KONO.SONGS, {konoId, songId, on});
}

export async function pickKonoSong(
  konoId: number,
  songId: number,
): Promise<void> {
  await axiosInstance.post(API_KONO.SONG_PICK, {konoId, songId});
}

export async function getLocationConsent(): Promise<boolean> {
  const res = await axiosInstance.get(API_MEMBER.LOCATION_CONSENT);
  return res.data.data.agreed;
}

// false면 서버가 띄운 노래도 함께 지운다
export async function putLocationConsent(agreed: boolean): Promise<void> {
  await axiosInstance.put(API_MEMBER.LOCATION_CONSENT, {agreed});
}
