import React from 'react';
import {TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import type {SingNowItem} from '../../utils/singNow';

type SingNowCardProps = {
  item: SingNowItem;
  onPress: () => void;
};

// 노래방에서 바로 찍을 수 있게 TJ 번호가 카드에서 가장 큰 글자다.
const SingNowCard = ({item, onPress}: SingNowCardProps) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.8}
    style={tw`w-36 mr-2 p-3 rounded-xl bg-[${designatedColor.SURFACE}]`}>
    <CustomText
      style={tw`text-[${designatedColor.ACCENT}] font-bold text-[28px]`}>
      {item.songNumber}
    </CustomText>
    <CustomText
      numberOfLines={1}
      style={tw`text-[${designatedColor.TEXT}] font-bold text-[14px] mt-1`}>
      {item.songName}
    </CustomText>
    <CustomText
      numberOfLines={1}
      style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px]`}>
      {item.singerName}
    </CustomText>
    <CustomText
      numberOfLines={1}
      style={tw`text-[${designatedColor.SECONDARY}] text-[11px] mt-2`}>
      {item.reason ?? (item.kept ? '보관한 곡' : '')}
    </CustomText>
  </TouchableOpacity>
);

export {SingNowCard};
