/**
 * @format
 */

// import {AppRegistry} from 'react-native';
// import App from './App';
// import {name as appName} from './app.json';
// import 'react-native-reanimated';

// AppRegistry.registerComponent(appName, () => App);
import {AppRegistry} from 'react-native';
import App from './App';
import {name as appName} from './app.json';
import React from 'react';
import {initializeKakaoSDK} from '@react-native-kakao/core';
import Config from 'react-native-config';
import * as amplitude from '@amplitude/analytics-react-native';
import {initReminders} from './src/utils/reminder';

if (Config.KAKAO_API_KEY) {
  initializeKakaoSDK(Config.KAKAO_API_KEY);
}
if (Config.AMPLITUDE_KEY) {
  amplitude.init(Config.AMPLITUDE_KEY);
} else {
  // 키가 비면 이벤트가 0건이 된다(2026-12 iOS 빌드). 개발 중에 바로 보이게 남긴다.
  console.warn('[Amplitude] AMPLITUDE_KEY is empty: analytics is off');
}

initReminders();

const RootApp = () => <App />;

AppRegistry.registerComponent(appName, () => RootApp);
