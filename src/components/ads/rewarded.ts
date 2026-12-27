import {
  AdEventType,
  RewardedAd,
  RewardedAdEventType,
} from 'react-native-google-mobile-ads';
import {listenAdEvents} from './adEvents';
import {adsEnabled, adUnitId, isAdsReady} from './adsConfig';

export type RewardedResult = 'earned' | 'closed' | 'unavailable';

const LOAD_TIMEOUT_MS = 5000;

// 꺼짐·미준비·로드 실패/무응답(5초)이면 'unavailable' — 광고 재고가 없어도 사용자를 막지 않는다
export const showRewarded = (): Promise<RewardedResult> => {
  if (!adsEnabled() || !isAdsReady()) {
    return Promise.resolve('unavailable');
  }
  return new Promise(resolve => {
    const ad = RewardedAd.createForAdRequest(adUnitId('rewarded'));
    let earned = false;
    let settled = false;
    const unsubs: (() => void)[] = [];
    const settle = (r: RewardedResult) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      unsubs.forEach(u => u());
      ad.destroy();
      resolve(r);
    };
    const timer = setTimeout(() => settle('unavailable'), LOAD_TIMEOUT_MS);
    unsubs.push(
      ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
        clearTimeout(timer); // 로드되면 시청 시간은 제한하지 않는다
        ad.show().catch(() => settle('unavailable'));
      }),
      ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
        earned = true;
      }),
      ad.addAdEventListener(AdEventType.CLOSED, () =>
        settle(earned ? 'earned' : 'closed'),
      ),
      ad.addAdEventListener(AdEventType.ERROR, () => settle('unavailable')),
      ...listenAdEvents(ad, 'rewarded'),
    );
    ad.load();
  });
};

export const runRewardedBonus = async (
  show: () => Promise<RewardedResult>,
  grant: () => Promise<{granted: boolean}>,
): Promise<'retry' | 'cancelled' | 'refused'> => {
  if ((await show()) === 'closed') {
    return 'cancelled';
  }
  return (await grant()).granted ? 'retry' : 'refused';
};

// 연타로 보상형이 두 번 뜨고 보너스가 두 번 청구되는 것을 막는다
export const onceAtATime = (fn: () => Promise<void>) => {
  let busy = false;
  return async () => {
    if (busy) {
      return;
    }
    busy = true;
    try {
      await fn();
    } finally {
      busy = false;
    }
  };
};
