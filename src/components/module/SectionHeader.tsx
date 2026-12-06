import React from 'react';
import {TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';

type SectionHeaderProps = {
  title: string;
  right?: React.ReactNode;
  actionLabel?: string;
  onPressAction?: () => void;
};

const SectionHeader = ({
  title,
  right,
  actionLabel,
  onPressAction,
}: SectionHeaderProps) => (
  <View style={tw`flex-row justify-between items-center px-4 mb-3`}>
    <CustomText
      style={tw`text-[${designatedColor.TEXT}] font-bold text-[16px]`}>
      {title}
    </CustomText>
    {right ??
      (actionLabel ? (
        <TouchableOpacity
          onPress={onPressAction}
          activeOpacity={0.8}
          style={tw`py-1`}>
          <CustomText
            style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px]`}>
            {actionLabel}
          </CustomText>
        </TouchableOpacity>
      ) : null)}
  </View>
);

export {SectionHeader};
