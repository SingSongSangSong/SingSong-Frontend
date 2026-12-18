import {mapSearchUrl} from '../src/utils/map';

it('builds the coin noraebang search urls', () => {
  expect(mapSearchUrl('kakao')).toBe(
    'https://map.kakao.com/link/search/%EC%BD%94%EC%9D%B8%EB%85%B8%EB%9E%98%EB%B0%A9',
  );
  expect(mapSearchUrl('naver')).toBe(
    'https://map.naver.com/p/search/%EC%BD%94%EC%9D%B8%EB%85%B8%EB%9E%98%EB%B0%A9',
  );
});

it('alerts when the map app cannot be opened', async () => {
  const {Alert, Linking} = require('react-native');
  const {openMapChooser} = require('../src/utils/map');
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('x'));
  openMapChooser();
  (alert.mock.calls[0][2] as any)[0].onPress();
  await new Promise<void>(r => setTimeout(r, 0));
  expect(alert).toHaveBeenLastCalledWith('지도를 열 수 없어요');
});
