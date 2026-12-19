import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {Toast} from 'react-native-toast-message/lib/src/Toast';
import useLogin from '../src/hooks/useLogin';
import {postMemberLoginV2} from '../src/api/member-api';

jest.mock('@react-native-kakao/user', () => ({
  login: jest.fn(async () => ({idToken: 'id'})),
}));
jest.mock('@invertase/react-native-apple-authentication', () => ({
  appleAuth: {},
}));
jest.mock('@react-native-firebase/messaging', () => ({
  getMessaging: jest.fn(),
  getToken: jest.fn(),
}));
jest.mock('react-native-toast-message/lib/src/Toast', () => ({
  Toast: {show: jest.fn()},
}));
jest.mock('../src/api/member-api', () => ({postMemberLoginV2: jest.fn()}));
jest.mock('../src/store/TokenStore', () => ({
  __esModule: true,
  default: () => ({setSecureValue: jest.fn()}),
}));
jest.mock('../src/store/useMemberStore', () => ({
  __esModule: true,
  default: () => ({setProvider: jest.fn()}),
}));
const mockSetGuestState = jest.fn();
jest.mock('../src/store/GuestStore', () => ({
  __esModule: true,
  default: () => ({setGuestState: mockSetGuestState}),
}));
jest.mock('../src/store/useKeepV2Store', () => ({
  __esModule: true,
  default: (sel: any) => sel({setIsInitialized: jest.fn()}),
}));
jest.mock('../src/utils', () => ({logTrack: jest.fn()}));

it('guest login failure shows a toast and clears the loading state', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  (postMemberLoginV2 as jest.Mock).mockRejectedValue(
    new Error('Network Error'),
  );
  const navigation = {replace: jest.fn()} as any;
  let hook: ReturnType<typeof useLogin>;
  const C = () => {
    hook = useLogin({navigation});
    return null;
  };
  await act(async () => {
    TestRenderer.create(<C />);
  });
  await act(async () => {
    await hook!.handleGuestLogin();
  });
  expect(Toast.show).toHaveBeenCalled();
  expect(hook!.isLoggedProcess).toBe(false);
  expect(navigation.replace).not.toHaveBeenCalled();
});

it('kakao login clears a stale guest flag', async () => {
  (postMemberLoginV2 as jest.Mock).mockResolvedValue({
    data: {accessToken: 'a', refreshToken: 'r', isInfoRequired: false},
  });
  mockSetGuestState.mockClear();
  const navigation = {replace: jest.fn()} as any;
  let hook: ReturnType<typeof useLogin>;
  const C = () => {
    hook = useLogin({navigation});
    return null;
  };
  await act(async () => {
    TestRenderer.create(<C />);
  });
  await act(async () => {
    await hook!.handleKakaoLogin();
  });
  expect(navigation.replace).toHaveBeenCalled();
  expect(mockSetGuestState).toHaveBeenCalledWith(false);
});

it('kakao login still goes through when the push token cannot be fetched', async () => {
  const {getToken} = require('@react-native-firebase/messaging');
  (getToken as jest.Mock).mockRejectedValueOnce(
    new Error('[messaging/unregistered]'),
  );
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  (postMemberLoginV2 as jest.Mock).mockClear();
  (postMemberLoginV2 as jest.Mock).mockResolvedValue({
    data: {accessToken: 'a', refreshToken: 'r', isInfoRequired: false},
  });
  const navigation = {replace: jest.fn()} as any;
  let hook: ReturnType<typeof useLogin>;
  const C = () => {
    hook = useLogin({navigation});
    return null;
  };
  await act(async () => {
    TestRenderer.create(<C />);
  });
  await act(async () => {
    await hook!.handleKakaoLogin();
  });
  expect(postMemberLoginV2).toHaveBeenCalledWith('', 'id', 'KAKAO_KEY');
  expect(navigation.replace).toHaveBeenCalled();
  expect(warn).toHaveBeenCalled();
});
