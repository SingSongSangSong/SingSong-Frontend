import React, {useState} from 'react';
import {View} from 'react-native';
import {BannerAd, BannerAdSize} from 'react-native-google-mobile-ads';
import tw from 'twrnc';
import {adsEnabled, adUnitId, useAdsReady} from './adsConfig';

// 준비 전·꺼짐·로드 실패면 빈 자리 없이 접는다
export function InlineBanner() {
  const ready = useAdsReady();
  const [failed, setFailed] = useState(false);
  if (!ready || failed || !adsEnabled()) {
    return null;
  }
  return (
    <View style={tw`my-4 items-center`}>
      <BannerAd
        unitId={adUnitId('banner')}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdFailedToLoad={() => setFailed(true)}
      />
    </View>
  );
}
