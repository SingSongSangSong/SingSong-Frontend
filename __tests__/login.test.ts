import AsyncStorage from '@react-native-async-storage/async-storage';
import * as amplitude from '@amplitude/analytics-react-native';
import {getKeepV2, postKeep} from '../src/api/keep-api';
import {
  addKeepListSongs,
  createKeepList,
  deleteKeepList,
  getKeepLists,
} from '../src/api/keepList-api';
import {
  getDeviceToken,
  getMember,
  getMemberPreference,
  postMemberLoginExtra,
  postMemberLoginV2,
  putMemberPreference,
} from '../src/api/member-api';
import GuestStore from '../src/store/GuestStore';
import useMemberStore from '../src/store/useMemberStore';
import {
  beginMemberLogin,
  finishMemberLogin,
  saveProfile,
  startVisitor,
} from '../src/utils/login';
import {saveGuestSongs, sendGuestSongs} from '../src/utils/guestSongs';

jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));
const mockStore = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: async (k: string, v: string) => void mockStore.set(k, v),
  getItem: async (k: string) => mockStore.get(k) ?? null,
  removeItem: async (k: string) => void mockStore.delete(k),
}));
jest.mock('../src/api/keep-api', () => ({
  getKeepV2: jest.fn(),
  postKeep: jest.fn(),
}));
jest.mock('../src/api/keepList-api', () => ({
  addKeepListSongs: jest.fn(),
  createKeepList: jest.fn(),
  deleteKeepList: jest.fn(),
  getKeepLists: jest.fn(),
}));
jest.mock('../src/api/member-api', () => ({
  getDeviceToken: jest.fn(),
  getMember: jest.fn(),
  getMemberPreference: jest.fn(),
  postMemberLoginExtra: jest.fn(),
  postMemberLoginV2: jest.fn(),
  putMemberPreference: jest.fn(),
}));
jest.mock('../src/utils/reminder', () => ({resendConsentAfterLogin: jest.fn()}));

const m = (f: unknown) => f as jest.Mock;
const jwt = (memberId: number) =>
  `h.${(globalThis as any).btoa(JSON.stringify({memberId, exp: 9e9}))}.s`;
const answer = (memberId: number, isInfoRequired = false) =>
  m(postMemberLoginV2).mockResolvedValue({
    data: {accessToken: jwt(memberId), refreshToken: `r${memberId}`, isInfoRequired},
  });
const now = () => mockStore.get('ACCESS_TOKEN');
const guestSongs = (...ids: number[]) =>
  m(getKeepV2).mockResolvedValue({data: {songs: ids.map(songId => ({songId}))}});
const lists = (isPublic: boolean) =>
  m(getKeepLists).mockResolvedValue([{keepListId: 9, isDefault: true, isPublic}]);

beforeEach(async () => {
  jest.resetAllMocks();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  m(getMember).mockResolvedValue({data: {}});
  m(getDeviceToken).mockResolvedValue('push');
  mockStore.clear();
  mockStore.set('ACCESS_TOKEN', jwt(1));
  mockStore.set('REFRESH_TOKEN', 'r1');
  await GuestStore().setGuestState(true);
  guestSongs();
  lists(false);
  m(getMemberPreference).mockResolvedValue({answered: false});
});

const login = async () => {
  const r = await beginMemberLogin('KAKAO_KEY', 'id', 'keep');
  await finishMemberLogin();
  return r;
};

it('약관이 남은 새 회원은 마칠 때까지 방문자다', async () => {
  answer(2, true);
  expect(await beginMemberLogin('KAKAO_KEY', 'id', 'keep')).toEqual({
    terms: true,
    publicKeep: true,
  });
  expect(now()).toBe(jwt(1));
  expect(await GuestStore().getGuestState()).toBe(true);

  await saveProfile('1998', 'FEMALE'); // 회원 토큰으로 보낸다
  expect(postMemberLoginExtra).toHaveBeenCalledWith('1998', 'FEMALE', jwt(2));

  await finishMemberLogin();
  expect(now()).toBe(jwt(2));
  expect(mockStore.get('REFRESH_TOKEN')).toBe('r2');
  expect(await GuestStore().getGuestState()).toBe(false);
  expect(useMemberStore.getState().provider).toBe('KAKAO_KEY');
  expect(amplitude.track).toHaveBeenCalledWith('login_success', {
    provider: 'KAKAO_KEY',
    where: 'keep',
    new: true,
  });
});

it('약관을 닫았던 회원은 다음 로그인에 약관이 다시 나오고, 마치면 안 나온다', async () => {
  answer(2, true);
  await beginMemberLogin('KAKAO_KEY', 'id', 'keep');
  answer(2); // 서버는 두 번째부터 약관이 필요 없다고 한다
  expect((await login()).terms).toBe(true);
  await GuestStore().setGuestState(true);
  expect((await login()).terms).toBe(false);
});

