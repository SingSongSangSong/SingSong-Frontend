import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';

const ORDER = [
  'HomeSearchBar',
  'SingNowModule',
  'TaglistModule',
  'HotTrendingModule',
  'LlmModule',
  'LatestCommentModule',
  'NewSongModule',
];

jest.mock('../src/components', () => {
  const {View} = require('react-native');
  const stub = (name: string) => () => <View testID={name} />;
  return {
    IconButton: () => null,
    HomeSearchBar: stub('HomeSearchBar'),
    SingNowModule: stub('SingNowModule'),
    TaglistModule: stub('TaglistModule'),
    HotTrendingModule: stub('HotTrendingModule'),
    LlmModule: stub('LlmModule'),
    LatestCommentModule: stub('LatestCommentModule'),
    NewSongModule: stub('NewSongModule'),
    RecentCommentSongModule: stub('RecentCommentSongModule'),
  };
});
jest.mock('../src/constants', () => ({
  ...jest.requireActual('../src/constants'),
  AI_ENABLED: true,
}));
jest.mock('../src/utils', () => ({
  logButtonClick: jest.fn(),
  logPageView: jest.fn(),
  logTrack: jest.fn(),
}));
jest.mock('../src/assets/svg/settings.svg', () => () => null);
jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));
jest.mock('react-native-permissions', () => ({
  RESULTS: {GRANTED: 'granted', UNAVAILABLE: 'unavailable'},
}));
jest.mock('../src/store/TrackingStore', () => () => ({
  getTrackingStatus: async () => null,
}));
jest.mock('../src/store/useSongStore', () => (sel: any) =>
  sel({loadingVisible: false}),
);
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));

import HomeScreen from '../src/screens/home/HomeScreen';

it('renders home modules in the agreed order, without recent-comment songs', async () => {
  let r: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <HomeScreen
        {...({navigation: {navigate: jest.fn()}, route: {name: 'home'}} as any)}
      />,
    );
  });
  const ids = r!.root
    .findAll(n => typeof n.type === 'string' && !!n.props.testID)
    .map(n => n.props.testID);
  expect(ids).toEqual(ORDER);
});
