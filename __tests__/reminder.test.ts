const mockStorage = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (k: string) => mockStorage.get(k) ?? null),
  setItem: jest.fn(async (k: string, v: string) => {
    mockStorage.set(k, v);
  }),
  removeItem: jest.fn(async (k: string) => {
    mockStorage.delete(k);
  }),
}));
jest.mock('../src/api/keep-api', () => ({getKeepV2: jest.fn()}));
jest.mock('../src/api/member-api', () => ({
  putMarketingConsent: jest.fn(),
  getMarketingConsent: jest.fn(),
}));
jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));
jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));

import * as amplitude from '@amplitude/analytics-react-native';
import notifee, {AlarmType, EventType} from 'react-native-notify-kit';
import {getKeepV2} from '../src/api/keep-api';
import {
  getMarketingConsent,
  type MarketingConsent,
  putMarketingConsent,
} from '../src/api/member-api';
import useDeeplinkStore from '../src/store/useDeeplinkStore';
import {applyLang} from '../src/i18n';
import {useLangStore} from '../src/store/useLangStore';
import useReminderStore from '../src/store/useReminderStore';
import {showToast} from '../src/utils/toast';
import {
  agreeReminders,
  clearReminders,
  declineReminders,
  initReminders,
  isPhoneBlocked,
  loadConsent,
  refreshReminders,
  resendConsentAfterLogin,
  setReminderKind,
  stopReminders,
  syncConsent,
} from '../src/utils/reminder';

const WED = new Date(2026, 11, 30, 10, 0); // 예약 4개가 되는 수요일
const create = notifee.createTriggerNotification as jest.Mock;
const cancel = notifee.cancelTriggerNotifications as jest.Mock;
const pendingIds = notifee.getTriggerNotificationIds as jest.Mock;
const keep = getKeepV2 as jest.Mock;
const put = putMarketingConsent as jest.Mock;
const serverConsent = getMarketingConsent as jest.Mock;
const track = amplitude.track as jest.Mock;
const songs = (...names: string[]) => ({
  data: {songs: names.map(songName => ({songName}))},
});
const tracked = (name: string) => track.mock.calls.filter(c => c[0] === name);
const order = (m: jest.Mock) => m.mock.invocationCallOrder.at(-1) ?? 0;
const flush = () => new Promise<void>(resolve => setImmediate(() => resolve()));

beforeEach(async () => {
  mockStorage.clear();
  applyLang('ko');
  useLangStore.setState({lang: 'ko', ready: true});
  pendingIds.mockResolvedValue([]);
  keep.mockResolvedValue(songs('밤편지'));
  useDeeplinkStore.setState({deeplink: '', isDeepLinkReceived: false});
  jest.clearAllMocks();
  put.mockReset().mockResolvedValue(undefined);
  serverConsent.mockReset().mockResolvedValue({agreed: false});
});

