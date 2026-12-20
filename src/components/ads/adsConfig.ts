import {Platform} from 'react-native';
import Config from 'react-native-config';
import {create} from 'zustand';
import {getRemoteConfig, getString} from '@react-native-firebase/remote-config';
import mobileAds, {AdsConsent, TestIds} from 'react-native-google-mobile-ads';
import {
  PERMISSIONS,
  PermissionStatus,
  request,
  RESULTS,
} from 'react-native-permissions';

export type AdKind = 'banner' | 'interstitial' | 'rewarded';

const TEST_IDS: Record<AdKind, string> = {
  banner: TestIds.BANNER,
  interstitial: TestIds.INTERSTITIAL,
  rewarded: TestIds.REWARDED,
};

const warned = new Set<string>();

export const adUnitId = (kind: AdKind): string => {
  // 개발 중엔 항상 Google 테스트 광고(실제 단위로 자기 광고를 누르면 계정이 정지될 수 있다)
  if (__DEV__) {
    return TEST_IDS[kind];
  }
  const key = `ADMOB_${kind.toUpperCase()}_${
    Platform.OS === 'ios' ? 'IOS' : 'ANDROID'
  }`;
  const id = (Config as Record<string, string | undefined>)[key] ?? '';
  if (!id && !warned.has(key)) {
    warned.add(key);
    console.warn(`[Ads] 릴리스 광고 단위 ID 없음: ${key}`);
  }
  return id;
};

// 기본 켜짐: Remote Config 값이 비어도(기본값 미적용) 끄지 않는다
export const adsEnabled = (): boolean =>
  getString(getRemoteConfig(), 'ads_enabled') !== 'false';

export const interstitialMinIntervalSec = (): number => {
  const n = Number(
    getString(getRemoteConfig(), 'interstitial_min_interval_sec'),
  );
  return Number.isFinite(n) && n > 0 ? n : 180;
};

const useAdsReadyStore = create<{ready: boolean}>(() => ({ready: false}));
export const useAdsReady = (): boolean => useAdsReadyStore(s => s.ready);
export const isAdsReady = (): boolean => useAdsReadyStore.getState().ready;
export const markAdsReady = (): void =>
  useAdsReadyStore.setState({ready: true});

// App.tsx와 initAds가 동시에 불러도 ATT 창은 하나만 띄운다(끝나면 비워서 다음 호출은 현재 상태를 다시 읽는다)
let trackingPromise: Promise<PermissionStatus> | null = null;
export const requestTrackingOnce = (): Promise<PermissionStatus> => {
  if (Platform.OS !== 'ios') {
    return Promise.resolve(RESULTS.UNAVAILABLE);
  }
  trackingPromise ??= request(
    PERMISSIONS.IOS.APP_TRACKING_TRANSPARENCY,
  ).finally(() => {
    trackingPromise = null;
  });
  return trackingPromise;
};

// 어느 단계가 실패해도 앱 시작을 막지 않는다
export const initAds = async (): Promise<void> => {
  try {
    if (!adsEnabled()) {
      return;
    }
    await requestTrackingOnce().catch(e => console.warn('[Ads] ATT failed', e));
    await AdsConsent.gatherConsent().catch(e =>
      console.warn('[Ads] consent failed', e),
    );
    await mobileAds().initialize();
    markAdsReady();
  } catch (e) {
    console.warn('[Ads] init failed', e);
  }
};
