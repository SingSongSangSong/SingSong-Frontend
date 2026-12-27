import * as amplitude from '@amplitude/analytics-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Alert} from 'react-native';
import notifee, {
  AlarmType,
  AuthorizationStatus,
  Event,
  EventType,
  TriggerType,
} from 'react-native-notify-kit';
import {openSettings} from 'react-native-permissions';
import {getKeepV2} from '../api/keep-api';
import {
  getMarketingConsent,
  type MarketingConsent,
  putMarketingConsent,
} from '../api/member-api';
import {
  homeStackNavigations,
  keepStackNavigations,
  searchStackNavigations,
} from '../constants';
import useDeeplinkStore from '../store/useDeeplinkStore';
import useKeepPickerStore from '../store/useKeepPickerStore';
import useReminderStore, {
  ALL_KINDS,
  type PushKinds,
} from '../store/useReminderStore';
import {KeepSongV2} from '../types';
import {
  NOTIFICATION_CHANNEL_ID,
  setupNotificationChannel,
} from './notification';
import {CONSENT_KEY, UNSYNCED_KEY, writeConsent} from './forgetConsent';
import {buildReminders} from './reminderPlan';
import {showToast} from './toast';
import {loadSongNames, shownSong} from '../hooks/useSongName';
import {useLangStore} from '../store/useLangStore';
import {getLang, localDate, msg, t} from '../i18n';

type Consent = {
  agreed: boolean;
  at: string;
  kinds?: Partial<PushKinds>; // 서버가 마지막으로 알려 준 값
  changed?: Partial<PushKinds>; // 바꾸고 아직 못 보낸 값. 바꾼 것만 보내야 다른 폰의 선택을 덮지 않는다
};

const ID_PREFIX = 'revisit-';
const CATEGORY_ID = 'revisit';
const STOP = {id: 'stop', title: msg('무료 수신거부')};
const SYNC_WAIT_MS = 3000; // 로그아웃·수신거부가 서버를 기다리는 최대 시간
const SHEET_CLOSE_MS = 600; // 창이 닫히는 애니메이션이 끝날 때까지
const LEGACY_IDS = [0, 1, 2, 3, 4].map(i => `revisit-reminder-${i}`);

export const loadConsent = async (): Promise<Consent | null> => {
  let consent: Consent | null = null;
  try {
    consent = JSON.parse((await AsyncStorage.getItem(CONSENT_KEY)) || 'null');
  } catch (e) {
    console.warn('알림 동의 읽기 실패:', e); // 못 읽으면 동의 안 한 것으로 본다
  }
  useReminderStore.setState({
    agreed: consent?.agreed === true,
    kinds: {...ALL_KINDS, ...consent?.kinds, ...consent?.changed},
  });
  return consent;
};

const wantsWeekend = async () =>
  (await loadConsent())?.agreed === true &&
  useReminderStore.getState().kinds.weekend;

// 종류가 없는 응답이면 빈 값: 폰에서 고른 값을 지우지 않는다.
const pickKinds = (from?: MarketingConsent | null): Partial<PushKinds> =>
  typeof from?.weekend === 'boolean'
    ? {
        newSong: from.newSong,
        peerChart: from.peerChart,
        weekend: from.weekend,
      }
    : {};

const sendConsent = async () => {
  if (!(await AsyncStorage.getItem(UNSYNCED_KEY))) {
    return;
  }
  const sent = await AsyncStorage.getItem(CONSENT_KEY);
  const consent = await loadConsent();
  const saved =
    consent &&
    (await putMarketingConsent({agreed: consent.agreed, ...consent.changed}));
  await writeConsent(async () => {
    // 보내는 사이에 답이 바뀌었으면 표시를 남겨 새 답도 보낸다.
    if ((await AsyncStorage.getItem(CONSENT_KEY)) !== sent) {
      return;
    }
    if (consent) {
      const {changed, ...rest} = consent;
      const kinds = {...consent.kinds, ...changed, ...pickKinds(saved)};
      await AsyncStorage.setItem(CONSENT_KEY, JSON.stringify({...rest, kinds}));
    }
    await AsyncStorage.removeItem(UNSYNCED_KEY);
  });
  // 서버에 주말 알림을 꺼 둔 회원이면 방금 넣은 예약을 지운다.
  if (consent?.agreed && !(await wantsWeekend())) {
    await cancelAll();
  }
};

let syncing = Promise.resolve();

// 서버에 못 보낸 답을 보낸다. 한 줄로 세워 늦게 간 옛 답이 새 답을 덮지 않게 한다.
export const syncConsent = (): Promise<void> =>
  (syncing = syncing
    .then(sendConsent)
    .catch(e => console.warn('알림 동의 서버 저장 실패:', e)));

