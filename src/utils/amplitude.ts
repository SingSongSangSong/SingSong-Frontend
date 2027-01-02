import * as amplitude from '@amplitude/analytics-react-native';

let lastScreen: string | undefined;

// NavigationContainer가 화면이 바뀔 때마다 부른다. 같은 화면 재렌더는 건너뛴다.
const trackScreen = (name?: string) => {
  if (!name || name === lastScreen) {
    return;
  }
  amplitude.track('Screen Viewed', {screen: name, previous_screen: lastScreen});
  lastScreen = name;
};

const logTrack = (name: string, props?: Record<string, string | number>) => {
  amplitude.track(name, props);
};

export {trackScreen, logTrack};
