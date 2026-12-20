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

  it('warns once when a release ad id is missing', () => {
    jest.resetModules();
    (globalThis as any).__DEV__ = false;
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const {adUnitId: f} = require('../src/components/ads/adsConfig');
    expect(f('banner')).toBe('');
    expect(f('banner')).toBe('');
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
    (globalThis as any).__DEV__ = true;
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

describe('requestTrackingOnce', () => {
  it('asks the OS only once on iOS', async () => {
    jest.resetModules();
    jest.doMock('react-native/Libraries/Utilities/Platform', () => ({
      __esModule: true,
      default: {OS: 'ios', select: (o: any) => o.ios ?? o.default},
    }));
    const {request} = require('react-native-permissions');
    request.mockResolvedValue('granted');
    const {requestTrackingOnce} = require('../src/components/ads/adsConfig');
    const [a, b] = await Promise.all([
      requestTrackingOnce(),
      requestTrackingOnce(),
    ]);
    expect(a).toBe(b);
    expect(request).toHaveBeenCalledTimes(1);

    // settled -> next call re-queries; a rejection does not stick
    request.mockRejectedValueOnce(new Error('boom'));
    await expect(requestTrackingOnce()).rejects.toThrow('boom');
    expect(await requestTrackingOnce()).toBe('granted');
    expect(request).toHaveBeenCalledTimes(3);
  });
});
