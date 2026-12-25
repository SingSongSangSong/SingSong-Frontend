import React from 'react';
import {Dimensions} from 'react-native';
import {act, create} from 'react-test-renderer';
import {getString} from '@react-native-firebase/remote-config';
import {BannerAd} from 'react-native-google-mobile-ads';
import {InlineBanner} from '../src/components/ads/InlineBanner';
import {markAdsReady} from '../src/components/ads/adsConfig';

const render = () => {
  let r: ReturnType<typeof create>;
  act(() => {
    r = create(<InlineBanner />);
  });
  return r!;
};

describe('InlineBanner', () => {
  it('renders nothing before ads are ready', () => {
    expect(render().toJSON()).toBeNull();
  });

  it('renders nothing when ads_enabled is false', () => {
    act(markAdsReady);
    (getString as jest.Mock).mockReturnValue('false');
    expect(render().toJSON()).toBeNull();
    (getString as jest.Mock).mockReturnValue('');
  });

  it('renders a banner when ready, and collapses on load failure', () => {
    act(markAdsReady);
    const r = render();
    const ad = r.root.find(n => n.type === BannerAd && !!n.props.unitId);
    expect(ad.props.unitId).toBe('test-banner');
    // as wide as the cards around it (px-4 on both sides), not the whole screen
    expect(ad.props.width).toBe(Dimensions.get('window').width - 32);
    act(() => ad.props.onAdFailedToLoad(new Error('no fill')));
    expect(r.toJSON()).toBeNull();
  });
});