// 로그아웃·알림 수신거부에서 쓴다: 못 보낸 답을 보내되 오래 붙잡지 않는다. 실패해도 던지지 않는다.
export const flushConsent = async (): Promise<void> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    syncConsent(),
    new Promise<void>(resolve => (timer = setTimeout(resolve, SYNC_WAIT_MS))),
  ]);
  clearTimeout(timer);
};

const storeAnswer = async (consent: Consent) => {
  await AsyncStorage.setItem(CONSENT_KEY, JSON.stringify(consent));
  await loadConsent();
  // 표시를 먼저 남기면 보내다 앱이 꺼져도 다음에 다시 보낸다.
  await AsyncStorage.setItem(UNSYNCED_KEY, '1').catch(e =>
    console.warn('알림 동의 표시 실패:', e),
  );
};

const saveConsent = async (agreed: boolean, now = new Date()) => {
  await writeConsent(() => storeAnswer({agreed, at: now.toISOString()}));
  // 기다리지 않는다: 느린 서버가 권한 창이나 수신거부를 붙잡으면 안 된다.
  syncConsent();
};

let clears = 0; // 로그아웃 횟수: 서버를 기다리는 사이 로그아웃했는지 본다

// 폰에 기록이 없으면(다시 로그인·다른 폰) 서버 동의를 폰에만 적는다. 서버에 다시 보내지 않고, 거부·실패면 그대로 둬 나중에 묻는다.
const restoreConsent = async (now: Date) => {
  if (await loadConsent()) {
    return;
  }
  const clearsBefore = clears;
  const server = await getMarketingConsent().catch(() => undefined);
  // 기다리는 사이에 답했거나 로그아웃했으면 그쪽이 우선이다.
  if (
    server?.agreed &&
    clears === clearsBefore &&
    !(await AsyncStorage.getItem(CONSENT_KEY))
  ) {
    await AsyncStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({
        agreed: true,
        at: now.toISOString(),
        kinds: pickKinds(server),
      }),
    );
  }
};

// 로그인한 뒤 부른다: 로그인 전에 한 답을 새 회원 것으로 다음에 보낸다.
export const resendConsentAfterLogin = async (): Promise<void> => {
  try {
    if (await AsyncStorage.getItem(CONSENT_KEY)) {
      await AsyncStorage.setItem(UNSYNCED_KEY, '1');
    }
  } catch (e) {
    console.warn('알림 동의 표시 실패:', e);
  }
};

const resultText = (agreed: boolean, now: Date) => {
  const date =
    getLang() === 'ko'
      ? `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일`
      : localDate(now, true);
  return agreed
    ? t('싱송생송 · {date} 광고성 정보 수신에 동의했어요', {date})
    : t('싱송생송 · {date} 광고성 정보 수신을 거부했어요', {date});
};

// 예약 알림을 쓰는 곳은 여기뿐이라 전부 지운다.
const cancelAll = () => notifee.cancelTriggerNotifications();

// 앱을 열 때마다 앞으로 2주치를 다시 예약한다.
// 곡을 받거나 예약을 넣는 사이에 꺼질 수 있어 동의를 세 번 본다. 잠금은 쓰지 않는다:
// 수신거부 버튼 처리가 네트워크를 기다리면 iOS가 앱을 끊는다.
export const refreshReminders = async (now = new Date()): Promise<void> => {
  syncConsent(); // 아래에서 일찍 끝나도 다시 보낸다
  try {
    await restoreConsent(now);
    if (!(await wantsWeekend())) {
      return await cancelAll();
    }
    let names: string[] = [];
    try {
      const res = await getKeepV2('recent', -1, 4);
      const kept: KeepSongV2[] = res.data.songs;
      await loadSongNames(kept.map(s => s.songId));
      names = kept.map(
        s => shownSong(s.songId, s.songName, s.singerName).title,
      );
    } catch {
      const ids = await notifee.getTriggerNotificationIds();
      if (ids.length > 0) {
        return; // 곡을 못 받으면 이미 있는 예약을 그대로 둔다
      }
    }
    if (!(await wantsWeekend())) {
      return await cancelAll();
    }
    await setupNotificationChannel();
    await cancelAll();
    await Promise.all(
      buildReminders(now, names).map(r =>
        notifee.createTriggerNotification(
          {
            id: r.id,
            title: r.title,
            body: r.body,
            data: {kind: r.kind, deepLink: r.deepLink},
            android: {
              channelId: NOTIFICATION_CHANNEL_ID,
              pressAction: {id: 'default'},
              actions: [{title: t(STOP.title), pressAction: {id: STOP.id}}],
            },
            ios: {categoryId: CATEGORY_ID},
          },
          {
            type: TriggerType.TIMESTAMP,
            timestamp: r.timestamp,
            // 부정확 알람: SCHEDULE_EXACT_ALARM 권한 없이 예약한다.
            alarmManager: {type: AlarmType.SET_AND_ALLOW_WHILE_IDLE},
          },
        ),
      ),
    );
    if (!(await wantsWeekend())) {
      await cancelAll();
    }
  } catch (e) {
    console.warn('재방문 알림 예약 실패:', e);
  }
};

