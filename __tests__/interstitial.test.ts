const mockAd = () => {
  const handlers: Record<string, () => void> = {};
  return {
    handlers,
    load: jest.fn(),
    show: jest.fn(() => Promise.resolve()),
    destroy: jest.fn(),
    addAdEventListener: jest.fn((type: string, cb: () => void) => {
      handlers[type] = cb;
      return jest.fn();
    }),
  };
};

const setup = (ready = true) => {
  jest.resetModules();
  const ads = mockAd();
  const {InterstitialAd} = require('react-native-google-mobile-ads');
  InterstitialAd.createForAdRequest.mockImplementation(() => ads);
  const config = require('../src/components/ads/adsConfig');
  if (ready) {
    config.markAdsReady();
  }
  return {ads, mod: require('../src/components/ads/interstitial')};
};

describe('shouldShowInterstitial', () => {
  it('respects the minimum interval', () => {
    const {shouldShowInterstitial: f} = setup().mod;
    expect(f(null, 0, 180)).toBe(true);
    expect(f(1000, 1000 + 179_999, 180)).toBe(false);
    expect(f(1000, 1000 + 180_000, 180)).toBe(true);
  });
});

describe('maybeShowInterstitial', () => {
  it('starts loading but does not show when nothing is loaded', () => {
    const {ads, mod} = setup();
    mod.maybeShowInterstitial();
    expect(ads.load).toHaveBeenCalledTimes(1);
    expect(ads.show).not.toHaveBeenCalled();
  });

  it('preloads once after init so the first leave can show', () => {
    const {ads, mod} = setup();
    mod.preloadInterstitial();
    mod.preloadInterstitial();
    expect(ads.load).toHaveBeenCalledTimes(1);
    ads.handlers.loaded();
    mod.maybeShowInterstitial();
    expect(ads.show).toHaveBeenCalledTimes(1);
  });

  it('does nothing before ads are initialised', () => {
    const {ads, mod} = setup(false);
    mod.maybeShowInterstitial();
    expect(ads.load).not.toHaveBeenCalled();
  });

  it('shows once loaded, then blocks within the interval and reloads on close', () => {
    const {ads, mod} = setup();
    mod.maybeShowInterstitial();
    ads.handlers.loaded();
    mod.maybeShowInterstitial();
    expect(ads.show).toHaveBeenCalledTimes(1);
    ads.handlers.closed();
    expect(ads.load).toHaveBeenCalledTimes(2);
    ads.handlers.loaded();
    mod.maybeShowInterstitial();
    expect(ads.show).toHaveBeenCalledTimes(1);
  });

  it('destroys the used instance and unsubscribes on close and on error', () => {
    const {ads, mod} = setup();
    mod.maybeShowInterstitial();
    ads.handlers.closed();
    expect(ads.destroy).toHaveBeenCalledTimes(1);
    ads.handlers.error();
    expect(ads.destroy).toHaveBeenCalledTimes(2);
  });
});
