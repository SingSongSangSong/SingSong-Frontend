const mockStorage = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (k: string) => mockStorage.get(k) ?? null),
  setItem: jest.fn(async (k: string, v: string) => {
    mockStorage.set(k, v);
  }),
  removeItem: jest.fn(),
}));
jest.mock('../src/api/keep-api', () => ({
  getKeepV2: jest.fn(() => Promise.resolve({data: {songs: []}})),
}));
jest.mock('../src/api/member-api', () => ({
  putMarketingConsent: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));
jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));

import React from 'react';
import {Alert, Modal} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import notifee from 'react-native-notify-kit';
import * as amplitude from '@amplitude/analytics-react-native';
import {openSettings} from 'react-native-permissions';
import {getKeepV2} from '../src/api/keep-api';
import {ReminderConsentSheet} from '../src/components/message/ReminderConsentSheet';
import useKeepPickerStore from '../src/store/useKeepPickerStore';
import useReminderStore from '../src/store/useReminderStore';
import {
  askReminderOnce,
  declineReminders,
  loadConsent,
  onKeepChanged,
  openReminderSheet,
  reminderSheetClosed,
  trackReminderRoute,
} from '../src/utils/reminder';

const visible = () => useReminderStore.getState().sheetVisible;
const shown = () =>
  (amplitude.track as jest.Mock).mock.calls.filter(
    c => c[0] === 'reminder_consent_shown',
  ).length;
const flush = () => new Promise<void>(resolve => setImmediate(() => resolve()));

beforeEach(() => {
  mockStorage.clear();
  useReminderStore.setState({sheetVisible: false, agreed: false});
  jest.clearAllMocks();
});