// react-native-permissions의 알림 함수는 iOS에서 항상 실패한다(Podfile에서 뺐다).
export const isPhoneBlocked = async (): Promise<boolean> =>
  (await notifee.getNotificationSettings()).authorizationStatus ===
  AuthorizationStatus.DENIED;

// 휴대폰 알림까지 허용됐으면 true.
export const agreeReminders = async (now = new Date()): Promise<boolean> => {
  await saveConsent(true, now);
  amplitude.track('reminder_consent_agree');
  useReminderStore.setState({askingPermission: true});
  const {authorizationStatus} = await notifee
    .requestPermission()
    .finally(() => useReminderStore.setState({askingPermission: false}));
  showToast(resultText(true, now)); // 권한 창이 가리지 않게 닫힌 뒤에
  await refreshReminders(now);
  return authorizationStatus >= AuthorizationStatus.AUTHORIZED;
};

export const declineReminders = async (): Promise<void> => {
  await saveConsent(false);
  amplitude.track('reminder_consent_decline');
};

export const stopReminders = async (
  where: 'notification' | 'setting',
  now = new Date(),
): Promise<void> => {
  await saveConsent(false, now);
  await cancelAll();
  amplitude.track('reminder_stop', {where});
  if (where === 'setting') {
    showToast(resultText(false, now));
    return;
  }
  // 알림에서 끄면 앱 화면이 없어 토스트 대신 알림으로 결과를 보여 준다.
  await notifee.displayNotification({
    id: 'reminder-result',
    title: t('노래 알림을 껐어요'), // 제목은 한 줄이라 길면 결과가 잘린다
    body: resultText(false, now),
    android: {
      channelId: NOTIFICATION_CHANNEL_ID,
      pressAction: {id: 'default'},
    },
  });
  // 안드로이드는 이 처리가 끝나면 뒤에서 돌던 일을 멈춘다: 거부가 서버에 갈 때까지 기다린다.
  await flushConsent();
};

// 설정에서 종류 하나를 끄고 켠다. 받을 수 있는 것을 모두 끄면 전체 수신거부다.
export const setReminderKind = async (
  kind: keyof PushKinds,
  on: boolean,
  isGuest = false, // 게스트는 서버 푸시를 못 받아 주말 알림뿐이다
): Promise<void> => {
  const stopAll = await writeConsent(async () => {
    const consent = await loadConsent();
    if (!consent?.agreed) {
      return false;
    }
    const kinds = {...useReminderStore.getState().kinds, [kind]: on};
    if (isGuest ? !kinds.weekend : !Object.values(kinds).includes(true)) {
      return true;
    }
    await storeAnswer({...consent, changed: {...consent.changed, [kind]: on}});
    return false;
  });
  amplitude.track('reminder_kind_toggle', {kind, on});
  if (stopAll) {
    await stopReminders('setting');
    return;
  }
  syncConsent();
  if (kind === 'weekend') {
    await refreshReminders();
  }
};

// 로그아웃·탈퇴: 다음 사람이 쓸 수 있으니 동의 기록까지 지운다.
export const clearReminders = async (): Promise<void> => {
  await flushConsent(); // 못 보낸 수신거부를 지우기 전에 한 번 더 보낸다
  clears++;
  await writeConsent(async () => {
    await AsyncStorage.removeItem(CONSENT_KEY);
    await AsyncStorage.removeItem(UNSYNCED_KEY);
  });
  useReminderStore.setState({agreed: false});
  await cancelAll();
};

export const openReminderSheet = (): void => {
  if (useReminderStore.getState().sheetVisible) {
    return;
  }
  useReminderStore.setState({sheetVisible: true});
  amplitude.track('reminder_consent_shown');
};

// 동의든 거부든 답한 적이 있으면 다시 묻지 않는다.
export const askReminderOnce = async (): Promise<void> => {
  if ((await loadConsent()) || (await isPhoneBlocked())) {
    return;
  }
  // iOS는 창 위에 창을 못 띄운다. 고르기 창이 떠 있으면 다음에 묻는다.
  if (!useKeepPickerStore.getState().request) {
    openReminderSheet();
  }
};

