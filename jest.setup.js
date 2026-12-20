// Native map/location modules are not available under jest.
jest.mock('@mj-studio/react-native-naver-map', () => {
  const {View} = require('react-native');
  return {
    NaverMapView: View,
    NaverMapMarkerOverlay: View,
    NaverMapCircleOverlay: View,
  };
});
jest.mock('@react-native-community/geolocation', () => ({
  __esModule: true,
  default: {
    setRNConfiguration: jest.fn(),
    requestAuthorization: jest.fn(),
    getCurrentPosition: jest.fn(),
    watchPosition: jest.fn(),
    clearWatch: jest.fn(),
  },
}));
// Stores (useMemberStore) import AsyncStorage at load; tests that need real behavior mock it themselves.
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

// PlaylistCover가 빈 표지에 로고를 그린다
jest.mock('./src/assets/svg/whiteLogo.svg', () => 'Svg');
jest.mock('@react-native-firebase/remote-config', () => ({
  getRemoteConfig: jest.fn(() => ({})),
  getString: jest.fn(() => ''),
  fetchAndActivate: jest.fn(() => Promise.resolve(true)),
}));
jest.mock('react-native-google-mobile-ads', () => {
  const {View} = require('react-native');
  const adMock = () => ({
    createForAdRequest: jest.fn(() => ({
      addAdEventListener: jest.fn(() => jest.fn()),
      load: jest.fn(),
      show: jest.fn(() => Promise.resolve()),
      destroy: jest.fn(),
    })),
  });
  return {
    __esModule: true,
    default: () => ({initialize: jest.fn(() => Promise.resolve([]))}),
    TestIds: {
      BANNER: 'test-banner',
      INTERSTITIAL: 'test-interstitial',
      REWARDED: 'test-rewarded',
    },
    BannerAd: View,
    BannerAdSize: {ANCHORED_ADAPTIVE_BANNER: 'ANCHORED_ADAPTIVE_BANNER'},
    InterstitialAd: adMock(),
    RewardedAd: adMock(),
    AdEventType: {LOADED: 'loaded', CLOSED: 'closed', ERROR: 'error'},
    RewardedAdEventType: {LOADED: 'loaded', EARNED_REWARD: 'earned_reward'},
    AdsConsent: {gatherConsent: jest.fn(() => Promise.resolve())},
  };
});
jest.mock('react-native-config', () => ({__esModule: true, default: {}}));
jest.mock('react-native-permissions', () =>
  require('react-native-permissions/mock'),
);
