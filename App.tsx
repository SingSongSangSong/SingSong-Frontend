import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import React, {useEffect, useRef} from 'react';
import {QueryClientProvider} from '@tanstack/react-query';
import AppStackNavigator from './src/navigations/stack/AppStackNavigator';
import {CustomToast} from './src/components';
import {BigNumberSheet} from './src/components/message/BigNumberSheet';
import KeepPickerSheet from './src/components/message/KeepPickerSheet';
import KonoSongSheet from './src/components/message/KonoSongSheet';
import {ReminderConsentSheet} from './src/components/message/ReminderConsentSheet';
import queryClient from './src/api/queryClient';
import {getCrashlytics, log} from '@react-native-firebase/crashlytics';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import 'react-native-reanimated'; // 꼭 추가하세요.
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {
  RESULTS,
  check,
  requestNotifications,
  checkNotifications,
} from 'react-native-permissions';
import {requestTrackingOnce} from './src/components/ads/adsConfig';
import {
  ActivityIndicator,
  AppState,
  AppStateStatus,
  KeyboardAvoidingView,
  Linking,
  Platform,
  StatusBar,
  View,
} from 'react-native';
import TrackingStore from './src/store/TrackingStore';
import {navigationRef} from './src/navigations/rootNavigation';
import TokenStore from './src/store/TokenStore';
import {
  AuthorizationStatus,
  getInitialNotification,
  getMessaging,
  onMessage,
  onNotificationOpenedApp,
  registerDeviceForRemoteMessages,
  requestPermission,
} from '@react-native-firebase/messaging';

import {
  appStackNavigations,
  deepLinkNavigations,
  designatedColor,
  homeStackNavigations,
  keepStackNavigations,
  mainTabNavigations,
  palettes,
  playgroundStackNavigations,
} from './src/constants';
import {useThemeStore} from './src/store/useThemeStore';
import {useLangStore} from './src/store/useLangStore';
import {useSongKindsStore} from './src/store/useSongKindsStore';
import {msg, tIn} from './src/i18n';
import * as amplitude from '@amplitude/analytics-react-native';
import tw from 'twrnc';
import useDeeplinkStore from './src/store/useDeeplinkStore';
import useSongStore from './src/store/useSongStore';
import {
  initialUrlOnce,
  isAppDeepLink,
  setupNotificationChannel,
  showToast,
  trackScreen,
} from './src/utils';
import useReminderStore from './src/store/useReminderStore';
import {trackReminderRoute} from './src/utils/reminder';
import {trackPushOpen} from './src/utils/pushOpen';

const ANDROID_EDGES = ['top', 'bottom', 'left', 'right'] as const;

const getInitialURL = initialUrlOnce();

const handleRoute = () => {
  const name = navigationRef.getCurrentRoute()?.name;
  trackScreen(name);
  trackReminderRoute(name);
  const {notice} = useLangStore.getState();
  if (notice && name === homeStackNavigations.RCD_HOME) {
    useLangStore.setState({notice: null});
    showToast(
      tIn(
        notice,
        msg('이제 영어로도 쓸 수 있어요. 설정에서 언어를 바꿔 보세요'),
      ),
    );
  }
};