// 다른 창을 띄우기 전에 부른다: 동의 창이 떠 있으면 다 닫힐 때까지 기다린다.
export const reminderSheetClosed = (): Promise<void> =>
  new Promise(resolve => {
    if (!useReminderStore.getState().sheetVisible) {
      resolve();
      return;
    }
    const unsubscribe = useReminderStore.subscribe(({sheetVisible}) => {
      if (!sheetVisible) {
        unsubscribe();
        setTimeout(resolve, SHEET_CLOSE_MS);
      }
    });
  });

// 담기·빼기가 성공한 뒤 부른다. atHome이면 지금 묻지 않고 홈에 왔을 때 묻는다(온보딩).
export const onKeepChanged = (added: boolean, atHome = false): void => {
  refreshReminders();
  if (atHome) {
    askAtHome = true;
  } else if (added) {
    // 보관함 고르기 창이 닫히는 중이면 iOS가 새 창을 못 띄운다.
    setTimeout(askReminderOnce, SHEET_CLOSE_MS);
  }
};

const SONG_DETAILS: string[] = [
  homeStackNavigations.SONG_DETAIL,
  keepStackNavigations.KEEP_SONG_DETAIL,
  searchStackNavigations.SEARCH_SONG_DETAIL,
];
let askAtHome = false;

// 곡 상세를 보거나 첫 곡을 담은 뒤 홈에 오면 묻는다.
export const trackReminderRoute = (name?: string): void => {
  if (name && SONG_DETAILS.includes(name)) {
    askAtHome = true;
  } else if (name === homeStackNavigations.RCD_HOME && askAtHome) {
    askAtHome = false;
    askReminderOnce();
  }
};

export const showPhoneSettingsAlert = (): void =>
  Alert.alert(t('휴대폰 설정에서 알림을 켜 주세요'), undefined, [
    {text: t('닫기'), style: 'cancel'},
    {text: t('설정 열기'), onPress: () => openSettings('notifications')},
  ]);

let lastOpenedId: string | undefined;

const handleEvent = async ({type, detail}: Event): Promise<void> => {
  const {notification, pressAction} = detail;
  const id = notification?.id;
  if (!id?.startsWith(ID_PREFIX)) {
    return;
  }
  if (type === EventType.ACTION_PRESS && pressAction?.id === STOP.id) {
    await useLangStore.getState().init(); // 앱이 꺼져 있었으면 아직 언어를 모른다
    await stopReminders('notification');
    await notifee.cancelDisplayedNotification(id);
    return;
  }
  if (type === EventType.DELIVERED) {
    // 안드로이드는 예약 시각에 폰이 꺼져 있었으면 켤 때 늦게 띄운다. 밤이면 바로 치운다.
    const hour = new Date().getHours();
    if (hour >= 21 || hour < 8) {
      await notifee.cancelDisplayedNotification(id);
    }
    return;
  }
  const deepLink = notification?.data?.deepLink;
  // 꺼진 앱을 열면 같은 누름이 이벤트와 getInitialNotification으로 두 번 온다.
  // iOS는 수신거부 버튼을 누른 것도 getInitialNotification으로 준다.
  if (
    type !== EventType.PRESS ||
    pressAction?.id === STOP.id ||
    typeof deepLink !== 'string' ||
    id === lastOpenedId
  ) {
    return;
  }
  lastOpenedId = id;
  amplitude.track('reminder_open', {kind: notification?.data?.kind});
  useDeeplinkStore.setState({deeplink: deepLink, isDeepLinkReceived: true});
};

// index.js에서 한 번 부른다. 꺼진 앱에서 온 신호는 화면이 없어 여기서 받아야 한다.
export const initReminders = (): void => {
  const warn = (e: unknown) => console.warn('재방문 알림 준비 실패:', e);
  notifee.onForegroundEvent(handleEvent);
  notifee.onBackgroundEvent(handleEvent);
  notifee.cancelTriggerNotifications(LEGACY_IDS).catch(warn);
  const setStopButton = () =>
    notifee
      .setNotificationCategories([
        // 앱을 열어서 끈다: 뒤에서 켜진 앱은 iOS가 몇 초 만에 멈춰 거부가 미뤄질 수 있다.
        {
          id: CATEGORY_ID,
          actions: [{...STOP, title: t(STOP.title), foreground: true}],
        },
      ])
      .catch(warn);
  setStopButton();
  useLangStore.subscribe(setStopButton); // 고른 언어는 조금 뒤에 읽힌다
  notifee
    .getInitialNotification()
    .then(initial => {
      if (initial) {
        return handleEvent({type: EventType.PRESS, detail: initial});
      }
    })
    .catch(warn);
};
