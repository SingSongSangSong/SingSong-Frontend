import React from 'react';
import {TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import {t} from '../../i18n';

// 비슷한 노래 찾기로 들어가는 카드: 홈과 AI 검색에 둔다. 이름만으로는 무엇인지 몰라 예시를 같이 보인다.
const SimilarSongsRow = ({onPress}: {onPress: () => void}) => (
  <TouchableOpacity
    testID="SimilarSongsRow"
    onPress={onPress}
    accessibilityRole="button"
    activeOpacity={0.8}
    style={tw`mx-4 my-2 px-3.5 py-2.5 flex-row items-center rounded-[12px] bg-[${designatedColor.ACCENT_SOFT}]`}>
    <View style={tw`flex-1 min-w-0`}>
      <CustomText
        style={tw`text-[14px] font-bold text-[${designatedColor.TEXT}]`}>
        {t('좋아하는 노래를 고르면 비슷한 노래를 찾아 줘요')}
      </CustomText>
      <CustomText style={tw`mt-1 text-[13px] text-[${designatedColor.ACCENT}]`}>
        {t('체념 → 연, 소주 한잔, 벌써 일년')}
      </CustomText>
    </View>
    <CustomText style={tw`ml-2 text-[18px] text-[${designatedColor.ACCENT}]`}>
      ›
    </CustomText>
  </TouchableOpacity>
);

export {SimilarSongsRow};
