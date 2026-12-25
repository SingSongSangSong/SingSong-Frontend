import AsyncStorage from '@react-native-async-storage/async-storage';
import TokenStore from '../src/store/TokenStore';
import {postMemberReissue} from '../src/api/member-api';
import {navigateToLogin} from '../src/navigations/rootNavigation';
import {showToast} from '../src/utils';
import {ACCESS_TOKEN, REFRESH_TOKEN} from '../src/constants';

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      setItem: async (k: string, v: string) => void store.set(k, v),
      getItem: async (k: string) => store.get(k) ?? null,
      removeItem: async (k: string) => void store.delete(k),
    },
  };
});
jest.mock('../src/navigations/rootNavigation', () => ({navigateToLogin: jest.fn()}));
jest.mock('../src/utils', () => ({showToast: jest.fn()}));
jest.mock('../src/api/member-api', () => ({postMemberReissue: jest.fn()}));

const jwt = (exp: number) =>
  `h.${(globalThis as any).btoa(JSON.stringify({exp}))}.s`;
const now = Math.floor(Date.now() / 1000);
const expiredAccess = jwt(now - 100);
const validRefresh = jwt(now + 10000);
const reissue = postMemberReissue as jest.Mock;

beforeEach(async () => {
  jest.clearAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  await AsyncStorage.setItem(ACCESS_TOKEN, expiredAccess);
  await AsyncStorage.setItem(REFRESH_TOKEN, validRefresh);
});

describe('reissue failure without a server response (offline/timeout)', () => {
  const networkError = () => new Error('Network Error');

  it('getIsValidToken keeps tokens and returns true', async () => {
    reissue.mockRejectedValue(networkError());
    expect(await TokenStore().getIsValidToken()).toBe(true);
    expect(await AsyncStorage.getItem(ACCESS_TOKEN)).toBe(expiredAccess);
    expect(await AsyncStorage.getItem(REFRESH_TOKEN)).toBe(validRefresh);
  });

  it('getAccessToken returns the old token without toast or navigation', async () => {
    reissue.mockRejectedValue(networkError());
    expect(await TokenStore().getAccessToken()).toBe(expiredAccess);
    expect(showToast).not.toHaveBeenCalled();
    expect(navigateToLogin).not.toHaveBeenCalled();
  });
});

describe('reissue rejected by the server', () => {
  const rejected = () =>
    Object.assign(new Error('401'), {response: {status: 401}});

  it('getIsValidToken clears tokens and returns false', async () => {
    reissue.mockRejectedValue(rejected());
    expect(await TokenStore().getIsValidToken()).toBe(false);
    expect(await AsyncStorage.getItem(ACCESS_TOKEN)).toBeNull();
    expect(await AsyncStorage.getItem(REFRESH_TOKEN)).toBeNull();
  });

  it('getAccessToken toasts, goes to login and rethrows', async () => {
    reissue.mockRejectedValue(rejected());
    await expect(TokenStore().getAccessToken()).rejects.toThrow('401');
    expect(showToast).toHaveBeenCalled();
    expect(navigateToLogin).toHaveBeenCalled();
  });
});

describe('session ended: forget this phone\'s ad consent (the next login may be someone else)', () => {
  const consent = JSON.stringify({agreed: true, at: 'x'});
  const rejected = () =>
    Object.assign(new Error('401'), {response: {status: 401}});
  const consentLeft = async () =>
    [await AsyncStorage.getItem('REMINDER_CONSENT'), await AsyncStorage.getItem('REMINDER_CONSENT_UNSYNCED')];

  beforeEach(async () => {
    await AsyncStorage.setItem('REMINDER_CONSENT', consent);
    await AsyncStorage.setItem('REMINDER_CONSENT_UNSYNCED', '1');
  });

  it('getIsValidToken with a rejected reissue', async () => {
    reissue.mockRejectedValue(rejected());
    expect(await TokenStore().getIsValidToken()).toBe(false);
    expect(await consentLeft()).toEqual([null, null]);
  });

  it('getIsValidToken with an expired refresh token', async () => {
    await AsyncStorage.setItem(REFRESH_TOKEN, jwt(now - 10));
    expect(await TokenStore().getIsValidToken()).toBe(false);
    expect(await consentLeft()).toEqual([null, null]);
  });

  it('getAccessToken with a rejected reissue', async () => {
    reissue.mockRejectedValue(rejected());
    await expect(TokenStore().getAccessToken()).rejects.toThrow('401');
    expect(await consentLeft()).toEqual([null, null]);
  });

  it('getAccessToken with an expired refresh token', async () => {
    await AsyncStorage.setItem(REFRESH_TOKEN, jwt(now - 10));
    await expect(TokenStore().getAccessToken()).rejects.toThrow();
    expect(await consentLeft()).toEqual([null, null]);
  });

  it('keeps it when the reissue fails offline', async () => {
    reissue.mockRejectedValue(new Error('Network Error'));
    expect(await TokenStore().getIsValidToken()).toBe(true);
    expect(await consentLeft()).toEqual([consent, '1']);
  });
});
