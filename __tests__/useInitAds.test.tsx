import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {fetchAndActivate} from '@react-native-firebase/remote-config';
import useInit from '../src/hooks/useInit';
import {initAds} from '../src/components/ads/adsConfig';

jest.mock('../src/components/ads/adsConfig', () => ({
  initAds: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/components/ads/interstitial', () => ({
  preloadInterstitial: jest.fn(),
}));
jest.mock('../src/store/TokenStore', () => ({
  __esModule: true,
  default: () => ({getIsValidToken: jest.fn()}),
}));
jest.mock('../src/store/VersionStore', () => ({
  __esModule: true,
  default: (sel: any) => sel({setCurrentVersion: jest.fn()}),
}));
jest.mock('../src/utils', () => ({
  getCurrentVersion: jest.fn(),
  isVersionLower: jest.fn(),
}));

// fetch가 실패해도 광고 초기화는 시도돼야 한다
it('runs initAds even when Remote Config fetch rejects', async () => {
  (fetchAndActivate as jest.Mock).mockRejectedValueOnce(new Error('offline'));
  jest.spyOn(console, 'error').mockImplementation(() => {});
  let h: ReturnType<typeof useInit>;
  const C = () => {
    h = useInit();
    return null;
  };
  act(() => {
    TestRenderer.create(<C />);
  });
  await act(async () => {
    await h!.versionCheck();
  });
  expect(initAds).toHaveBeenCalledTimes(1);
});
