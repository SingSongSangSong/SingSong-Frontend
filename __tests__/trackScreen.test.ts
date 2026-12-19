import * as amplitude from '@amplitude/analytics-react-native';
import {trackScreen} from '../src/utils/amplitude';

jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));

test('sends Screen Viewed only when the screen changes', () => {
  trackScreen('_Home');
  trackScreen('_Home');
  trackScreen(undefined);
  trackScreen('_Search');

  expect((amplitude.track as jest.Mock).mock.calls).toEqual([
    ['Screen Viewed', {screen: '_Home', previous_screen: undefined}],
    ['Screen Viewed', {screen: '_Search', previous_screen: '_Home'}],
  ]);
});
