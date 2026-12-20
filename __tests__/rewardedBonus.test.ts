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
