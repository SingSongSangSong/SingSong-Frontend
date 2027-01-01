import type {StackNavigationProp} from '@react-navigation/stack';
import {appStackNavigations} from '../constants';
import type {AppStackParamList} from '../types';

// 로그인 창을 닫는다. 로그인이 끊겨 연 창이면 밑에 화면이 없다: 로그인했으면 홈, 아니면 새 방문자로 시작한다.
export const leaveLogin = (
  navigation: Pick<
    StackNavigationProp<AppStackParamList>,
    'canGoBack' | 'goBack' | 'replace'
  >,
  loggedIn: boolean,
) => {
  if (navigation.canGoBack()) {
    navigation.goBack();
  } else {
    navigation.replace(
      loggedIn ? appStackNavigations.MAIN : appStackNavigations.SPLASH,
    );
  }
};
