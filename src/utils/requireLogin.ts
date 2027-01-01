import * as amplitude from '@amplitude/analytics-react-native';
import {appStackNavigations} from '../constants';
import {navigationRef} from '../navigations/rootNavigation';
import GuestStore from '../store/GuestStore';

export type LoginWhere =
  | 'keep'
  | 'first_songs'
  | 'keep_list'
  | 'sing'
  | 'my_key'
  | 'review'
  | 'unknown'
  | 'comment'
  | 'post'
  | 'kono_rating'
  | 'list_like'
  | 'my_card'
  | 'setting';

const LOGIN_SCREENS: string[] = [
  appStackNavigations.LOGIN,
  appStackNavigations.EMAIL_LOGIN,
  appStackNavigations.TERMS,
];
const loginOpen = () =>
  navigationRef.getRootState()?.routes.some(r => LOGIN_SCREENS.includes(r.name));

let asking = false;

// 회원이 아니면 로그인 창을 지금 화면 위에 열고 닫힐 때까지 기다린다. 하던 일을 계속해도 되면 true.
// 닫기 단추·뒤로 가기·밀어서 닫기를 모두 잡으려고 화면이 아니라 스택을 본다.
export const requireLogin = async (where: LoginWhere): Promise<boolean> => {
  const {getGuestState} = GuestStore();
  if (!(await getGuestState())) {
    return true;
  }
  if (asking || !navigationRef.isReady()) {
    return false; // 창은 하나만: 두 번째 누름은 버린다
  }
  asking = true;
  try {
    amplitude.track('login_prompt_shown', {where});
    const closed = new Promise<void>(resolve => {
      const off = navigationRef.addListener('state', () => {
        if (!loginOpen()) {
          off();
          resolve();
        }
      });
    });
    navigationRef.navigate(appStackNavigations.LOGIN, {where});
    await closed;
    const loggedIn = !(await getGuestState());
    if (!loggedIn) {
      amplitude.track('login_prompt_closed', {where});
    }
    return loggedIn;
  } finally {
    asking = false;
  }
};
