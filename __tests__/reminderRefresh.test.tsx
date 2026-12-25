jest.mock('../src/utils/reminder', () => ({refreshReminders: jest.fn()}));
jest.mock('../src/utils/appLang', () => ({sendLang: jest.fn()}));
import React from 'react';
import {AppState} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import useReminderRefresh from '../src/hooks/useReminderRefresh';
import {refreshReminders} from '../src/utils/reminder';
import {sendLang} from '../src/utils/appLang';

it('메인에 들어올 때와 앱으로 돌아올 때 다시 예약하고, 나가면 멈춘다', () => {
  const remove = jest.fn();
  const listen = jest
    .spyOn(AppState, 'addEventListener')
    .mockReturnValue({remove} as any);
  const Host = () => {
    useReminderRefresh();
    return null;
  };
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(<Host />);
  });
  expect(refreshReminders).toHaveBeenCalledTimes(1);
  expect(sendLang).toHaveBeenCalledTimes(1);
  const onChange = listen.mock.calls[0][1] as (s: string) => void;
  onChange('background');
  expect(refreshReminders).toHaveBeenCalledTimes(1);
  onChange('active');
  expect(refreshReminders).toHaveBeenCalledTimes(2);
  expect(sendLang).toHaveBeenCalledTimes(2); // 인터넷이 끊겨 못 보낸 언어를 다시 보낸다
  act(() => r.unmount());
  expect(remove).toHaveBeenCalled();
});
