import {getString} from '@react-native-firebase/remote-config';
import {TestIds} from 'react-native-google-mobile-ads';
import {
  adUnitId,
  interstitialMinIntervalSec,
  isAdsReady,
  markAdsReady,
} from '../src/components/ads/adsConfig';

describe('adsConfig', () => {
  it('uses Google test ids in __DEV__', () => {
    expect(adUnitId('banner')).toBe(TestIds.BANNER);
    expect(adUnitId('interstitial')).toBe(TestIds.INTERSTITIAL);
    expect(adUnitId('rewarded')).toBe(TestIds.REWARDED);
  });

  it('reads the interstitial interval, falling back to 180', () => {
    (getString as jest.Mock).mockReturnValueOnce('90');
    expect(interstitialMinIntervalSec()).toBe(90);
    (getString as jest.Mock).mockReturnValueOnce('abc');
    expect(interstitialMinIntervalSec()).toBe(180);
  });

  it('tracks ready state', () => {
    expect(isAdsReady()).toBe(false);
    markAdsReady();
    expect(isAdsReady()).toBe(true);
  });
});
