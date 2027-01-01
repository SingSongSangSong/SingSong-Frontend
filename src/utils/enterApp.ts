import type {StackNavigationProp} from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {appStackNavigations, REFRESH_TOKEN} from '../constants';
import GuestStore from '../store/GuestStore';
import type {AppStackParamList} from '../types';
import {saveGuestSongs, sendGuestSongs} from './guestSongs';
import {startVisitor} from './login';
import {tellSessionEnded} from './session';

const ONBOARDING_SEEN = 'ONBOARDING_SEEN';

export type Entry = 'home' | 'login' | 'visitor';

// 켰을 때 어디로 갈지: 쓰던 사람은 홈, 로그인이 끝난 회원은 로그인, 나머지는 로그인하지 않은 새 방문자.
export const checkEntry = async (
  isValidToken: () => Promise<boolean>,
): Promise<Entry> => {
  const had = await AsyncStorage.getItem(REFRESH_TOKEN); // 확인하면서 지워질 수 있어 먼저 읽는다
  if (had) {
    await AsyncStorage.setItem(ONBOARDING_SEEN, '1');
  }
  if (await isValidToken()) {
    return 'home';
  }
  return had && !(await GuestStore().getGuestState()) ? 'login' : 'visitor';
};

export const enterApp = async (
  navigation: Pick<StackNavigationProp<AppStackParamList>, 'replace'>,
  entry: Entry,
) => {
  if (entry === 'login') {
    tellSessionEnded();
    navigation.replace(appStackNavigations.LOGIN);
    return;
  }
  if (entry === 'home') {
    // 기다리지 않는다: 실패하면 다음에 켤 때 다시 한다
    ((await GuestStore().getGuestState())
      ? saveGuestSongs()
      : sendGuestSongs()
    ).catch(e => console.warn('담은 곡 적어 두기 실패:', e));
  } else {
    await startVisitor();
    if (!(await AsyncStorage.getItem(ONBOARDING_SEEN))) {
      await AsyncStorage.setItem(ONBOARDING_SEEN, '1');
      navigation.replace(appStackNavigations.ONBOARDING, {from: 'signup'});
      return;
    }
  }
  navigation.replace(appStackNavigations.MAIN);
};
