import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axiosInstance from '../src/api/axiosIns';
import {postMemberReissue} from '../src/api/member-api';
import {navigateToLogin} from '../src/navigations/rootNavigation';
import {ACCESS_TOKEN, REFRESH_TOKEN} from '../src/constants';
import {API_MEMBER} from '../src/constants/api';
import {showToast} from '../src/utils/toast';

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      setItem: async (k: string, v: string) => void store.set(k, v),
      getItem: async (k: string) => store.get(k) ?? null,
      removeItem: async (k: string) => void store.delete(k),
      clear: async () => store.clear(),
    },
  };
});
jest.mock('react-native-device-info', () => ({
  __esModule: true,
  default: {
    getVersion: () => '1.6.0',
    getModel: () => 'Pixel',
    getSystemVersion: () => '14',
  },
}));
jest.mock('react-native-config', () => ({
  __esModule: true,
  default: {HOST: 'https://example.test'},
}));
jest.mock('react-native/Libraries/Utilities/Platform', () => ({
  __esModule: true,
  default: {OS: 'android', select: (o: any) => o.android ?? o.default},
}));
jest.mock('../src/navigations/rootNavigation', () => ({
  navigateToLogin: jest.fn(),
  navigateToSplash: jest.fn(),
}));
jest.mock('../src/utils', () => ({
  getCurrentVersion: jest.requireActual('../src/utils/common').getCurrentVersion,
}));
jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));
jest.mock('../src/api/member-api', () => ({postMemberReissue: jest.fn()}));

const adapter = jest.fn();
const reissue = postMemberReissue as jest.Mock;

const ok = (data: unknown) => ({
  data,
  status: 200,
  statusText: 'OK',
  headers: {},
  config: {},
});
const http = (status: number) =>
  Object.assign(new Error(`HTTP ${status}`), {
    isAxiosError: true,
    config: {url: 'v2/keep', headers: {}},
    response: {status, data: {}, headers: {}},
  });

beforeEach(async () => {
  jest.resetAllMocks();
  await AsyncStorage.clear();
  axiosInstance.defaults.adapter = adapter;
  axios.defaults.adapter = adapter;
});

test('one call sends exactly one request with the stored token', async () => {
  await AsyncStorage.setItem(ACCESS_TOKEN, 'abc');
  adapter.mockResolvedValue(ok({}));
  await axiosInstance.get('v2/keep');
  expect(adapter).toHaveBeenCalledTimes(1);
  expect(adapter.mock.calls[0][0].headers.Authorization).toBe('Bearer abc');
  expect(postMemberReissue).not.toHaveBeenCalled();
});

test('no Authorization header when no token is stored', async () => {
  adapter.mockResolvedValue(ok({}));
  await axiosInstance.get('v2/keep');
  expect(adapter.mock.calls[0][0].headers.Authorization).toBeUndefined();
});

test('login endpoint never gets an Authorization header', async () => {
  await AsyncStorage.setItem(ACCESS_TOKEN, 'abc');
  adapter.mockResolvedValue(ok({}));
  await axiosInstance.post(API_MEMBER.LOGIN, {});
  expect(adapter.mock.calls[0][0].headers.Authorization).toBeUndefined();
});

test('network error rejects with the original error and does not reissue', async () => {
  const err = Object.assign(new Error('Network Error'), {
    config: {},
    isAxiosError: true,
  });
  adapter.mockRejectedValue(err);
  await expect(axiosInstance.get('v2/keep')).rejects.toBe(err);
  expect(postMemberReissue).not.toHaveBeenCalled();
});

test('401 reissues once, stores new tokens, retries once', async () => {
  await AsyncStorage.setItem(ACCESS_TOKEN, 'old');
  adapter.mockRejectedValueOnce(http(401)).mockResolvedValue(ok({v: 1}));
  reissue.mockResolvedValue({
    data: {accessToken: 'new', refreshToken: 'r2'},
  });
  const res = await axiosInstance.get('v2/keep');
  expect(res.data).toEqual({v: 1});
  expect(postMemberReissue).toHaveBeenCalledTimes(1);
  expect(await AsyncStorage.getItem(ACCESS_TOKEN)).toBe('new');
  expect(await AsyncStorage.getItem(REFRESH_TOKEN)).toBe('r2');
  expect(adapter).toHaveBeenCalledTimes(2);
  expect(adapter.mock.calls[1][0].headers.Authorization).toBe('Bearer new');
});

