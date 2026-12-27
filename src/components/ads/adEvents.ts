import * as amplitude from '@amplitude/analytics-react-native';
import {
  AdEventType,
  InterstitialAd,
  PaidEvent,
} from 'react-native-google-mobile-ads';
import type {AdKind} from './adsConfig';

// 앰플리튜드로 보내는 광고 기록. BannerAd의 prop 이름과 맞춰서 그대로 펼쳐 넣는다
export const adEvents = (ad_format: AdKind) => ({
  onAdImpression: () => {
    amplitude.track('ad_impression', {ad_format});
  },
  onAdClicked: () => {
    amplitude.track('ad_click', {ad_format});
  },
  // 구글이 주는 추정 수익. AdMob 정산 금액과 다를 수 있다
  onPaid: ({value, currency}: PaidEvent) => {
    amplitude.track('ad_revenue', {ad_format, value, currency});
  },
});

export const listenAdEvents = (
  ad: Pick<InterstitialAd, 'addAdEventListener'>,
  ad_format: AdKind,
): (() => void)[] => {
  const on = adEvents(ad_format);
  return [
    ad.addAdEventListener(AdEventType.IMPRESSION, on.onAdImpression),
    ad.addAdEventListener(AdEventType.CLICKED, on.onAdClicked),
    ad.addAdEventListener(AdEventType.PAID, on.onPaid),
  ];
};
