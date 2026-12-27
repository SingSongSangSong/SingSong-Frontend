import {AdEventType, InterstitialAd} from 'react-native-google-mobile-ads';
import {listenAdEvents} from './adEvents';
import {
  adsEnabled,
  adUnitId,
  interstitialMinIntervalSec,
  isAdsReady,
} from './adsConfig';

export const shouldShowInterstitial = (
  lastShownAt: number | null,
  now: number,
  minSec: number,
): boolean => lastShownAt === null || now - lastShownAt >= minSec * 1000;

let ad: ReturnType<typeof InterstitialAd.createForAdRequest> | null = null;
let loaded = false;
let lastShownAt: number | null = null;

// ad가 있으면 로드 중이거나 로드됨. 실패하면 비워서 다음 호출이 다시 시도한다
const load = () => {
  const next = InterstitialAd.createForAdRequest(adUnitId('interstitial'));
  ad = next;
  loaded = false;
  const unsubs: (() => void)[] = [];
  // 끝난 인스턴스는 리스너를 끊고 네이티브 쪽도 해제한다
  const release = () => {
    unsubs.forEach(u => u());
    next.destroy();
    ad = null;
  };
  unsubs.push(
    next.addAdEventListener(AdEventType.LOADED, () => {
      loaded = true;
    }),
    next.addAdEventListener(AdEventType.CLOSED, () => {
      release();
      load();
    }),
    next.addAdEventListener(AdEventType.ERROR, release),
    ...listenAdEvents(next, 'interstitial'),
  );
  next.load();
};

// 광고 초기화 직후 첫 광고를 미리 받아 둔다(첫 퇴장부터 보여주기 위해)
export const preloadInterstitial = (): void => {
  if (adsEnabled() && isAdsReady() && !ad) {
    load();
  }
};

// 화면을 떠나는 순간 호출. 내비게이션을 막지 않도록 준비 안 됐으면 그냥 건너뛴다
export const maybeShowInterstitial = (): void => {
  if (!adsEnabled() || !isAdsReady()) {
    return;
  }
  if (!ad) {
    load(); // 첫 호출이 곧 첫 로드(다음 기회에 보여준다)
    return;
  }
  const now = Date.now();
  if (
    !loaded ||
    !shouldShowInterstitial(lastShownAt, now, interstitialMinIntervalSec())
  ) {
    return;
  }
  lastShownAt = now;
  loaded = false;
  ad.show().catch(() => {
    ad = null; // 표시 실패도 다음 호출에서 다시 로드
  });
};
