import React from 'react';
import {TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import useRecentKeeps from '../../hooks/useRecentKeeps';
import CustomText from '../text/CustomText';
import {t} from '../../i18n';

const GOAL = 3;

// 담은 곡이 3곡이 될 때까지 홈 맨 위에. 몇 곡인지 모르면(불러오는 중·실패) 숨긴다.
export const FirstSongsCard = ({onPress}: {onPress: () => void}) => {
  const count = useRecentKeeps().data?.length ?? GOAL;
  if (count >= GOAL) {
    return null;
  }
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={t('부를 노래 3곡 담기, {count}곡 담음', {count})}
      activeOpacity={0.85}
      onPress={onPress}
      style={tw`flex-row items-center mx-3 mb-3 px-4 py-4 rounded-[16px] bg-[${designatedColor.ACCENT_SOFT}]`}>
      <View style={tw`flex-1 min-w-0 mr-3`}>
        <CustomText
          style={tw`text-[16px] font-bold text-[${designatedColor.TEXT}]`}>
          {t('부를 노래 3곡 담기')}
        </CustomText>
        <CustomText
          style={tw`mt-1 text-[13px] text-[${designatedColor.TEXT_MUTED}]`}>
          {t('담아 두면 코노에서 번호를 바로 볼 수 있어요')}
        </CustomText>
      </View>
      <CustomText
        style={tw`text-[17px] font-bold text-[${designatedColor.ACCENT}]`}>
        {`${count}/${GOAL}`}
      </CustomText>
    </TouchableOpacity>
  );
};
