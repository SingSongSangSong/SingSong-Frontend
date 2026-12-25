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
const mockGoogleSignIn = jest.fn();
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(async () => true),
    signOut: jest.fn(async () => null),
    signIn: (...args: any[]) => mockGoogleSignIn(...args),
  },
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
jest.mock('../src/utils/reminder', () => ({
  resendConsentAfterLogin: jest.fn(),
}));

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

const renderLogin = async () => {
  const navigation = {replace: jest.fn()} as any;
  let hook: ReturnType<typeof useLogin>;
  const C = () => {
    hook = useLogin({navigation});
    return null;
  };
  await act(async () => {
    TestRenderer.create(<C />);
  });
  return {navigation, hook: () => hook!};
};

it('guest login opens the onboarding', async () => {
  (postMemberLoginV2 as jest.Mock).mockResolvedValue({
    data: {accessToken: 'a', refreshToken: 'r', isInfoRequired: false},
  });
  const {navigation, hook} = await renderLogin();
  await act(async () => {
    await hook().handleGuestLogin();
  });
  expect(navigation.replace).toHaveBeenCalledWith('Onboarding', {
    from: 'signup',
  });
});

it('a returning member goes straight to the app', async () => {
  (postMemberLoginV2 as jest.Mock).mockResolvedValue({
    data: {accessToken: 'a', refreshToken: 'r', isInfoRequired: false},
  });
  const {navigation, hook} = await renderLogin();
  await act(async () => {
    await hook().handleKakaoLogin();
  });
  expect(navigation.replace).toHaveBeenCalledWith('Main');
});

it('google login sends the Google id token as GOOGLE_KEY', async () => {
  mockGoogleSignIn.mockResolvedValue({
    type: 'success',
    data: {idToken: 'gid', user: {email: 'a@gmail.com'}},
  });
  (postMemberLoginV2 as jest.Mock).mockClear();
  (postMemberLoginV2 as jest.Mock).mockResolvedValue({
    data: {accessToken: 'a', refreshToken: 'r', isInfoRequired: true},
  });
  mockSetGuestState.mockClear();
  const {navigation, hook} = await renderLogin();
  await act(async () => {
    await hook().handleGoogleLogin();
  });
  expect((postMemberLoginV2 as jest.Mock).mock.calls[0].slice(1)).toEqual([
    'gid',
    'GOOGLE_KEY',
  ]);
  expect(mockSetGuestState).toHaveBeenCalledWith(false);
  expect(navigation.replace).toHaveBeenCalledWith('Terms');
});

it('cancelling the Google account picker stays on the login screen quietly', async () => {
  mockGoogleSignIn.mockResolvedValue({type: 'cancelled', data: null});
  (postMemberLoginV2 as jest.Mock).mockClear();
  (Toast.show as jest.Mock).mockClear();
  const {navigation, hook} = await renderLogin();
  await act(async () => {
    await hook().handleGoogleLogin();
  });
  expect(postMemberLoginV2).not.toHaveBeenCalled();
  expect(Toast.show).not.toHaveBeenCalled();
  expect(navigation.replace).not.toHaveBeenCalled();
  expect(hook().isLoggedProcess).toBe(false);
});

it('a successful login resends the consent answered before login', async () => {
  const {resendConsentAfterLogin} = require('../src/utils/reminder');
  const resend = resendConsentAfterLogin as jest.Mock;
  mockGoogleSignIn.mockResolvedValue({
    type: 'success',
    data: {idToken: 'gid', user: {email: 'a@gmail.com'}},
  });
  (postMemberLoginV2 as jest.Mock).mockResolvedValue({
    data: {accessToken: 'a', refreshToken: 'r', isInfoRequired: false},
  });
  const {hook} = await renderLogin();
  for (const login of ['handleKakaoLogin', 'handleGoogleLogin', 'handleGuestLogin'] as const) {
    resend.mockClear();
    await act(async () => {
      await hook()[login]();
    });
    expect(resend).toHaveBeenCalledTimes(1);
  }

  resend.mockClear();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  (postMemberLoginV2 as jest.Mock).mockRejectedValue(new Error('Network Error'));
  await act(async () => {
    await hook().handleKakaoLogin();
  });
  expect(resend).not.toHaveBeenCalled();
});
