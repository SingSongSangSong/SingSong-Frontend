import AsyncStorage from '@react-native-async-storage/async-storage';
import {ACCESS_TOKEN, REFRESH_TOKEN} from '../constants';
import {t} from '../i18n';
import {navigateToLogin, navigateToSplash} from '../navigations/rootNavigation';
import GuestStore from '../store/GuestStore';
import {forgetConsent} from './forgetConsent';
import {showToast} from './toast';

// 서버가 토큰을 거절한 것만 로그인이 끝난 것이다. 오프라인이나 서버 장애(5xx)로 로그아웃시키지 않는다.
export const isRejected = (e: unknown) =>
  [400, 401].includes(
    (e as {response?: {status: number}})?.response?.status ?? 0,
  );

export const clearSession = async () => {
  await AsyncStorage.removeItem(ACCESS_TOKEN);
  await AsyncStorage.removeItem(REFRESH_TOKEN);
  await forgetConsent();
};

export const tellSessionEnded = () => showToast(t('다시 로그인해 주세요'));

// 앱을 쓰는 중에 토큰이 끝났다. 회원은 다시 로그인하고, 게스트는 조용히 새 방문자가 된다.
export const endSession = async () => {
  await clearSession();
  if (await GuestStore().getGuestState()) {
    navigateToSplash();
    return;
  }
  tellSessionEnded();
  navigateToLogin();
};