test('failed reissue sends the user to login once and rejects', async () => {
  await AsyncStorage.setItem(ACCESS_TOKEN, 'old');
  await AsyncStorage.setItem(REFRESH_TOKEN, 'r1');
  adapter.mockRejectedValue(http(401));
  reissue.mockRejectedValue(http(401));
  await expect(axiosInstance.get('v2/keep')).rejects.toBeDefined();
  expect(navigateToLogin).toHaveBeenCalledTimes(1);
  expect(showToast).toHaveBeenCalledTimes(1);
  expect(adapter).toHaveBeenCalledTimes(1);
});

test('failed reissue forgets this phone\'s ad consent so the next person is asked again', async () => {
  await AsyncStorage.setItem(ACCESS_TOKEN, 'old');
  await AsyncStorage.setItem(REFRESH_TOKEN, 'r1');
  await AsyncStorage.setItem('REMINDER_CONSENT', JSON.stringify({agreed: true, at: 'x'}));
  await AsyncStorage.setItem('REMINDER_CONSENT_UNSYNCED', '1');
  adapter.mockRejectedValue(http(401));
  reissue.mockRejectedValue(http(401));
  await expect(axiosInstance.get('v2/keep')).rejects.toBeDefined();
  expect(await AsyncStorage.getItem('REMINDER_CONSENT')).toBeNull();
  expect(await AsyncStorage.getItem('REMINDER_CONSENT_UNSYNCED')).toBeNull();
});

test('401 with no stored tokens (just logged out or withdrew) rejects quietly', async () => {
  adapter.mockRejectedValue(http(401));
  await expect(axiosInstance.get('v2/keep')).rejects.toBeDefined();
  expect(postMemberReissue).not.toHaveBeenCalled();
  expect(showToast).not.toHaveBeenCalled();
  expect(navigateToLogin).not.toHaveBeenCalled();
});

test('reissue failing without a server response (offline) does not toast or go to login', async () => {
  adapter.mockRejectedValue(http(401));
  const offline = Object.assign(new Error('Network Error'), {isAxiosError: true});
  reissue.mockRejectedValue(offline);
  await expect(axiosInstance.get('v2/keep')).rejects.toBeDefined();
  expect(navigateToLogin).not.toHaveBeenCalled();
  expect(showToast).not.toHaveBeenCalled();
});

test('a server error while reissuing keeps the member signed in', async () => {
  await AsyncStorage.setItem(ACCESS_TOKEN, 'old');
  await AsyncStorage.setItem(REFRESH_TOKEN, 'r1');
  adapter.mockRejectedValue(http(401));
  reissue.mockRejectedValue(http(503));
  await expect(axiosInstance.get('v2/keep')).rejects.toBeDefined();
  expect(navigateToLogin).not.toHaveBeenCalled();
  expect(await AsyncStorage.getItem(REFRESH_TOKEN)).toBe('r1');
});

test('a token passed by the caller wins over the stored one', async () => {
  await AsyncStorage.setItem(ACCESS_TOKEN, 'visitor');
  adapter.mockResolvedValue(ok({}));
  await axiosInstance.post('v2/x', {}, {headers: {Authorization: 'Bearer m'}});
  expect(adapter.mock.calls[0][0].headers.Authorization).toBe('Bearer m');
});

test('offline reissue keeps the ad consent', async () => {
  await AsyncStorage.setItem(ACCESS_TOKEN, 'old');
  await AsyncStorage.setItem(REFRESH_TOKEN, 'r1');
  await AsyncStorage.setItem('REMINDER_CONSENT', JSON.stringify({agreed: true, at: 'x'}));
  adapter.mockRejectedValue(http(401));
  reissue.mockRejectedValue(Object.assign(new Error('Network Error'), {isAxiosError: true}));
  await expect(axiosInstance.get('v2/keep')).rejects.toBeDefined();
  expect(await AsyncStorage.getItem('REMINDER_CONSENT')).not.toBeNull();
});

test('User-Agent carries the real version, timeout is 10s', () => {
  expect(axiosInstance.defaults.headers['User-Agent']).toMatch(
    /^Singsongsangsong\/1\.6\.0 \(Android; /,
  );
  expect(axiosInstance.defaults.timeout).toBe(10000);
});
