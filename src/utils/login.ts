import * as amplitude from '@amplitude/analytics-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getDeviceToken,
  getMember,
  getMemberPreference,
  postMemberLoginExtra,
  postMemberLoginV2,
  putMemberPreference,
} from '../api/member-api';
import queryClient from '../api/queryClient';
import {ACCESS_TOKEN, REFRESH_TOKEN} from '../constants';
import GuestStore from '../store/GuestStore';
import useKeepListsStore from '../store/useKeepListsStore';
import useKeepV2Store from '../store/useKeepV2Store';
import useMemberStore from '../store/useMemberStore';
import type {MemberPreference} from '../types/userInfo';
import {
  claimGuestSongs,
  dropClaimedSongs,
  memberIdOf,
  saveGuestSongs,
  sendGuestSongs,
} from './guestSongs';
import {resendConsentAfterLogin} from './reminder';

// 약관을 안 마친 회원: {회원 번호: 첫 보관함이 공개인지}. 서버는 첫 로그인에만 약관이 필요하다고 알려 준다.
const TERMS_LEFT = 'TERMS_LEFT';
const readTermsLeft = async (): Promise<Record<string, boolean>> =>
  JSON.parse((await AsyncStorage.getItem(TERMS_LEFT)) || '{}');

type Held = {
  accessToken: string;
  refreshToken: string;
  provider: string;
  where: string;
  isNew: boolean;
  taste?: MemberPreference; // 방문자 때 고른 취향
};
// 약관까지 마쳐야 로그인이다. 그전에는 회원 토큰을 여기에만 둔다.
let held: Held | null = null;

const setTokens = async (accessToken: string, refreshToken: string) => {
  await AsyncStorage.setItem(ACCESS_TOKEN, accessToken);
  await AsyncStorage.setItem(REFRESH_TOKEN, refreshToken);
};

const resetStores = () => {
  useMemberStore.getState().clearMemberInfo();
  useKeepV2Store.getState().resetKeepList();
  useKeepV2Store.getState().setIsInitialized(false); // 보관함을 다시 받는다
  useKeepListsStore.getState().reset();
};

export const beginMemberLogin = async (
  provider: string,
  idToken: string,
  where: string,
): Promise<{terms: boolean; publicKeep: boolean}> => {
  held = null;
  const guest = await GuestStore().getGuestState();
  const songs = guest ? await saveGuestSongs() : [];
  const taste = guest
    ? await getMemberPreference().catch(() => undefined)
    : undefined;
  const {data} = await postMemberLoginV2(
    (await getDeviceToken()) ?? '',
    idToken,
    provider,
    songs.length === 0, // 게스트 보관함은 비공개였다: 옮긴 곡이 몰래 공개되지 않게
  );
  const id = memberIdOf(data.accessToken);
  const left = await readTermsLeft();
  if (data.isInfoRequired) {
    left[id] = songs.length === 0;
    await AsyncStorage.setItem(TERMS_LEFT, JSON.stringify(left));
  }
  held = {
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    provider,
    where,
    isNew: data.isInfoRequired,
    taste,
  };
  return {terms: id in left, publicKeep: left[id] ?? false};
};

export const saveProfile = async (birthYear: string, gender: string) => {
  if (!held) {
    throw new Error('no login in progress');
  }
  await postMemberLoginExtra(birthYear, gender, held.accessToken);
};

const carryTaste = async (taste?: MemberPreference) => {
  if (!taste?.answered) {
    return;
  }
  try {
    if (!(await getMemberPreference()).answered) {
      await putMemberPreference({
        vocalRange: taste.vocalRange,
        preferEasy: taste.preferEasy,
        tags: taste.tags,
        ...(taste.singGenderChosen &&
          taste.singGender && {singGender: taste.singGender}),
      });
    }
  } catch (e) {
    console.warn('취향 옮기기 실패:', e);
  }
};

export const finishMemberLogin = async (): Promise<void> => {
  if (!held) {
    throw new Error('no login in progress');
  }
  const {accessToken, refreshToken, provider, where, isNew, taste} = held;
  const {[memberIdOf(accessToken)]: _, ...left} = await readTermsLeft();
  await AsyncStorage.setItem(TERMS_LEFT, JSON.stringify(left));
  await setTokens(accessToken, refreshToken);
  resetStores();
  useMemberStore.getState().setProvider(provider);
  await GuestStore().setGuestState(false);
  held = null; // 여기까지 못 오면 다시 누를 수 있다
  await resendConsentAfterLogin();
  await claimGuestSongs();
  await Promise.all([sendGuestSongs(), carryTaste(taste)]);
  // 밑에 깔린 화면은 그대로 두고 내용만 회원 것으로 다시 받는다
  queryClient.removeQueries({type: 'inactive'});
  queryClient.invalidateQueries();
  getMember()
    .then(res => useMemberStore.getState().setMemberInfo(res.data))
    .catch(e => console.warn('회원 정보 읽기 실패:', e));
  amplitude.track('login_success', {provider, where, new: isNew});
};

// 로그인하지 않은 사람. 추천·검색이 회원 번호를 요구해 서버에 게스트를 만든다.
export const startVisitor = async (): Promise<void> => {
  const {data} = await postMemberLoginV2('', '', 'Anonymous');
  await setTokens(data.accessToken, data.refreshToken);
  resetStores();
  useMemberStore.getState().clearProvider();
  queryClient.clear();
  await GuestStore().setGuestState(true);
  await dropClaimedSongs();
  await resendConsentAfterLogin();
};
