// RootNavigation.ts
import {
  createNavigationContainerRef,
  CommonActions,
} from '@react-navigation/native';
import {AppStackParamList} from '../types';
import {appStackNavigations, mainTabNavigations} from '../constants';

export const navigationRef = createNavigationContainerRef<AppStackParamList>();

export function navigateToLogin() {
  if (navigationRef.isReady()) {
    navigationRef.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{name: appStackNavigations.LOGIN}],
      }),
    );
  }
}

export function navigateToSplash() {
  if (navigationRef.isReady()) {
    navigationRef.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{name: appStackNavigations.SPLASH}],
      }),
    );
  }
}

export function navigateToKonoMap() {
  if (navigationRef.isReady()) {
    navigationRef.navigate(appStackNavigations.MAIN, {
      screen: mainTabNavigations.KONO,
    });
  }
}
