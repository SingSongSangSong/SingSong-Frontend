import notifee from 'react-native-notify-kit';
import {t} from '../i18n';

// 서버 FCM과 매니페스트의 기본 채널 id와 같아야 한다.
const NOTIFICATION_CHANNEL_ID = 'default-channel-id';

// 같은 id로 다시 만들면 기존 채널을 그대로 둔다(여러 번 불러도 안전).
const setupNotificationChannel = async (): Promise<void> => {
  await notifee.createChannel({id: NOTIFICATION_CHANNEL_ID, name: t('알림')});
};

export {NOTIFICATION_CHANNEL_ID, setupNotificationChannel};
