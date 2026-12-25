import AsyncStorage from '@react-native-async-storage/async-storage';
import {getMessaging, getToken} from '@react-native-firebase/messaging';
import {putMemberLang} from '../api/member-api';
import {getLang} from '../i18n';

const SENT = 'SENT_LANG';

// 이 폰에 보낼 알림의 언어를 서버에 알린다. 언어나 알림 토큰이 바뀌었을 때만 보내고, 못 보내면 다음에 다시 보낸다.
export const sendLang = async (): Promise<void> => {
  try {
    if ((await AsyncStorage.getItem('isGuest')) === 'true') {
      return;
    }
    const lang = getLang();
    const token = await getToken(getMessaging());
    const now = `${lang} ${token}`;
    if ((await AsyncStorage.getItem(SENT)) === now) {
      return;
    }
    await putMemberLang(token, lang);
    await AsyncStorage.setItem(SENT, now);
  } catch (e) {
    console.warn('앱 언어 보내기 실패:', e);
  }
};
