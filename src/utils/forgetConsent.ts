import AsyncStorage from '@react-native-async-storage/async-storage';
import notifee from 'react-native-notify-kit';
import useReminderStore from '../store/useReminderStore';

export const CONSENT_KEY = 'REMINDER_CONSENT';
export const UNSYNCED_KEY = 'REMINDER_CONSENT_UNSYNCED';

// 세션이 끝나 로그인 화면으로 갈 때: 다음에 로그인하는 사람이 다를 수 있어 이 폰의 동의 기록을 지운다.
// 토큰이 죽어 서버엔 못 보낸다. 다음 로그인 때 그 회원의 서버 동의를 다시 읽는다.
// reminder.ts를 부르지 않는다: reminder → member-api → axiosIns로 돌아와 순환한다.
export const forgetConsent = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(CONSENT_KEY);
    await AsyncStorage.removeItem(UNSYNCED_KEY);
    useReminderStore.setState({agreed: false});
    await notifee.cancelTriggerNotifications();
  } catch (e) {
    console.warn('알림 동의 지우기 실패:', e);
  }
};