describe('언제 묻는가', () => {
  it('처음이면 묻고, 떠 있는 동안 또 불러도 한 번만 남긴다', async () => {
    await Promise.all([askReminderOnce(), askReminderOnce()]);
    expect(visible()).toBe(true);
    expect(shown()).toBe(1);
  });

  it('이미 거부했으면 다시 묻지 않는다', async () => {
    await declineReminders();
    await askReminderOnce();
    expect(visible()).toBe(false);
  });

  it('휴대폰에서 막았으면 묻지 않고 기록도 남기지 않는다', async () => {
    (notifee.getNotificationSettings as jest.Mock).mockResolvedValueOnce({
      authorizationStatus: 0,
    });
    await askReminderOnce();
    expect(visible()).toBe(false);
    expect(await loadConsent()).toBeNull();
  });

  // iOS는 창 위에 창을 못 띄우고, 못 뜬 창은 앱을 다시 켤 때까지 열린 줄 안다.
  it('보관함 고르기 창이 떠 있으면 묻지 않고, 다음에 묻는다', async () => {
    useKeepPickerStore.getState().open({songId: 1, mode: 'add'});
    await askReminderOnce();
    expect(visible()).toBe(false);
    expect(shown()).toBe(0);
    useKeepPickerStore.getState().finish(null);
    await askReminderOnce();
    expect(visible()).toBe(true);
  });

  it('동의 창이 떠 있으면 닫히고 0.6초 뒤에 끝난다', async () => {
    await reminderSheetClosed(); // 안 떠 있으면 바로
    jest.useFakeTimers({doNotFake: ['setImmediate', 'nextTick']});
    openReminderSheet();
    const done = jest.fn();
    reminderSheetClosed().then(done);
    jest.advanceTimersByTime(5000);
    await flush();
    expect(done).not.toHaveBeenCalled();
    useReminderStore.setState({sheetVisible: false});
    jest.advanceTimersByTime(599);
    await flush();
    expect(done).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    jest.useRealTimers();
    await flush();
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('곡 상세를 보고 홈에 와야 묻는다', async () => {
    trackReminderRoute('_Home');
    await flush();
    expect(visible()).toBe(false);
    trackReminderRoute('_SearchSongDetail');
    trackReminderRoute('_Search');
    await flush();
    expect(visible()).toBe(false);
    trackReminderRoute('_Home');
    await flush();
    expect(visible()).toBe(true);
  });

  it('담으면 다시 예약하고 0.6초 뒤에 묻는다', async () => {
    jest.useFakeTimers({doNotFake: ['setImmediate', 'nextTick']});
    mockStorage.set('REMINDER_CONSENT', '{"agreed":true}');
    onKeepChanged(true);
    await flush();
    expect(getKeepV2).toHaveBeenCalledTimes(1);
    mockStorage.clear();
    jest.advanceTimersByTime(599);
    await flush();
    expect(visible()).toBe(false);
    jest.advanceTimersByTime(1);
    jest.useRealTimers();
    await flush();
    expect(visible()).toBe(true);
  });

  it('온보딩에서 담으면 그 자리에서 묻지 않고 홈에서 묻는다', async () => {
    jest.useFakeTimers({doNotFake: ['setImmediate', 'nextTick']});
    onKeepChanged(true, true);
    jest.advanceTimersByTime(1000);
    jest.useRealTimers();
    await flush();
    expect(visible()).toBe(false);
    trackReminderRoute('_Playground');
    await flush();
    expect(visible()).toBe(false);
    trackReminderRoute('_Home');
    await flush();
    expect(visible()).toBe(true);
  });

  it('빼면 다시 예약만 하고 묻지 않는다', async () => {
    jest.useFakeTimers({doNotFake: ['setImmediate', 'nextTick']});
    mockStorage.set('REMINDER_CONSENT', '{"agreed":true}');
    onKeepChanged(false);
    await flush();
    expect(getKeepV2).toHaveBeenCalledTimes(1);
    mockStorage.clear();
    jest.advanceTimersByTime(1000);
    jest.useRealTimers();
    await flush();
    expect(visible()).toBe(false);
  });
});

describe('동의 창', () => {
  const open = () => {
    let r!: TestRenderer.ReactTestRenderer;
    act(() => {
      openReminderSheet();
      r = TestRenderer.create(<ReminderConsentSheet />);
    });
    return r;
  };
  const press = (r: TestRenderer.ReactTestRenderer, testID: string) =>
    act(async () => {
      r.root.findByProps({testID}).props.onPress();
      await flush();
    });

  it('정해진 문구가 있다', () => {
    const json = JSON.stringify(open().toJSON());
    for (const text of [
      '좋아하는 가수 신곡, 알려드릴까요?',
      '좋아하는 가수 신곡, 내 또래 차트, 주말에 부를 노래를 앱 알림으로 보내요. 주 4개를 넘지 않아요.',
      '(선택) 광고성 정보 수신 동의',
      '설정이나 알림에서 언제든 무료로 끌 수 있어요.',
      '동의하고 받기',
      '받지 않기',
    ]) {
      expect(json).toContain(text);
    }
  });

  it('동의하면 창을 닫고 저장한다', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await press(open(), 'reminder-agree');
    expect(visible()).toBe(false);
    expect(await loadConsent()).toMatchObject({agreed: true});
    expect(alert).not.toHaveBeenCalled();
  });

  it('휴대폰 허용이 안 되면 설정으로 안내한다', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (notifee.requestPermission as jest.Mock).mockResolvedValueOnce({
      authorizationStatus: 0,
    });
    await press(open(), 'reminder-agree');
    expect(alert.mock.calls[0][0]).toBe('휴대폰 설정에서 알림을 켜 주세요');
    const buttons = alert.mock.calls[0][2]!;
    expect(buttons.map(b => b.text)).toEqual(['닫기', '설정 열기']);
    buttons[1].onPress!();
    expect(openSettings).toHaveBeenCalledWith('notifications');
  });

  it.each(['reminder-decline', 'reminder-backdrop'])(
    '%s: 창을 닫고 거부로 저장한다',
    async testID => {
      await press(open(), testID);
      expect(visible()).toBe(false);
      expect(await loadConsent()).toMatchObject({agreed: false});
    },
  );

  it('뒤로 가기도 거부로 저장한다', async () => {
    const r = open();
    await act(async () => {
      r.root.findByType(Modal).props.onRequestClose();
      await flush();
    });
    expect(visible()).toBe(false);
    expect(await loadConsent()).toMatchObject({agreed: false});
  });
});
