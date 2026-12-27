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
jest.mock('../src/api/keep-api', () => ({
  getKeepV2: jest.fn(() => Promise.resolve({data: {songs: []}})),
}));
jest.mock('../src/api/member-api', () => ({
  putMarketingConsent: jest.fn(() => Promise.resolve()),
  getMember: jest.fn(() => Promise.resolve({data: {}})),
  postMemberLogout: jest.fn(() => Promise.resolve()),
  postMemberWithdraw: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/utils', () => ({
  isEmptyObject: () => false,
  showToast: jest.fn(),
}));
jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));
jest.mock('../src/navigations/rootNavigation', () => ({
  navigateToLogin: jest.fn(),
}));
jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({clear: jest.fn()}),
}));

import React from 'react';
import {Alert} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import notifee from 'react-native-notify-kit';
import {openSettings} from 'react-native-permissions';
import * as amplitude from '@amplitude/analytics-react-native';
import {
  postMemberLogout,
  postMemberWithdraw,
  putMarketingConsent,
} from '../src/api/member-api';
import ReminderSettingRow from '../src/components/module/ReminderSettingRow';
import useSetting from '../src/hooks/useSetting';
import useReminderStore from '../src/store/useReminderStore';
import {agreeReminders, loadConsent} from '../src/utils/reminder';

const flush = () => new Promise<void>(resolve => setImmediate(() => resolve()));
const save = (agreed: boolean) =>
  mockStorage.set('REMINDER_CONSENT', JSON.stringify({agreed, at: ''}));

let r: TestRenderer.ReactTestRenderer;
const render = (isGuest = false) =>
  act(async () => {
    r = TestRenderer.create(<ReminderSettingRow isGuest={isGuest} />);
    await flush();
  });
const row = () => r.root.findByProps({testID: 'reminder-switch'}).props;
const toggle = (on: boolean) =>
  act(async () => {
    row().onValueChange(on);
    await flush();
  });
const visible = () => useReminderStore.getState().sheetVisible;

beforeEach(() => {
  mockStorage.clear();
  useReminderStore.setState({sheetVisible: false, agreed: false});
  jest.clearAllMocks();
});
afterEach(() => act(() => r?.unmount()));

