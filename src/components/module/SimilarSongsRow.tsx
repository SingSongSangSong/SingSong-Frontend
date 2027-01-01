import React from 'react';
import {TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import {t} from '../../i18n';

// 비슷한 노래 찾기로 들어가는 줄: 홈과 AI 검색에 둔다.
const SimilarSongsRow = ({onPress}: {onPress: () => void}) => (
  <TouchableOpacity
    testID="SimilarSongsRow"
    onPress={onPress}
    accessibilityRole="button"
    activeOpacity={0.8}
    style={tw`mx-4 my-3 px-3.5 min-h-[44px] flex-row items-center justify-between rounded-[12px] bg-[${designatedColor.ACCENT_SOFT}]`}>
    <CustomText
      style={tw`flex-1 py-2 font-bold text-[14px] text-[${designatedColor.ACCENT}]`}>
      {t('좋아하는 노래랑 비슷한 노래 찾기')}
    </CustomText>
    <CustomText style={tw`ml-2 text-[16px] text-[${designatedColor.ACCENT}]`}>
      ›
    </CustomText>
  </TouchableOpacity>
);

export {SimilarSongsRow};
