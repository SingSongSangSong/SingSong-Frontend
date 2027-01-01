import {request} from 'react-native-permissions';
import {API_MEMBER} from '../constants/api';
import axiosInstance from './axiosIns';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {getMessaging, getToken} from '@react-native-firebase/messaging';
import {ACCESS_TOKEN, REFRESH_TOKEN} from '../constants';
import {getLang, type Lang} from '../i18n';
import type {PushKinds} from '../store/useReminderStore';
import type {MemberPreference, SingGender, VocalRange} from '../types/userInfo';

// : Promise<Tarot>

export async function getMember() {
  const res = await axiosInstance.get(API_MEMBER.MEMBER);
  return res.data;
}

export async function patchMemberNickname(nickname: string) {
  const res = await axiosInstance.patch(API_MEMBER.NICKNAME, {nickname});
  return res.data;
}

export async function postMemberLoginV2(
  token: string,
  idToken: string,
  provider: string,
  publicKeepList = true, // 새 회원의 첫 보관함. 공개면 약관 화면에서 알린다
) {
  const requestData: any = {
    idToken: idToken,
    provider: provider,
    lang: getLang(), // 알림과 첫 보관함 이름의 언어
  };

  if (provider !== 'Anonymous') {
    requestData.deviceToken = token;
    requestData.publicKeepList = publicKeepList;
  }
  const res = await axiosInstance.post(API_MEMBER.LOGIN, requestData);
  return res.data;
}

// 약관을 마치기 전이라 회원 토큰이 아직 저장돼 있지 않다: 직접 넘겨받는다.
export async function postMemberLoginExtra(
  birthYear: string,
  gender: string,
  accessToken: string,
) {
  const res = await axiosInstance.post(
    API_MEMBER.LOGIN_EXTRA,
    {birthYear, gender},
    {headers: {Authorization: `Bearer ${accessToken}`}},
  );
  return res.data;
}

// 일부 기기·에뮬레이터는 getToken이 안 끝난다. 2초 넘으면 토큰 없이 로그인·로그아웃한다.
export async function getDeviceToken(): Promise<string | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      getToken(getMessaging()),
      new Promise<undefined>(resolve => {
        timer = setTimeout(() => {
          console.warn('FCM 토큰이 2초 안에 안 와 토큰 없이 진행');
          resolve(undefined);
        }, 2000);
      }),
    ]);
  } catch (e) {
    console.warn('FCM 토큰 없이 진행:', e);
  } finally {
    clearTimeout(timer);
  }
}

export async function postMemberLogout() {
  // 서버가 이 토큰을 꺼서, 로그아웃한 회원의 알림이 이 폰에 오지 않는다
  const deviceToken = await getDeviceToken();
  const refreshToken = await AsyncStorage.getItem(REFRESH_TOKEN);
  const res = await axiosInstance.post(API_MEMBER.LOGOUT, {
    refreshToken,
    ...(deviceToken && {deviceToken}),
  });
  await AsyncStorage.removeItem(ACCESS_TOKEN);
  await AsyncStorage.removeItem(REFRESH_TOKEN);
  return res.data;
}

export async function postMemberReissue() {
  const accessToken = await AsyncStorage.getItem(ACCESS_TOKEN);
  const refreshToken = await AsyncStorage.getItem(REFRESH_TOKEN);
  const res = await axiosInstance.post(API_MEMBER.REISSUE, {
    accessToken,
    refreshToken,
  });
  return res.data;
}

export async function postMemberWithdraw() {
  //토큰 삭제 필요
  const refreshToken = await AsyncStorage.getItem(REFRESH_TOKEN);
  const res = await axiosInstance.post(API_MEMBER.WITHDRAW, {
    refreshToken,
  });
  await AsyncStorage.removeItem(ACCESS_TOKEN);
  await AsyncStorage.removeItem(REFRESH_TOKEN);
  return res.data;
}

export async function postBlacklist(memberId: number) {
  const res = await axiosInstance.post(API_MEMBER.BLACKLIST, {memberId});
  return res.data;
}

export async function deleteBlacklist(memberIds: number[]) {
  const res = await axiosInstance.delete(API_MEMBER.BLACKLIST, {
    data: {memberIds},
  });
  return res.data;
}

export async function getBlacklist() {
  const res = await axiosInstance.get(API_MEMBER.BLACKLIST);
  return res.data;
}

export async function getMemberPreference(): Promise<MemberPreference> {
  const res = await axiosInstance.get(API_MEMBER.PREFERENCE);
  return res.data.data;
}

// tags or singGender omitted (key absent) = server keeps the stored value.
export async function putMemberPreference(p: {
  vocalRange: VocalRange | null;
  preferEasy: boolean | null;
  tags?: string[];
  singGender?: SingGender;
}): Promise<void> {
  const body: {
    vocalRange: VocalRange | null;
    preferEasy: boolean | null;
    tags?: string[];
    singGender?: SingGender;
  } = {vocalRange: p.vocalRange, preferEasy: p.preferEasy};
  if (p.tags !== undefined) {
    body.tags = p.tags;
  }
  if (p.singGender !== undefined) {
    body.singGender = p.singGender;
  }
  await axiosInstance.put(API_MEMBER.PREFERENCE, body);
}

export async function putMemberLang(
  deviceToken: string,
  lang: Lang,
): Promise<void> {
  await axiosInstance.put(API_MEMBER.LANG, {deviceToken, lang});
}

// 광고 동의와 종류별 선택. 종류를 안 보내면 서버가 저장된 값을 그대로 둔다.
export type MarketingConsent = {agreed: boolean} & Partial<PushKinds>;

// 저장된 결과를 돌려준다.
export async function putMarketingConsent(
  consent: MarketingConsent,
): Promise<MarketingConsent | undefined> {
  const res = await axiosInstance.put(API_MEMBER.MARKETING_CONSENT, consent);
  return res.data.data;
}

// 서버에 저장된 이 회원의 광고 동의. 저장한 적이 없으면 agreed가 false.
export async function getMarketingConsent(): Promise<
  MarketingConsent | undefined
> {
  const res = await axiosInstance.get(API_MEMBER.MARKETING_CONSENT);
  return res.data.data;
}
