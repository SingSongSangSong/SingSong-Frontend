import {runRewardedBonus} from '../src/components/ads/rewarded';

describe('runRewardedBonus', () => {
  it('closed without reward -> cancelled, grant not called', async () => {
    const grant = jest.fn();
    await expect(
      runRewardedBonus(() => Promise.resolve('closed'), grant),
    ).resolves.toBe('cancelled');
    expect(grant).not.toHaveBeenCalled();
  });

  it.each(['earned', 'unavailable'] as const)(
    '%s + granted -> retry',
    async r => {
      const grant = jest.fn(() => Promise.resolve({granted: true}));
      await expect(
        runRewardedBonus(() => Promise.resolve(r), grant),
      ).resolves.toBe('retry');
      expect(grant).toHaveBeenCalledTimes(1);
    },
  );

  it('earned + not granted -> refused', async () => {
    await expect(
      runRewardedBonus(
        () => Promise.resolve('earned'),
        () => Promise.resolve({granted: false}),
      ),
    ).resolves.toBe('refused');
  });
});

describe('onceAtATime', () => {
  it('ignores calls while the first is pending, then allows again', async () => {
    const {onceAtATime} = require('../src/components/ads/rewarded');
    let release: () => void = () => {};
    const fn = jest.fn(() => new Promise<void>(r => (release = r)));
    const guarded = onceAtATime(fn);
    const first = guarded();
    await guarded();
    expect(fn).toHaveBeenCalledTimes(1);
    release();
    await first;
    guarded();
    expect(fn).toHaveBeenCalledTimes(2);
  });
});

describe('showRewarded', () => {
  it('destroys the ad instance once settled', async () => {
    jest.resetModules();
    const handlers: Record<string, () => void> = {};
    const ad = {
      load: jest.fn(),
      show: jest.fn(() => Promise.resolve()),
      destroy: jest.fn(),
      addAdEventListener: jest.fn((t: string, cb: () => void) => {
        handlers[t] = cb;
        return jest.fn();
      }),
    };
    require('react-native-google-mobile-ads').RewardedAd.createForAdRequest.mockImplementation(
      () => ad,
    );
    require('../src/components/ads/adsConfig').markAdsReady();
    const {showRewarded} = require('../src/components/ads/rewarded');
    const p = showRewarded();
    handlers.earned_reward();
    handlers.closed();
    await expect(p).resolves.toBe('earned');
    expect(ad.destroy).toHaveBeenCalledTimes(1);
  });
});
