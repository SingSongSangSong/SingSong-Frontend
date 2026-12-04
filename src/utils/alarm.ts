import notifee, {AlarmType, TriggerType} from 'react-native-notify-kit';
import {alarmDays, alarmMessages} from '../constants/alarm';
import {NOTIFICATION_CHANNEL_ID, setupNotificationChannel} from './notification';

const DAY_MS = 24 * 60 * 60 * 1000;

// 재방문 알림. 고정 id라 다시 예약하면 이전 예약을 덮어쓴다.
const scheduleReminders = async () => {
  await setupNotificationChannel();
  const now = Date.now();
  await Promise.all(
    alarmMessages.map((alarm, index) =>
      notifee.createTriggerNotification(
        {
          id: `revisit-reminder-${index}`,
          title: alarm.title,
          body: alarm.message,
          android: {
            channelId: NOTIFICATION_CHANNEL_ID,
            pressAction: {id: 'default'},
          },
        },
        {
          type: TriggerType.TIMESTAMP,
          timestamp: now + alarmDays[index] * DAY_MS,
          // 부정확 알람: SCHEDULE_EXACT_ALARM 권한 없이 예약한다.
          alarmManager: {type: AlarmType.SET_AND_ALLOW_WHILE_IDLE},
        },
      ),
    ),
  );
};

const scheduleNotification = () => {
  scheduleReminders().catch(error =>
    console.warn('재방문 알림 예약 실패:', error),
  );
};

export {scheduleNotification};
