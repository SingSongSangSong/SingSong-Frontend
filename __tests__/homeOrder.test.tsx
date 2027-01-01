import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';

const ORDER = [
  'FirstSongsCard',
  'HomeSearchBar',
  'SimilarSongsRow',
  'SingNowModule',
  'TaglistModule',
  'HotTrendingModule',
  'LlmModule',
  'PopularSungModule',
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
    PopularSungModule: stub('PopularSungModule'),
    NewSongModule: stub('NewSongModule'),
    RecentCommentSongModule: stub('RecentCommentSongModule'),
  };
});
jest.mock('../src/components/module/StarterModule', () => {
  const {TouchableOpacity} = require('react-native');
  return {
    StarterModule: ({onPressSong}: {onPressSong: (song: object) => void}) => (
      <TouchableOpacity
        testID="StarterModule"
        onPress={() =>
          onPressSong({
            songId: 7,
            songNumber: 1007,
            songName: 'Ditto',
            singerName: 'NewJeans',
            album: '',
            isMr: false,
            kind: 'kpop',
          })
        }
      />
    ),
  };
});
jest.mock('../src/components/module/FirstSongsCard', () => {
  const {TouchableOpacity} = require('react-native');
  return {
    FirstSongsCard: ({onPress}: {onPress: () => void}) => (
      <TouchableOpacity testID="FirstSongsCard" onPress={onPress} />
    ),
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
jest.mock(
  '../src/store/useSongStore',
  () => (sel: any) => sel({loadingVisible: false}),
);
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));

jest.mock('../src/hooks/useKonoPrompt', () => () => mockPrompt.current);
jest.mock('../src/components/kono/KonoPromptCard', () => {
  const {View} = require('react-native');
  return () => <View testID="KonoPromptCard" />;
});

const mockPrompt: {current: object} = {
  current: {kono: null, dismiss: jest.fn()},
};

import {Linking} from 'react-native';
import {applyLang} from '../src/i18n';
import HomeScreen from '../src/screens/home/HomeScreen';

const render = async (navigate = jest.fn()) => {
  let r: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <HomeScreen
        {...({navigation: {navigate}, route: {name: 'home'}} as any)}
      />,
    );
  });
  r!.root
    .findAllByProps({testID: 'StarterModule'})
    .slice(0, 1)
    .forEach(n => act(() => n.props.onPress()));
  const ids = r!.root
    .findAll(n => typeof n.type === 'string' && !!n.props.testID)
    .map(n => n.props.testID);
  return ids;
};

it('renders home modules in the agreed order, without the comment strip', async () => {
  expect(await render()).toEqual(ORDER);
});

it('puts the kono prompt card above the first module', async () => {
  mockPrompt.current = {
    kono: {konoId: 1, name: '코인왕', lat: 0, lng: 0, coin: null, rated: false},
    dismiss: jest.fn(),
  };
  expect(await render()).toEqual(['KonoPromptCard', ...ORDER]);
});

it('한국어가 아니면 고른 언어의 이용법 웹을 연다', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  mockPrompt.current = {kono: null, dismiss: jest.fn()};
  applyLang('vi');
  try {
    let r!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      r = TestRenderer.create(
        <HomeScreen
          {...({
            navigation: {navigate: jest.fn()},
            route: {name: 'home'},
          } as any)}
        />,
      );
    });
    act(() => r.root.findAllByProps({testID: 'how-to'})[0].props.onPress());
    expect(open.mock.calls[0][0]).toMatch(/\/sing\?lang=vi$/);
  } finally {
    applyLang('ko');
  }
});

it('한국어가 아니면 이용법과 지금 부를 노래 사이에 아는 노래를 두고, 누르면 곡 화면을 연다', async () => {
  mockPrompt.current = {kono: null, dismiss: jest.fn()};
  const navigate = jest.fn();
  applyLang('en');
  try {
    const ids = await render(navigate);
    expect(ids.slice(0, 6)).toEqual([
      'FirstSongsCard',
      'HomeSearchBar',
      'SimilarSongsRow',
      'how-to',
      'StarterModule',
      'SingNowModule',
    ]);
  } finally {
    applyLang('ko');
  }
  expect(navigate).toHaveBeenCalledWith({
    name: '_SongDetail',
    params: {
      songId: 7,
      songNumber: 1007,
      songName: 'Ditto',
      singerName: 'NewJeans',
      album: '',
      melonLink: '',
      isMr: false,
      isLive: false,
      lyricsVideoId: '',
    },
  });
});
