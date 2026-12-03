import {API_MEMBER, API_POST, API_SEARCH} from '../src/constants/api';

test('api constants are importable and login path is v2', () => {
  expect(API_MEMBER.LOGIN).toBe('/v2/member/login');
  expect(typeof API_POST.POST_POST(1)).toBe('string');
  expect(API_SEARCH.SEARCH_SONG_NAME).toBe('v2/search/song-name');
});
