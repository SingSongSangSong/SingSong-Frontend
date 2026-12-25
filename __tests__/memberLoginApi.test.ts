import {getToken} from '@react-native-firebase/messaging';
import axiosInstance from '../src/api/axiosIns';
import {postMemberLoginV2, postMemberLogout} from '../src/api/member-api';

jest.mock('@react-native-firebase/messaging', () => ({
  getMessaging: jest.fn(),
  getToken: jest.fn(),
}));

jest.mock('../src/api/axiosIns', () => ({
  __esModule: true,
  default: {post: jest.fn().mockResolvedValue({data: {}})},
}));

const sent = () => (axiosInstance.post as jest.Mock).mock.calls.pop()[1];

it('회원 가입은 첫 보관함을 공개로 부탁한다', async () => {
  await postMemberLoginV2('t', 'id', 'KAKAO_KEY');
  expect(sent()).toMatchObject({publicKeepList: true, deviceToken: 't'});
});

it('게스트는 부탁하지 않는다', async () => {
  await postMemberLoginV2('', '', 'Anonymous');
  expect(sent()).not.toHaveProperty('publicKeepList');
});

describe('로그아웃', () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('이 폰의 알림 토큰을 함께 보낸다', async () => {
    jest.useFakeTimers();
    (getToken as jest.Mock).mockResolvedValueOnce('t1');
    await postMemberLogout();
    expect(sent()).toMatchObject({deviceToken: 't1'});
    expect(jest.getTimerCount()).toBe(0); // 2초 타이머가 남지 않는다
  });

  it('토큰을 못 얻어도 로그아웃한다', async () => {
    (getToken as jest.Mock).mockRejectedValueOnce(new Error('no apns'));
    await postMemberLogout();
    expect(sent()).not.toHaveProperty('deviceToken');
  });

  it('토큰 요청이 안 끝나면 2초 뒤 토큰 없이 보내고 한 번 알린다', async () => {
    jest.useFakeTimers();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    (getToken as jest.Mock).mockReturnValueOnce(new Promise(() => {}));
    const done = postMemberLogout();
    await jest.advanceTimersByTimeAsync(2000);
    await done;
    expect(sent()).not.toHaveProperty('deviceToken');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('2초');
  });
});
