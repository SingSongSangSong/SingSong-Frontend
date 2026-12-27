import React, {useState} from 'react';
import {useWindowDimensions, View} from 'react-native';
import {BannerAd, BannerAdSize} from 'react-native-google-mobile-ads';
import tw from 'twrnc';
import {adEvents} from './adEvents';
import {adsEnabled, adUnitId, useAdsReady} from './adsConfig';

// 준비 전·꺼짐·로드 실패면 빈 자리 없이 접는다
export function InlineBanner() {
  const ready = useAdsReady();
  const [failed, setFailed] = useState(false);
  const {width} = useWindowDimensions();
  if (!ready || failed || !adsEnabled()) {
    return null;
  }
  return (
    <View style={tw`my-4 items-center`}>
      <BannerAd
        unitId={adUnitId('banner')}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        width={width - 32} // 안 주면 화면 끝까지 찬다. 다른 칸처럼 양옆 16(px-4)을 비운다
        onAdFailedToLoad={() => setFailed(true)}
        {...adEvents('banner')}
      />
    </View>
  );
}