function App(): React.JSX.Element {
  const mode = useThemeStore(state => state.mode);
  const themeReady = useThemeStore(state => state.ready);
  const lang = useLangStore(state => state.lang);
  const langReady = useLangStore(state => state.ready);
  const setDeeplink = useDeeplinkStore(state => state.setDeeplink);
  const setIsDeepLinkReceived = useDeeplinkStore(
    state => state.setIsDeepLinkReceived,
  );
  const deeplink = useDeeplinkStore(state => state.deeplink);
  const isDeepLinkReceived = useDeeplinkStore(
    state => state.isDeepLinkReceived,
  );
  const loadingVisible = useSongStore(state => state.loadingVisible);
  const setTrackingStatus = TrackingStore().setTrackingStatus;
  const {getAccessToken} = TokenStore();
  const appState = useRef(AppState.currentState);
  const timeoutRef = useRef<number | null>(null);
  const TIMEOUT_DURATION = 10 * 60 * 1000;

  useEffect(() => {
    useThemeStore.getState().init();
    useLangStore.getState().init();
    useSongKindsStore.getState().init();
  }, []);

  useEffect(() => {
    if (langReady) {
      amplitude.identify(new amplitude.Identify().set('app_language', lang));
      setupNotificationChannel().catch(() => {}); // 채널 이름을 고른 언어로
    }
  }, [lang, langReady]);

  useEffect(() => {
    registerDeviceForRemoteMessages(getMessaging());
    log(getCrashlytics(), 'App started');
    // messaging().setMessagesDisplaySuppressed(false);
    // messaging().setAutomaticDataCollectionEnabled(true);
  }, []);

  //알림 수신 후 딥링크 처리
  useEffect(() => {
    if (!loadingVisible && deeplink && isDeepLinkReceived) {
      if (isAppDeepLink(deeplink)) {
        Linking.openURL(deeplink).catch(() => {});
      }
      setIsDeepLinkReceived(false);
    }
  }, [loadingVisible, deeplink, isDeepLinkReceived]);

  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange,
    );
    return () => {
      subscription.remove();
    };
  }, []);

  // 푸시 data.deepLink는 앱 스킴일 때만 저장한다. 나머지는 조용히 무시.
  const handleOpenDeepLink = (deepLink: unknown) => {
    if (!isAppDeepLink(deepLink)) {
      return;
    }
    setDeeplink(deepLink as string);
    setIsDeepLinkReceived(true);
  };

  //딥링크 설정
  const linking = {
    prefixes: ['singsongsangsong://'],
    getInitialURL,
    config: {
      screens: {
        [appStackNavigations.MAIN]: {
          screens: {
            [mainTabNavigations.HOME]: {
              path: deepLinkNavigations.HOME,
              initialRouteName: homeStackNavigations.RCD_HOME,
              screens: {
                [homeStackNavigations.RCD_HOME]: {
                  path: '',
                },
                [homeStackNavigations.SONG_DETAIL]: {
                  path: deepLinkNavigations.SONG,
                  parse: {
                    songId: (songId: string) => Number(songId),
                    songName: (songName: string) =>
                      decodeURIComponent(songName),
                    singerName: (singerName: string) =>
                      decodeURIComponent(singerName),
                    album: (album: string) => decodeURIComponent(album),
                    melonLink: (melonLink: string) =>
                      decodeURIComponent(melonLink),
                    isMr: (isMr: string) => isMr === 'true',
                    isLive: (isLive: string) => isLive === 'true',
                  },
                },
              },
            },
            [mainTabNavigations.KEEP]: {
              path: deepLinkNavigations.KEEP,
              initialRouteName: keepStackNavigations.KEEP,
              screens: {
                [keepStackNavigations.KEEP]: {
                  path: '',
                },
              },
            },
            [mainTabNavigations.PLAYGROUND]: {
              path: deepLinkNavigations.PLAYGROUND,
              initialRouteName: playgroundStackNavigations.PLAYGROUND,
              screens: {
                [playgroundStackNavigations.PLAYGROUND]: {
                  path: '',
                },
                [playgroundStackNavigations.PLAYGROUND_POST_DETAIL]: {
                  path: deepLinkNavigations.POST,
                  parse: {
                    postId: (postId: string) => Number(postId),
                    title: (title: string) => decodeURIComponent(title),
                    content: (content: string) => decodeURIComponent(content),
                    createdAt: (createdAt: string) =>
                      decodeURIComponent(createdAt),
                    nickname: (nickname: string) =>
                      decodeURIComponent(nickname),
                    likes: (likes: string) => Number(likes),
                    commentCount: (commentCount: string) =>
                      Number(commentCount),
                  },
                },
              },
            },
          },
        },
      },
    },
  };

  // 백그라운드에서 포그라운드로 돌아올 때 타임아웃 검사
  const handleAppStateChange = (nextAppState: AppStateStatus) => {
    if (nextAppState === 'background') {
      // 백그라운드로 전환될 때 시간 기록
      timeoutRef.current = Date.now();
    } else if (appState.current === 'background' && nextAppState === 'active') {
      // 포그라운드로 돌아올 때 즉시 타임아웃 검사
      const timeDiff = Date.now() - (timeoutRef.current ?? Date.now());
      if (timeDiff > TIMEOUT_DURATION) {
        // 타임아웃이 지난 경우 토큰 받기
        getAccessToken().catch(error => console.warn('토큰 갱신 실패:', error));
      }
    }
    appState.current = nextAppState;
  };

  // 렌더마다 초기화되지 않도록 ref로 둔다.
  const isPermissionRequested = useRef(false);

  const requestNotificationPermissions = () => {
    // 안드로이드는 권한 창이 뜨면 AppState가 바뀌어 여기로 온다. 이때 또 요청하면
    // 노래 알림 동의가 기다리는 답이 사라진다.
    if (
      isPermissionRequested.current ||
      useReminderStore.getState().askingPermission
    ) {
      return; // 이미 요청 중이면 추가 요청 방지
    }

    isPermissionRequested.current = true;

    // 현재 권한 상태 확인
    checkNotifications()
      .then(({status}) => {
        if (status === 'granted') {
          isPermissionRequested.current = false; // 요청 상태 초기화
          return;
        }

        if (status === 'blocked') {
          return;
        }

        console.log('알림 권한 요청 중...');
        // 알림 권한 요청
        requestNotifications(['alert', 'sound', 'badge'])
          .then(({status: requestStatus}) => {
            if (requestStatus === 'granted') {
              console.log('알림 권한이 허용되었습니다.');
            } else {
              console.log('알림 권한 요청이 거부되었습니다.');
            }
            isPermissionRequested.current = false; // 요청 상태 초기화
          })
          .catch(error => {
            console.error('알림 권한 요청 중 에러 발생:', error);
            isPermissionRequested.current = false; // 요청 상태 초기화
          });
      })
      .catch(error => {
        console.error('알림 권한 상태 확인 중 에러 발생:', error);
        isPermissionRequested.current = false; // 요청 상태 초기화
      });
  };

  // const requestNotificationPermissions = () => {
  //   if (Platform.OS === 'android' && Platform.Version >= 33) {
  //     // 현재 권한 상태를 확인
  //     // check(PERMISSIONS.ANDROID.POST_NOTIFICATIONS)
  //     //   .then(notificationPermission => {
  //     //     // 이미 허용된 경우 추가 요청하지 않음
  //     //     if (notificationPermission === RESULTS.GRANTED) {
  //     //       console.log('POST_NOTIFICATIONS permission already granted');
  //     //       return;
  //     //     }
  //     //     // 거부된 경우에도 요청하지 않음
  //     //     if (notificationPermission === RESULTS.BLOCKED) {
  //     //       console.log(
  //     //         'POST_NOTIFICATIONS permission was denied or blocked. No further requests.',
  //     //       );
  //     //       return;
  //     //     }
  //     //     // 처음 요청하는 경우에만 권한 요청
  //     //     request(PERMISSIONS.ANDROID.POST_NOTIFICATIONS)
  //     //       .then(requestResult => {
  //     //         if (requestResult === RESULTS.GRANTED) {
  //     //           console.log('POST_NOTIFICATIONS permission granted');
  //     //         } else {
  //     //           console.log('POST_NOTIFICATIONS permission denied');
  //     //         }
  //     //       })
  //     //       .catch(error =>
  //     //         console.error('Error requesting permission:', error),
  //     //       );
  //     //   })
  //     //   .catch(error => console.error('Error checking permission:', error));
  //   }
  // };

  useEffect(() => {
    // AppState 이벤트 리스너 추가
    const listener = AppState.addEventListener('change', status => {
      if (Platform.OS === 'ios' && status === 'active') {
        requestTrackingOnce()
          .then(result => {
            setTrackingStatus(result); // 추적 상태 업데이트 (TrackingStore로 저장)
            // TrackingStore().setTrackingStatus(result); // 추적 상태 저장
            return requestPermission(getMessaging());
          })
          .then(authStatus => {
            const enabled =
              authStatus === AuthorizationStatus.AUTHORIZED ||
              authStatus === AuthorizationStatus.PROVISIONAL;

            if (enabled) {
              console.log('Authorization status:', authStatus);
            }
          })
          .catch(error => console.warn(error));
      } else {
        requestNotificationPermissions();
      }
    });

    // 리스너는 컴포넌트 언마운트 시 제거
    return () => {
      listener.remove(); // 리스너 제거
    };
  }, []);

  //알람 수신시 처리
  useEffect(() => {
    setupNotificationChannel().catch(error =>
      console.warn('알림 채널 생성 실패:', error),
    );

    // 앱이 종료된 상태에서 알림을 클릭했을 때
    getInitialNotification(getMessaging())
      .then(remoteMessage => {
        trackPushOpen(remoteMessage);
        handleOpenDeepLink(remoteMessage?.data?.deepLink);
      })
      .catch(() => {});

    // 백그라운드에서 알림을 클릭했을 때
    const unsubscribeOpened = onNotificationOpenedApp(
      getMessaging(),
      remoteMessage => {
        trackPushOpen(remoteMessage);
        handleOpenDeepLink(remoteMessage?.data?.deepLink);
      },
    );

    // 앱이 켜져 있을 때 받은 메시지는 토스트로 보여 준다.
    const unsubscribeMessage = onMessage(getMessaging(), remoteMessage => {
      const {title, body} = remoteMessage.notification ?? {};
      const text = [title, body].filter(Boolean).join('\n');
      if (text) {
        showToast(text);
      }
    });

    return () => {
      unsubscribeOpened();
      unsubscribeMessage();
    };
  }, []);

  const baseTheme = mode === 'dark' ? DarkTheme : DefaultTheme;

  //fallback component 정의
  const FallBackComponent = () => {
    return (
      <SafeAreaView
        style={tw`flex-1 justify-center items-center bg-[${designatedColor.BG}]`}>
        <ActivityIndicator size="large" color={designatedColor.ACCENT} />
      </SafeAreaView>
    );
  };

  if (!themeReady || !langReady) {
    return <View style={{flex: 1, backgroundColor: palettes.dark.BG}} />;
  }

  return (
    <GestureHandlerRootView style={{flex: 1}}>
      <StatusBar
        barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
      />
      <SafeAreaProvider key={`${mode}-${lang}`}>
        {/* 안드로이드 edge-to-edge: 앱 전체를 시스템 바 안쪽에 둔다.
            안쪽 Provider라서 화면들이 받는 inset은 0(예전 안드로이드와 같음). */}
        <SafeAreaView
          edges={Platform.OS === 'android' ? ANDROID_EDGES : []}
          style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`}>
          {/* edge-to-edge에서는 adjustResize가 창을 줄이지 않아 키보드가 아래 입력창을 가린다. */}
          <KeyboardAvoidingView
            behavior="padding"
            enabled={Platform.OS === 'android'}
            style={tw`flex-1`}>
            <SafeAreaProvider>
              <QueryClientProvider client={queryClient}>
                <NavigationContainer
                  ref={navigationRef}
                  onReady={handleRoute}
                  onStateChange={handleRoute}
                  linking={linking}
                  theme={{
                    ...baseTheme,
                    colors: {
                      ...baseTheme.colors,
                      primary: designatedColor.ACCENT,
                      background: designatedColor.BG,
                      card: designatedColor.BG,
                      text: designatedColor.TEXT,
                      border: designatedColor.LINE,
                    },
                  }}
                  fallback={<FallBackComponent />}>
                  <AppStackNavigator />
                  <CustomToast />
                  <KeepPickerSheet />
                  <BigNumberSheet />
                  <ReminderConsentSheet />
                  <KonoSongSheet />
                </NavigationContainer>
              </QueryClientProvider>
            </SafeAreaProvider>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default App;