describe('refreshReminders', () => {
  it('동의 기록이 없으면 예약하지 않고 남은 예약을 지운다', async () => {
    await refreshReminders(WED);
    expect(create).not.toHaveBeenCalled();
    expect(cancel).toHaveBeenCalledWith();
    expect(keep).not.toHaveBeenCalled();
  });

  it('저장된 동의가 깨져 있으면 동의 안 한 것으로 본다', async () => {
    mockStorage.set('REMINDER_CONSENT', '{oops');
    await expect(refreshReminders(WED)).resolves.toBeUndefined();
    expect(create).not.toHaveBeenCalled();
    expect(cancel).toHaveBeenCalled();
  });

  it('동의하면 담은 곡으로 4개를 예약한다', async () => {
    await agreeReminders(WED);
    expect(keep).toHaveBeenCalledWith('recent', -1, 4);
    expect(create).toHaveBeenCalledTimes(4);
    expect(order(cancel)).toBeLessThan(create.mock.invocationCallOrder[0]);
    const [notification, trigger] = create.mock.calls[0];
    expect(notification).toMatchObject({
      id: 'revisit-2027-01-01',
      title: '(광고) 담아 둔 〈밤편지〉, 오늘 불러 볼까요?',
      data: {kind: 'keep', deepLink: 'singsongsangsong://keep'},
      android: {
        channelId: 'default-channel-id',
        pressAction: {id: 'default'},
        actions: [{title: '무료 수신거부', pressAction: {id: 'stop'}}],
      },
      ios: {categoryId: 'revisit'},
    });
    expect(trigger).toMatchObject({
      timestamp: new Date(2027, 0, 1, 18, 30).getTime(),
      alarmManager: {type: AlarmType.SET_AND_ALLOW_WHILE_IDLE},
    });
  });

  it('권한을 묻는 동안만 묻는 중으로 표시한다', async () => {
    // App.tsx의 기존 권한 요청이 겹치면 이쪽 답이 사라진다.
    const ask = notifee.requestPermission as jest.Mock;
    const seen: boolean[] = [];
    ask.mockImplementationOnce(async () => {
      seen.push(useReminderStore.getState().askingPermission);
      throw new Error('no activity');
    });
    await expect(agreeReminders(WED)).rejects.toThrow('no activity');
    expect(seen).toEqual([true]);
    expect(useReminderStore.getState().askingPermission).toBe(false);
  });

  it('동의 결과는 권한 창이 닫힌 뒤에 알려 준다', async () => {
    // 안드로이드 13+는 권한 창이 2초짜리 토스트를 가린다.
    await agreeReminders(WED);
    expect(order(showToast as jest.Mock)).toBeGreaterThan(
      order(notifee.requestPermission as jest.Mock),
    );
  });

  it('곡을 못 받았고 예약이 있으면 그대로 둔다', async () => {
    await agreeReminders(WED);
    jest.clearAllMocks();
    keep.mockRejectedValue(new Error('offline'));
    pendingIds.mockResolvedValue(['revisit-2027-01-01']);
    await refreshReminders(WED);
    expect(cancel).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('곡을 못 받았고 예약이 없으면 인기곡 문구로 예약한다', async () => {
    keep.mockRejectedValue(new Error('offline'));
    await agreeReminders(WED);
    expect(create).toHaveBeenCalledTimes(4);
    expect(create.mock.calls.every(c => c[0].data.kind === 'chart')).toBe(true);
  });

  it('곡을 받는 중에 끄면 예약하지 않는다', async () => {
    await agreeReminders(WED);
    jest.clearAllMocks();
    let release!: (v: unknown) => void;
    keep.mockReturnValue(new Promise<unknown>(resolve => (release = resolve)));
    const refreshing = refreshReminders(WED);
    await flush();
    await stopReminders('setting', WED);
    release(songs('밤편지'));
    await refreshing;
    expect(create).not.toHaveBeenCalled();
  });

  it('예약을 넣는 중에 끄면 넣은 것까지 지운다', async () => {
    await agreeReminders(WED);
    jest.clearAllMocks();
    create.mockImplementationOnce(async () => {
      await stopReminders('notification', WED);
      return 'x';
    });
    await refreshReminders(WED);
    expect(order(cancel)).toBeGreaterThan(order(create));
  });
});

describe('동의 바꾸기', () => {
  it('동의 결과를 날짜와 함께 알리고 기록한다', async () => {
    await expect(agreeReminders(new Date(2026, 11, 25))).resolves.toBe(true);
    expect(showToast).toHaveBeenCalledWith(
      '싱송생송 · 2026년 12월 25일 광고성 정보 수신에 동의했어요',
    );
    expect(tracked('reminder_consent_agree')).toHaveLength(1);
    expect(await loadConsent()).toMatchObject({agreed: true});
    expect(useReminderStore.getState().agreed).toBe(true);
  });

  it('휴대폰 허용이 거절되면 false지만 동의는 남는다', async () => {
    (notifee.requestPermission as jest.Mock).mockResolvedValueOnce({
      authorizationStatus: 0,
    });
    await expect(agreeReminders(WED)).resolves.toBe(false);
    expect(await loadConsent()).toMatchObject({agreed: true});
  });

  it('받지 않기는 거부만 저장하고 토스트는 없다', async () => {
    await declineReminders();
    expect(await loadConsent()).toMatchObject({agreed: false});
    expect(tracked('reminder_consent_decline')).toHaveLength(1);
    expect(showToast).not.toHaveBeenCalled();
  });

  it('설정에서 끄면 토스트로 알리고, 다시 열어도 예약하지 않는다', async () => {
    await agreeReminders(WED);
    jest.clearAllMocks();
    await stopReminders('setting', new Date(2026, 11, 25));
    expect(showToast).toHaveBeenCalledWith(
      '싱송생송 · 2026년 12월 25일 광고성 정보 수신을 거부했어요',
    );
    expect(track).toHaveBeenCalledWith('reminder_stop', {where: 'setting'});
    expect(cancel).toHaveBeenCalled();
    expect(useReminderStore.getState().agreed).toBe(false);
    await refreshReminders(WED);
    expect(create).not.toHaveBeenCalled();
  });

  it('로그아웃하면 기록까지 지운다', async () => {
    await agreeReminders(WED);
    jest.clearAllMocks();
    await clearReminders();
    expect(await loadConsent()).toBeNull();
    expect(cancel).toHaveBeenCalled();
    expect(useReminderStore.getState().agreed).toBe(false);
  });

  it('휴대폰 알림이 막혔는지 본다', async () => {
    expect(await isPhoneBlocked()).toBe(false);
    (notifee.getNotificationSettings as jest.Mock).mockResolvedValueOnce({
      authorizationStatus: 0,
    });
    expect(await isPhoneBlocked()).toBe(true);
  });
});

describe('동의를 서버에 보내기', () => {
  const unsynced = () => mockStorage.get('REMINDER_CONSENT_UNSYNCED');
  const offline = () => put.mockRejectedValue(new Error('offline'));

  it('동의하면 true, 끄면 false를 한 번씩 보낸다', async () => {
    await agreeReminders(WED);
    await flush();
    expect(put.mock.calls).toEqual([[{agreed: true}]]);
    expect(unsynced()).toBeUndefined();
    await stopReminders('setting', WED);
    await flush();
    expect(put.mock.calls).toEqual([[{agreed: true}], [{agreed: false}]]);
  });

  it('받지 않기도 false를 보낸다', async () => {
    await declineReminders();
    await flush();
    expect(put.mock.calls).toEqual([[{agreed: false}]]);
  });

  it('실패하면 표시를 남기고, 앱을 열 때 다시 보낸 뒤 지운다', async () => {
    offline();
    await expect(agreeReminders(WED)).resolves.toBe(true);
    await flush();
    expect(unsynced()).toBe('1');
    expect(create).toHaveBeenCalledTimes(4);
    put.mockReset().mockResolvedValue(undefined);
    await refreshReminders(WED);
    await flush();
    expect(put.mock.calls).toEqual([[{agreed: true}]]);
    expect(unsynced()).toBeUndefined();
  });

  it('거부한 뒤에도 앱을 열면 다시 보낸다', async () => {
    offline();
    await declineReminders();
    await flush();
    put.mockReset().mockResolvedValue(undefined);
    await refreshReminders(WED); // 동의가 없어 일찍 끝나는 길
    await flush();
    expect(put.mock.calls).toEqual([[{agreed: false}]]);
    expect(unsynced()).toBeUndefined();
  });

  it('서버가 답하지 않아도 폰에서 하는 일은 기다리지 않는다', async () => {
    let release!: () => void;
    put.mockReturnValueOnce(new Promise<void>(r => (release = r)));
    await agreeReminders(WED);
    await stopReminders('setting', WED);
    expect(cancel).toHaveBeenCalled();
    expect(unsynced()).toBe('1'); // 보내는 중에 앱이 꺼져도 다음에 다시 보낸다
    release(); // 다음 테스트의 줄을 막지 않는다
    await syncConsent();
  });

  // 안드로이드는 처리가 끝나면 뒤에서 돌던 일을 멈춰, 안 기다리면 요청이 끊긴다.
  it('알림에서 끄면 서버에 보낼 때까지 끝나지 않는다', async () => {
    let release!: () => void;
    put.mockReturnValueOnce(new Promise<void>(r => (release = r)));
    const done = jest.fn();
    const stopping = stopReminders('notification', WED).then(done);
    await flush();
    await flush();
    expect(put.mock.calls).toEqual([[{agreed: false}]]);
    expect(notifee.displayNotification).toHaveBeenCalled(); // 결과는 먼저 보여 준다
    expect(done).not.toHaveBeenCalled();
    release();
    await stopping;
    expect(unsynced()).toBeUndefined();
  });

  it('알림에서 끌 때 서버가 답하지 않으면 3초 뒤에 끝난다', async () => {
    let release!: () => void;
    put.mockReturnValueOnce(new Promise<void>(r => (release = r)));
    jest.useFakeTimers({doNotFake: ['setImmediate', 'nextTick']});
    const done = jest.fn();
    const stopping = stopReminders('notification', WED).then(done);
    await jest.advanceTimersByTimeAsync(2999);
    expect(done).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    jest.useRealTimers();
    await stopping;
    expect(unsynced()).toBe('1');
    release(); // 다음 테스트의 줄을 막지 않는다
    await syncConsent();
  });

  it('보내는 중에 답을 바꾸면 마지막 답까지 보낸다', async () => {
    let release!: () => void;
    put.mockReturnValueOnce(new Promise<void>(r => (release = r)));
    await agreeReminders(WED);
    await flush();
    await stopReminders('setting', WED);
    release();
    await syncConsent();
    expect(put.mock.calls).toEqual([[{agreed: true}], [{agreed: false}]]);
    expect(unsynced()).toBeUndefined();
  });

  it('동의 기록이 없으면 보내지 않고 표시만 지운다', async () => {
    mockStorage.set('REMINDER_CONSENT_UNSYNCED', '1');
    await syncConsent();
    expect(put).not.toHaveBeenCalled();
    expect(unsynced()).toBeUndefined();
  });

  it('표시가 없으면 앱을 열어도 보내지 않는다', async () => {
    mockStorage.set('REMINDER_CONSENT', '{"agreed":true}');
    await refreshReminders(WED);
    await flush();
    expect(put).not.toHaveBeenCalled();
  });

  it('로그아웃하면 표시를 지워 다음 회원에게 보내지 않는다', async () => {
    offline();
    await agreeReminders(WED);
    await flush();
    await clearReminders();
    expect(unsynced()).toBeUndefined();
    put.mockClear();
    await refreshReminders(WED);
    await flush();
    expect(put).not.toHaveBeenCalled();
  });

  it('못 보낸 거부는 로그아웃 때 지우기 전에 다시 보낸다', async () => {
    offline();
    await declineReminders();
    await flush();
    expect(unsynced()).toBe('1');
    const atSend: unknown[][] = [];
    put.mockReset().mockImplementation(async ({agreed}: MarketingConsent) => {
      atSend.push([agreed, unsynced(), mockStorage.has('REMINDER_CONSENT')]);
    });
    await clearReminders();
    expect(atSend).toEqual([[false, '1', true]]);
    expect(unsynced()).toBeUndefined();
    expect(await loadConsent()).toBeNull();
  });

  it('서버가 답하지 않아도 로그아웃은 3초만 기다린다', async () => {
    let release!: () => void;
    put.mockReturnValueOnce(new Promise<void>(r => (release = r)));
    await declineReminders();
    jest.useFakeTimers({doNotFake: ['setImmediate', 'nextTick']});
    const done = jest.fn();
    const clearing = clearReminders().then(done);
    await jest.advanceTimersByTimeAsync(2999);
    expect(done).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    jest.useRealTimers();
    await clearing;
    expect(await loadConsent()).toBeNull();
    expect(unsynced()).toBeUndefined();
    release(); // 다음 테스트의 줄을 막지 않는다
    await syncConsent();
  });
});

describe('서버 동의 맞추기', () => {
  const unsynced = () => mockStorage.get('REMINDER_CONSENT_UNSYNCED');

  it('기록이 없고 서버가 동의면 폰에만 동의로 적고 예약한다', async () => {
    serverConsent.mockResolvedValueOnce({agreed: true});
    await refreshReminders(WED);
    await flush();
    expect(await loadConsent()).toMatchObject({agreed: true});
    expect(useReminderStore.getState().agreed).toBe(true);
    expect(create).toHaveBeenCalledTimes(4);
    expect(put).not.toHaveBeenCalled();
    expect(unsynced()).toBeUndefined();
    expect(showToast).not.toHaveBeenCalled();
    expect(notifee.requestPermission).not.toHaveBeenCalled();
  });

  it('서버가 거부거나 실패면 기록 없이 둬 나중에 물을 수 있다', async () => {
    await refreshReminders(WED);
    serverConsent.mockRejectedValueOnce(new Error('offline'));
    await refreshReminders(WED);
    expect(serverConsent).toHaveBeenCalledTimes(2);
    expect(await loadConsent()).toBeNull();
    expect(create).not.toHaveBeenCalled();
  });

  it('폰에 기록이 있으면 서버에 묻지 않는다', async () => {
    await declineReminders();
    await refreshReminders(WED);
    expect(serverConsent).not.toHaveBeenCalled();
  });

  it('서버를 기다리는 사이에 답하거나 로그아웃하면 서버 값으로 덮지 않는다', async () => {
    let answer!: (v: MarketingConsent) => void;
    serverConsent.mockReturnValueOnce(new Promise(r => (answer = r)));
    const refreshing = refreshReminders(WED);
    await flush();
    await declineReminders();
    answer({agreed: true});
    await refreshing;
    expect(await loadConsent()).toMatchObject({agreed: false});

    mockStorage.clear();
    serverConsent.mockReturnValueOnce(new Promise(r => (answer = r)));
    const again = refreshReminders(WED);
    await flush();
    await clearReminders();
    answer({agreed: true});
    await again;
    expect(await loadConsent()).toBeNull();
  });

  it('로그인 전에 한 답은 로그인한 회원 것으로 다시 보낸다', async () => {
    await resendConsentAfterLogin();
    expect(unsynced()).toBeUndefined();
    await declineReminders();
    await flush();
    mockStorage.delete('REMINDER_CONSENT_UNSYNCED');
    put.mockClear();
    await resendConsentAfterLogin();
    expect(unsynced()).toBe('1');
    await syncConsent();
    expect(put).toHaveBeenCalledWith({agreed: false});
  });
});

describe('종류별로 끄고 켜기', () => {
  const kinds = () => useReminderStore.getState().kinds;
  const all = {newSong: true, peerChart: true, weekend: true};
  const agreeQuietly = async () => {
    await agreeReminders(WED);
    await syncConsent();
    jest.clearAllMocks();
  };

  it('동의하면 셋 다 켜지고, 종류가 없는 옛 기록도 셋 다 켜짐이다', async () => {
    mockStorage.set('REMINDER_CONSENT', '{"agreed":true,"at":""}');
    await loadConsent();
    expect(kinds()).toEqual(all);
    await agreeReminders(WED);
    expect(kinds()).toEqual(all);
  });

  it('바꾼 종류만 서버에 보내고 나머지는 계속 받는다', async () => {
    await agreeQuietly();
    await setReminderKind('newSong', false);
    await syncConsent();
    expect(put.mock.calls).toEqual([[{agreed: true, newSong: false}]]);
    expect(kinds()).toEqual({...all, newSong: false});
    expect(cancel).not.toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith('reminder_kind_toggle', {
      kind: 'newSong',
      on: false,
    });
    // 이미 보낸 것은 다시 보내지 않는다.
    await setReminderKind('peerChart', false);
    await syncConsent();
    expect(put).toHaveBeenLastCalledWith({agreed: true, peerChart: false});
    expect(kinds()).toEqual({newSong: false, peerChart: false, weekend: true});
  });

  it('종류가 없는 응답이 와도 고른 값은 남는다', async () => {
    await agreeQuietly();
    put.mockResolvedValue({agreed: true});
    await setReminderKind('newSong', false);
    await syncConsent();
    expect(kinds()).toEqual({...all, newSong: false});
  });

  it('주말 알림을 끄면 예약을 지우고, 켜면 다시 예약한다', async () => {
    await agreeQuietly();
    await setReminderKind('weekend', false);
    expect(cancel).toHaveBeenCalledWith();
    await refreshReminders(WED);
    expect(create).not.toHaveBeenCalled();
    await setReminderKind('weekend', true);
    expect(create).toHaveBeenCalled();
  });

  it('마지막 하나를 끄면 전체를 끄고, 다시 동의하면 셋 다 켜진다', async () => {
    await agreeQuietly();
    await setReminderKind('newSong', false);
    await setReminderKind('peerChart', false);
    await setReminderKind('weekend', false);
    await syncConsent();
    expect(await loadConsent()).toMatchObject({agreed: false});
    expect(put).toHaveBeenLastCalledWith({agreed: false});
    await agreeReminders(WED);
    expect(kinds()).toEqual(all);
  });

  it('게스트는 주말 알림만 받으니 그것을 끄면 전체가 꺼진다', async () => {
    await agreeQuietly();
    await setReminderKind('weekend', false, true);
    expect(await loadConsent()).toMatchObject({agreed: false});
  });

  it('못 보낸 선택은 앱을 다시 열 때 보낸다', async () => {
    await agreeQuietly();
    put.mockRejectedValueOnce(new Error('offline'));
    await setReminderKind('peerChart', false);
    await syncConsent();
    expect(kinds().peerChart).toBe(false);
    await refreshReminders(WED);
    await syncConsent();
    expect(put).toHaveBeenLastCalledWith({agreed: true, peerChart: false});
    expect(kinds().peerChart).toBe(false);
  });

  it('보내는 사이에 바꾸거나 끄면 늦은 응답이 덮지 않는다', async () => {
    await agreeQuietly();
    let release!: (v: unknown) => void;
    const late = () => put.mockReturnValueOnce(new Promise(r => (release = r)));
    late();
    await setReminderKind('newSong', false);
    await flush();
    await setReminderKind('peerChart', false);
    release({agreed: true, ...all, newSong: false});
    await syncConsent();
    expect(kinds()).toEqual({...all, newSong: false, peerChart: false});

    late();
    await setReminderKind('newSong', true);
    await flush();
    await stopReminders('setting', WED);
    release({agreed: true, ...all});
    await syncConsent();
    expect(await loadConsent()).toMatchObject({agreed: false});
    expect(put).toHaveBeenLastCalledWith({agreed: false});
  });

  it('서버에 꺼 둔 종류가 있으면 그대로 따르고 주말 예약도 지운다', async () => {
    const server = {agreed: true, ...all, newSong: false, weekend: false};
    serverConsent.mockResolvedValueOnce(server);
    await refreshReminders(WED);
    expect(kinds()).toEqual({newSong: false, peerChart: true, weekend: false});
    expect(create).not.toHaveBeenCalled();

    // 새 폰에서 창으로 동의했는데 서버에 이미 고른 값이 있는 경우
    mockStorage.clear();
    put.mockResolvedValue(server);
    await agreeReminders(WED);
    await syncConsent();
    expect(kinds()).toEqual({newSong: false, peerChart: true, weekend: false});
    expect(order(cancel)).toBeGreaterThan(order(create));
  });
});

describe('initReminders', () => {
  const notification = (id: string) => ({
    id,
    data: {kind: 'keep', deepLink: 'singsongsangsong://keep'},
  });
  const start = (initial: unknown = null) => {
    (notifee.getInitialNotification as jest.Mock).mockResolvedValueOnce(
      initial,
    );
    initReminders();
    const handler = (notifee.onBackgroundEvent as jest.Mock).mock.calls[0][0];
    expect((notifee.onForegroundEvent as jest.Mock).mock.calls[0][0]).toBe(
      handler,
    );
    return handler as (event: unknown) => Promise<void>;
  };

  it('옛 알림을 지우고 iOS 수신거부 버튼을 등록한다', async () => {
    start();
    await flush();
    expect(cancel).toHaveBeenCalledWith(
      [0, 1, 2, 3, 4].map(i => `revisit-reminder-${i}`),
    );
    expect(notifee.setNotificationCategories).toHaveBeenCalledWith([
      {
        id: 'revisit',
        actions: [{id: 'stop', title: '무료 수신거부', foreground: true}],
      },
    ]);
  });

  it('꺼진 앱을 알림으로 열면 신호가 두 번 와도 한 번만 처리한다', async () => {
    const n = notification('revisit-2027-01-01');
    const handler = start({notification: n, pressAction: {id: 'default'}});
    await handler({type: EventType.PRESS, detail: {notification: n}});
    await flush();
    expect(tracked('reminder_open')).toEqual([
      ['reminder_open', {kind: 'keep'}],
    ]);
    expect(useDeeplinkStore.getState()).toMatchObject({
      deeplink: 'singsongsangsong://keep',
      isDeepLinkReceived: true,
    });
  });

  it('수신거부 버튼은 앱을 열지 않고 바로 끄고 결과를 알림으로 보여 준다', async () => {
    const handler = start();
    await agreeReminders(WED);
    jest.clearAllMocks();
    await handler({
      type: EventType.ACTION_PRESS,
      detail: {
        notification: notification('revisit-2027-01-02'),
        pressAction: {id: 'stop'},
      },
    });
    expect(await loadConsent()).toMatchObject({agreed: false});
    expect(cancel).toHaveBeenCalledWith();
    expect(notifee.cancelDisplayedNotification).toHaveBeenCalledWith(
      'revisit-2027-01-02',
    );
    expect(track).toHaveBeenCalledWith('reminder_stop', {
      where: 'notification',
    });
    const shown = (notifee.displayNotification as jest.Mock).mock.calls[0][0];
    expect(shown.id).toBe('reminder-result');
    expect(shown.title).toBe('노래 알림을 껐어요'); // 제목은 한 줄만 보여 짧게
    expect(shown.body).toMatch(
      /^싱송생송 · \d{4}년 \d{1,2}월 \d{1,2}일 광고성 정보 수신을 거부했어요$/,
    );
    expect(showToast).not.toHaveBeenCalled();
    expect(useDeeplinkStore.getState().isDeepLinkReceived).toBe(false);
  });

  it('꺼져 있던 앱도 저장된 언어로 수신거부 결과를 알린다', async () => {
    mockStorage.set('LANG', 'en');
    const handler = start();
    await agreeReminders(WED);
    useLangStore.setState({ready: false});
    jest.clearAllMocks();
    await handler({
      type: EventType.ACTION_PRESS,
      detail: {
        notification: notification('revisit-2027-01-02'),
        pressAction: {id: 'stop'},
      },
    });
    const shown = (notifee.displayNotification as jest.Mock).mock.calls[0][0];
    expect(shown.title).toBe('Song reminders are off');
    expect(shown.body).toMatch(
      /^SingSong · .*\d{4}.* You opted out of advertising messages$/,
    );
    // 언어가 정해지면 iOS 단추 글자도 바뀐다
    expect(notifee.setNotificationCategories).toHaveBeenLastCalledWith([
      {
        id: 'revisit',
        actions: [
          {id: 'stop', title: 'Unsubscribe for free', foreground: true},
        ],
      },
    ]);
  });

  it('수신거부로 켜진 앱은 연 것으로 세지 않고 보관함으로 보내지도 않는다', async () => {
    start({
      notification: notification('revisit-2027-01-08'),
      pressAction: {id: 'stop'},
    });
    await flush();
    expect(tracked('reminder_open')).toEqual([]);
    expect(useDeeplinkStore.getState().isDeepLinkReceived).toBe(false);
  });

  it('다른 알림의 신호는 무시한다', async () => {
    const handler = start();
    await handler({
      type: EventType.PRESS,
      detail: {notification: notification('fcm-123')},
    });
    await handler({type: EventType.PRESS, detail: {}});
    expect(track).not.toHaveBeenCalled();
    expect(useDeeplinkStore.getState().isDeepLinkReceived).toBe(false);
  });

  it.each([
    [22, true],
    [7, true],
    [20, false],
  ])('%i시에 늦게 뜬 알림을 치우는가: %s', async (hour, removed) => {
    const handler = start();
    jest.useFakeTimers({
      now: new Date(2027, 0, 1, hour, 0),
      doNotFake: ['setImmediate', 'nextTick'],
    });
    await handler({
      type: EventType.DELIVERED,
      detail: {notification: notification('revisit-2027-01-01')},
    });
    jest.useRealTimers();
    expect(notifee.cancelDisplayedNotification).toHaveBeenCalledTimes(
      removed ? 1 : 0,
    );
  });
});
