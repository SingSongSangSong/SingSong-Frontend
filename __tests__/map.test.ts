import {mapSearchUrl} from '../src/utils/map';

it('builds the coin noraebang search urls', () => {
  expect(mapSearchUrl('kakao')).toBe(
    'https://map.kakao.com/link/search/%EC%BD%94%EC%9D%B8%EB%85%B8%EB%9E%98%EB%B0%A9',
  );
  expect(mapSearchUrl('naver')).toBe(
    'https://map.naver.com/p/search/%EC%BD%94%EC%9D%B8%EB%85%B8%EB%9E%98%EB%B0%A9',
  );
});
