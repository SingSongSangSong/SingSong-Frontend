import axiosInstance from '../src/api/axiosIns';
import {postMemberLoginV2} from '../src/api/member-api';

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
