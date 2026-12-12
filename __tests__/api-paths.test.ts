import {API_MEMBER, API_POST, API_SEARCH} from '../src/constants/api';
import {deletePostComment} from '../src/api/post-api';
import {getMemberPreference, putMemberPreference} from '../src/api/member-api';
import axiosInstance from '../src/api/axiosIns';

jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('react-native-permissions', () => ({}));

jest.mock('../src/api/axiosIns', () => ({
  __esModule: true,
  default: {get: jest.fn(), delete: jest.fn(), post: jest.fn(), put: jest.fn()},
}));

test('search keyword is encoded', () => {
  expect(API_SEARCH.SEARCH_KEYWORD('a/b?c#d%')).toBe('v2/search/a%2Fb%3Fc%23d%25');
  expect(API_SEARCH.SEARCH_KEYWORD('사랑')).toBe('v2/search/%EC%82%AC%EB%9E%91');
});

test('post comment delete path matches the server route', () => {
  expect(API_POST.POST_COMMENT_DELETE(7)).toBe('/v1/posts/comments/7');
});

test('deletePostComment uses DELETE', async () => {
  (axiosInstance.delete as jest.Mock).mockResolvedValue({data: {}});
  await deletePostComment(7);
  expect(axiosInstance.delete).toHaveBeenCalledWith('/v1/posts/comments/7');
  expect(axiosInstance.get).not.toHaveBeenCalled();
});

test('member preference path', () => {
  expect(API_MEMBER.PREFERENCE).toBe('/v1/member/preference');
});

test('putMemberPreference uses PUT with the body', async () => {
  (axiosInstance.put as jest.Mock).mockResolvedValue({data: {}});
  await putMemberPreference({vocalRange: 'high', preferEasy: true});
  expect(axiosInstance.put).toHaveBeenCalledWith('/v1/member/preference', {
    vocalRange: 'high',
    preferEasy: true,
  });
});

test('getMemberPreference unwraps res.data.data', async () => {
  const pref = {vocalRange: 'mid', preferEasy: false, answered: true};
  (axiosInstance.get as jest.Mock).mockResolvedValue({data: {data: pref}});
  expect(await getMemberPreference()).toEqual(pref);
});