describe('노래 알림 스위치', () => {
  it('켜면 동의 창을 띄우고, 동의하기 전까지는 꺼진 채다', async () => {
    await render();
    expect(row().accessibilityLabel).toBe('노래 알림');
    await toggle(true);
    expect(visible()).toBe(true);
    expect(row().value).toBe(false);
    await act(async () => {
      await agreeReminders();
    });
    expect(row().value).toBe(true);
  });

  it('전에 거부했어도 다시 켤 수 있다', async () => {
    save(false);
    await render();
    await toggle(true);
    expect(visible()).toBe(true);
  });

  it('저장된 동의대로 켜져 있고, 끄면 바로 꺼진다', async () => {
    save(true);
    await render();
    expect(row().value).toBe(true);
    await toggle(false);
    expect(row().value).toBe(false);
    expect(await loadConsent()).toMatchObject({agreed: false});
    expect(amplitude.track).toHaveBeenCalledWith('reminder_stop', {
      where: 'setting',
    });
  });

  describe('종류별 스위치', () => {
    const kinds = ['newSong', 'peerChart', 'weekend'];
    const switches = () =>
      kinds.flatMap(kind =>
        r.root
          .findAllByProps({testID: `reminder-${kind}`})
          .slice(0, 1)
          .map(node => [kind, node.props.value]),
      );
    const press = (kind: string, on: boolean) =>
      act(async () => {
        r.root
          .findByProps({testID: `reminder-${kind}`})
          .props.onValueChange(on);
        await flush();
      });

    it('동의했을 때만 보이고, 하나를 꺼도 나머지와 전체는 켜져 있다', async () => {
      await render();
      expect(switches()).toEqual([]);
      act(() => r.unmount());
      save(true);
      await render();
      expect(switches()).toEqual(kinds.map(kind => [kind, true]));
      await press('newSong', false);
      expect(switches()).toEqual([
        ['newSong', false],
        ['peerChart', true],
        ['weekend', true],
      ]);
      expect(row().value).toBe(true);
    });

    it('모두 끄면 전체도 꺼지고 숨는다', async () => {
      save(true);
      await render();
      for (const kind of kinds) {
        await press(kind, false);
      }
      expect(row().value).toBe(false);
      expect(switches()).toEqual([]);
    });

    it('게스트에게는 받을 수 있는 주말 알림만 보인다', async () => {
      save(true);
      await render(true);
      expect(switches()).toEqual([['weekend', true]]);
      await press('weekend', false);
      expect(row().value).toBe(false);
    });
  });

  describe('휴대폰에서 막혀 있으면', () => {
    const status = (authorizationStatus: number) =>
      (notifee.getNotificationSettings as jest.Mock).mockResolvedValue({
        authorizationStatus,
      });
    let alert: jest.SpyInstance;
    beforeEach(() => {
      status(0);
      alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    });
    afterEach(() => status(1));
    const hint = () => r.root.findAllByProps({testID: 'reminder-blocked'});

    it('동의 전에는 켜도 창 대신 설정으로 안내한다', async () => {
      await render();
      expect(row().value).toBe(false);
      expect(hint()).toHaveLength(0);
      await toggle(true);
      expect(alert.mock.calls[0][0]).toBe('휴대폰 설정에서 알림을 켜 주세요');
      expect(visible()).toBe(false);
    });

    // 꺼짐으로 보이면 동의가 남은 걸 모르고, 휴대폰 알림을 켰을 때 광고가 온다.
    it('동의가 남아 있으면 켜짐과 안내를 함께 보이고, 끄면 거부된다', async () => {
      save(true);
      await render();
      expect(row().value).toBe(true);
      act(() => {
        hint()[0].props.onPress();
      });
      expect(openSettings).toHaveBeenCalledWith('notifications');
      await toggle(false);
      expect(await loadConsent()).toMatchObject({agreed: false});
      expect(hint()).toHaveLength(0);
    });
  });
});

describe('로그아웃과 탈퇴', () => {
  let setting: ReturnType<typeof useSetting>;
  const Host = () => {
    setting = useSetting();
    return null;
  };
  beforeEach(() => {
    save(true);
    act(() => {
      r = TestRenderer.create(<Host />);
    });
  });

  it('로그아웃하면 동의를 지운다', async () => {
    await act(async () => {
      await setting.handleKakaoLogout();
      await flush();
    });
    expect(await loadConsent()).toBeNull();
  });

  // 로그아웃 요청이 토큰을 지우기 때문에 그 뒤에 보내면 401이다.
  it('못 보낸 수신거부는 로그아웃 요청보다 먼저 보낸다', async () => {
    save(false);
    mockStorage.set('REMINDER_CONSENT_UNSYNCED', '1');
    await act(async () => {
      await setting.handleKakaoLogout();
      await flush();
    });
    const put = putMarketingConsent as jest.Mock;
    expect(put.mock.calls).toEqual([[{agreed: false}]]);
    expect(put.mock.invocationCallOrder[0]).toBeLessThan(
      (postMemberLogout as jest.Mock).mock.invocationCallOrder[0],
    );
  });

  it('탈퇴하면 동의를 지우고, 탈퇴가 실패하면 그대로 둔다', async () => {
    (postMemberWithdraw as jest.Mock).mockRejectedValueOnce(new Error('x'));
    await act(async () => {
      await setting.handleWithdraw();
      await flush();
    });
    expect(await loadConsent()).toMatchObject({agreed: true});
    await act(async () => {
      await setting.handleWithdraw();
      await flush();
    });
    expect(await loadConsent()).toBeNull();
  });
});
