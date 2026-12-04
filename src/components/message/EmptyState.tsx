import React from 'react';
import {View} from 'react-native';
import tw from 'twrnc';
import CustomText from '../text/CustomText';
import {designatedColor} from '../../constants';
import SingsongIcon from '../../assets/svg/singsong.svg';
import SangsongIcon from '../../assets/svg/sangsong.svg';

type EmptyStateProps = {
  message: string;
  character?: 'singsong' | 'sangsong';
  size?: number;
};

export function EmptyState({
  message,
  character = 'singsong',
  size = 80,
}: EmptyStateProps) {
  const Character = character === 'sangsong' ? SangsongIcon : SingsongIcon;
  return (
    <View style={tw`items-center justify-center`}>
      <Character width={size} height={size} />
      <CustomText
        style={tw`mt-3 text-sm text-center text-[${designatedColor.TEXT_MUTED}]`}>
        {message}
      </CustomText>
    </View>
  );
}
