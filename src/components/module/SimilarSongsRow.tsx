import React from 'react';
import {TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import {t} from '../../i18n';

// 비슷한 노래 찾기로 들어가는 작은 단추: 홈과 AI 검색에 둔다.
const SimilarSongsRow = ({onPress}: {onPress: () => void}) => (
  <TouchableOpacity
    testID="SimilarSongsRow"
    onPress={onPress}
    accessibilityRole="button"
    hitSlop={{top: 6, bottom: 6}}
    activeOpacity={0.8}
    style={tw`self-start mx-4 mt-2.5 px-3 min-h-[32px] justify-center rounded-full bg-[${designatedColor.ACCENT_SOFT}]`}>
    <CustomText
      style={tw`font-bold text-[13px] text-[${designatedColor.ACCENT}]`}>
      {`${t('비슷한 노래 찾기')} ›`}
    </CustomText>
  </TouchableOpacity>
);

export {SimilarSongsRow};
