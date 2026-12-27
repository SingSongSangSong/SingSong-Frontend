jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));

const setupAd = (format: 'InterstitialAd' | 'RewardedAd') => {
  jest.resetModules();
  const handlers: Record<string, (payload?: unknown) => void> = {};
  const unsubs: jest.Mock[] = [];
  const ad = {
    load: jest.fn(),
    show: jest.fn(() => Promise.resolve()),
    destroy: jest.fn(),
    addAdEventListener: jest.fn((type: string, cb: () => void) => {
      handlers[type] = cb;
      const unsub = jest.fn();
      unsubs.push(unsub);
      return unsub;
    }),
  };
  require('react-native-google-mobile-ads')[
    format
  ].createForAdRequest.mockImplementation(() => ad);
  require('../src/components/ads/adsConfig').markAdsReady();
  const {track} = require('@amplitude/analytics-react-native');
  return {handlers, unsubs, track};
};

const start = {
  InterstitialAd: () =>
    require('../src/components/ads/interstitial').preloadInterstitial(),
  RewardedAd: () => require('../src/components/ads/rewarded').showRewarded(),
};

describe.each([
  ['InterstitialAd', 'interstitial'],
  ['RewardedAd', 'rewarded'],
] as const)('%s events', (format, ad_format) => {
  it('records impression, click and revenue with the ad format', () => {
    const {handlers, track} = setupAd(format);
    start[format]();
    handlers.loaded();
    expect(track).not.toHaveBeenCalled(); // 받아만 둔 광고는 세지 않는다
    handlers.impression();
    handlers.clicked();
    handlers.paid({value: 0.01, currency: 'USD', precision: 1});
    expect(track.mock.calls).toEqual([
      ['ad_impression', {ad_format}],
      ['ad_click', {ad_format}],
      ['ad_revenue', {ad_format, value: 0.01, currency: 'USD'}],
    ]);
    handlers.closed();
  });

  it('stops listening once the ad is closed', () => {
    const {handlers, unsubs} = setupAd(format);
    start[format]();
    const used = [...unsubs];
    handlers.closed();
    expect(used.length).toBeGreaterThanOrEqual(6);
    used.forEach(u => expect(u).toHaveBeenCalledTimes(1));
  });
});
