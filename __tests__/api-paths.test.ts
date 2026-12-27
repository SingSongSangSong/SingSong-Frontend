import {
  API_KEEP_LIST,
  API_MEMBER,
  API_POST,
  API_SEARCH,
  API_SONG,
} from '../src/constants/api';
import {deletePostComment} from '../src/api/post-api';
import {getMemberPreference, putMemberPreference} from '../src/api/member-api';
import {
  getPopularSung,
  getSingNow,
  getStarterSongs,
  postRcdRecommendationLlm,
} from '../src/api/song-api';
import {applyLang} from '../src/i18n';
import axiosInstance from '../src/api/axiosIns';

jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('react-native-permissions', () => ({}));

jest.mock('../src/api/axiosIns', () => ({
  __esModule: true,
  default: {get: jest.fn(), delete: jest.fn(), post: jest.fn(), put: jest.fn()},
}));

test('search keyword is encoded', () => {
  expect(API_SEARCH.SEARCH_KEYWORD('a/b?c#d%')).toBe(
    'v2/search/a%2Fb%3Fc%23d%25',
  );
  expect(API_SEARCH.SEARCH_KEYWORD('사랑')).toBe(
    'v2/search/%EC%82%AC%EB%9E%91',
  );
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

test('sing-now path', () => {
  expect(API_SONG.SING_NOW).toBe('v1/recommend/sing-now');
});

test('putMemberPreference omits the tags key when tags is not given', async () => {
  (axiosInstance.put as jest.Mock).mockResolvedValue({data: {}});
  await putMemberPreference({vocalRange: 'low', preferEasy: null});
  const body = (axiosInstance.put as jest.Mock).mock.calls.at(-1)[1];
  expect(Object.keys(body)).not.toContain('tags');
});

test('putMemberPreference sends tags when given', async () => {
  (axiosInstance.put as jest.Mock).mockResolvedValue({data: {}});
  await putMemberPreference({
    vocalRange: 'low',
    preferEasy: null,
    tags: ['ballad'],
  });
  expect(axiosInstance.put).toHaveBeenLastCalledWith('/v1/member/preference', {
    vocalRange: 'low',
    preferEasy: null,
    tags: ['ballad'],
  });
});

test('getSingNow unwraps res.data.data', async () => {
  const data = {songs: [], needsTaste: true};
  (axiosInstance.get as jest.Mock).mockResolvedValue({data: {data}});
  expect(await getSingNow()).toEqual(data);
  expect(axiosInstance.get).toHaveBeenLastCalledWith('v1/recommend/sing-now');
});

test('getMemberPreference unwraps res.data.data', async () => {
  const pref = {vocalRange: 'mid', preferEasy: false, answered: true};
  (axiosInstance.get as jest.Mock).mockResolvedValue({data: {data: pref}});
  expect(await getMemberPreference()).toEqual(pref);
});

test('getPopularSung reads data.songs from the popular-sung route', async () => {
  (axiosInstance.get as jest.Mock).mockResolvedValue({
    data: {data: {songs: [{songId: 1}]}},
  });
  await expect(getPopularSung()).resolves.toEqual([{songId: 1}]);
  expect(axiosInstance.get).toHaveBeenCalledWith('v1/recommend/popular-sung');
  expect(API_SONG.POPULAR_SUNG).toBe('v1/recommend/popular-sung');
});

test('public keep list paths', () => {
  expect(API_KEEP_LIST.PUBLIC_SONGS(5)).toBe('v1/keep-lists/public/5/songs');
  expect(API_KEEP_LIST.PUBLIC_REPORT(5)).toBe('v1/keep-lists/public/5/report');
  expect(API_KEEP_LIST.LIKE(5)).toBe('v1/keep/5/like');
});

test('AI 질문은 앱에서 고른 언어를 같이 보낸다', async () => {
  (axiosInstance.post as jest.Mock).mockResolvedValue({data: {}});
  applyLang('en');
  try {
    await postRcdRecommendationLlm('IU');
  } finally {
    applyLang('ko');
  }
  expect((axiosInstance.post as jest.Mock).mock.calls.at(-1)[1]).toEqual({
    userInput: 'IU',
    lang: 'en',
  });
});

test('대표곡은 고른 종류를 쉼표로 묶어 묻고 가수 이름 칸을 앱에 맞춘다', async () => {
  (axiosInstance.get as jest.Mock).mockResolvedValue({
    data: {data: [{songId: 1, artistName: '周杰伦', kind: 'cpop'}]},
  });
  await expect(getStarterSongs(['cpop', 'kpop'])).resolves.toEqual([
    {songId: 1, artistName: '周杰伦', singerName: '周杰伦', kind: 'cpop'},
  ]);
  expect(axiosInstance.get).toHaveBeenLastCalledWith(
    'v1/songs/starter?kinds=cpop,kpop',
  );
});
