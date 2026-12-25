import * as amplitude from '@amplitude/analytics-react-native';

type PushMessage = {
  messageId?: string;
  data?: {[key: string]: unknown};
} | null;

const tracked = new Set<string>();

// 서버 푸시를 누른 것만 센다. 여는 것은 App.tsx가 한다.
export const trackPushOpen = (remoteMessage: PushMessage): void => {
  const {messageId, data} = remoteMessage ?? {};
  if (typeof data?.deepLink !== 'string') {
    return;
  }
  if (messageId) {
    if (tracked.has(messageId)) {
      return;
    }
    tracked.add(messageId);
  }
  amplitude.track('push_open', {kind: data.kind ?? null});
};
