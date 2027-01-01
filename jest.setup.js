/* eslint-env jest */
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
    AdEventType: {
      LOADED: 'loaded',
      CLOSED: 'closed',
      ERROR: 'error',
      IMPRESSION: 'impression',
      CLICKED: 'clicked',
      PAID: 'paid',
    },
    RewardedAdEventType: {LOADED: 'loaded', EARNED_REWARD: 'earned_reward'},
    AdsConsent: {gatherConsent: jest.fn(() => Promise.resolve())},
  };
});
jest.mock('react-native-config', () => ({__esModule: true, default: {}}));
jest.mock('react-native-permissions', () =>
  require('react-native-permissions/mock'),
);
// 라이브러리의 jest-mock은 ESM이라 이 설정으로 못 읽는다.
jest.mock('react-native-notify-kit', () => ({
  __esModule: true,
  default: {
    createChannel: jest.fn(() => Promise.resolve('')),
    createTriggerNotification: jest.fn(() => Promise.resolve('')),
    displayNotification: jest.fn(() => Promise.resolve('')),
    cancelTriggerNotifications: jest.fn(() => Promise.resolve()),
    cancelDisplayedNotification: jest.fn(() => Promise.resolve()),
    getTriggerNotificationIds: jest.fn(() => Promise.resolve([])),
    getInitialNotification: jest.fn(() => Promise.resolve(null)),
    getNotificationSettings: jest.fn(() =>
      Promise.resolve({authorizationStatus: 1}),
    ),
    requestPermission: jest.fn(() => Promise.resolve({authorizationStatus: 1})),
    setNotificationCategories: jest.fn(() => Promise.resolve()),
    onForegroundEvent: jest.fn(),
    onBackgroundEvent: jest.fn(),
  },
  TriggerType: {TIMESTAMP: 0},
  AuthorizationStatus: {NOT_DETERMINED: -1, DENIED: 0, AUTHORIZED: 1},
  AlarmType: {SET_AND_ALLOW_WHILE_IDLE: 1},
  EventType: {PRESS: 1, ACTION_PRESS: 2, DELIVERED: 3},
}));
// 모든 곡 줄이 부른다. 진짜 동작은 songName.test.tsx가 본다.
jest.mock('./src/api/songName-api', () => ({
  postSongNames: jest.fn(() => Promise.resolve([])),
}));
// member-api가 import한다(로그아웃 토큰). ESM이라 jest가 못 읽는다.
jest.mock('@react-native-firebase/messaging', () => ({
  getMessaging: jest.fn(),
  getToken: jest.fn(() => Promise.resolve('')),
}));
// 화면 시험은 로그인한 회원으로 본다. 로그인 창은 requireLogin·loginGates 시험에서 본다.
jest.mock('./src/utils/requireLogin', () => ({
  requireLogin: jest.fn(async () => true),
}));
