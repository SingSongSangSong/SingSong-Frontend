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
