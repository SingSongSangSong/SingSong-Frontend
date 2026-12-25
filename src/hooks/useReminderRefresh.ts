import {useEffect} from 'react';
import {AppState} from 'react-native';
import {refreshReminders} from '../utils/reminder';

// 메인 탭에서만 쓴다: 로그인 화면에서는 담은 곡을 부를 수 없다.
const useReminderRefresh = () => {
  useEffect(() => {
    refreshReminders();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        refreshReminders();
      }
    });
    return () => subscription.remove();
  }, []);
};

export default useReminderRefresh;