it('로그인이 실패하면 방문자 토큰이 그대로다', async () => {
  m(postMemberLoginV2).mockRejectedValue(new Error('500'));
  await expect(beginMemberLogin('KAKAO_KEY', 'id', 'keep')).rejects.toThrow();
  expect(now()).toBe(jwt(1));
  expect(await GuestStore().getGuestState()).toBe(true);
});

it('방문자가 담은 곡이 있으면 새 회원의 보관함은 비공개로 만들고 곡을 옮긴다', async () => {
  guestSongs(5, 6);
  answer(2, true);
  const r = await login();
  expect(r.publicKeep).toBe(false);
  expect(postMemberLoginV2).toHaveBeenCalledWith(
    'push',
    'id',
    'KAKAO_KEY',
    false,
  );
  expect(postKeep).toHaveBeenCalledWith([5, 6]);
  await sendGuestSongs();
  expect(postKeep).toHaveBeenCalledTimes(1); // 다 옮겼으면 다시 안 한다
});

it('기본 보관함이 공개인 회원은 비공개 보관함을 만들어 넣는다', async () => {
  guestSongs(5);
  lists(true);
  m(createKeepList).mockResolvedValue({keepListId: 33});
  answer(2);
  await login();
  expect(createKeepList).toHaveBeenCalledWith('전에 담은 노래', false);
  expect(addKeepListSongs).toHaveBeenCalledWith(33, [5]);
  expect(postKeep).not.toHaveBeenCalled();
});

it('새 보관함에 넣다 실패하면 빈 보관함을 지우고 나중에 다시 한다', async () => {
  guestSongs(5);
  lists(true);
  m(createKeepList).mockResolvedValue({keepListId: 33});
  m(addKeepListSongs).mockRejectedValueOnce(new Error('500'));
  answer(2);
  await login();
  expect(deleteKeepList).toHaveBeenCalledWith(33);
  expect(now()).toBe(jwt(2)); // 로그인은 된다
  await sendGuestSongs();
  expect(addKeepListSongs).toHaveBeenCalledTimes(2);
});

it('못 옮긴 곡은 로그아웃한 뒤 다른 사람에게 가지 않는다', async () => {
  guestSongs(5);
  m(postKeep).mockRejectedValueOnce(new Error('500'));
  answer(2);
  await login();
  guestSongs();
  answer(3);
  await startVisitor();
  answer(4);
  await login();
  expect(postKeep).toHaveBeenCalledTimes(1);
});

it('게스트 토큰이 만료돼 새 방문자가 돼도 저장해 둔 곡을 옮긴다', async () => {
  guestSongs(5);
  await saveGuestSongs();
  guestSongs();
  answer(3);
  await startVisitor();
  expect(now()).toBe(jwt(3));
  answer(4);
  await login();
  expect(postKeep).toHaveBeenCalledWith([5]);
});

it('게스트가 그 사이 뺀 곡은 되살아나지 않는다', async () => {
  guestSongs(5, 6);
  await saveGuestSongs();
  guestSongs(6);
  answer(2);
  await login();
  expect(postKeep).toHaveBeenCalledWith([6]);
});

it('게스트의 곡을 한 번도 못 읽었으면 로그인하지 않는다(곡을 잃지 않게)', async () => {
  m(getKeepV2).mockRejectedValue(new Error('500'));
  answer(2);
  await expect(beginMemberLogin('KAKAO_KEY', 'id', 'keep')).rejects.toThrow();
  expect(postMemberLoginV2).not.toHaveBeenCalled();
});

it('방문자가 고른 취향은 회원에게 취향이 없을 때만 옮긴다', async () => {
  const taste = {vocalRange: null, preferEasy: null, tags: ['ballads'], singGender: 'female', singGenderChosen: true, answered: true};
  answer(2);
  m(getMemberPreference).mockResolvedValueOnce(taste);
  await login();
  expect(putMemberPreference).toHaveBeenCalledWith({
    vocalRange: null,
    preferEasy: null,
    tags: ['ballads'],
    singGender: 'female',
  });
  await GuestStore().setGuestState(true);
  m(putMemberPreference).mockClear();
  m(getMemberPreference).mockResolvedValue(taste); // 회원도 이미 골랐다
  await login();
  expect(putMemberPreference).not.toHaveBeenCalled();
});

it('방문자 로그인이 실패하면 아무것도 바꾸지 않는다', async () => {
  m(postMemberLoginV2).mockRejectedValue(new Error('Network Error'));
  await expect(startVisitor()).rejects.toThrow();
  expect(now()).toBe(jwt(1));
  expect(await AsyncStorage.getItem('REFRESH_TOKEN')).toBe('r1');
});
