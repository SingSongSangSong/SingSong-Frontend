import React from 'react';
import {TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';

const ChoiceChip = ({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{selected}}
    onPress={onPress}
    activeOpacity={0.8}
    style={tw`min-h-[44px] px-4 rounded-full border items-center justify-center border-[${
      selected ? designatedColor.ACCENT : designatedColor.LINE_STRONG
    }] bg-[${
      selected ? designatedColor.ACCENT_SOFT : designatedColor.SURFACE
    }]`}>
    <CustomText
      style={tw`text-[15px] text-[${
        selected ? designatedColor.ACCENT : designatedColor.TEXT
      }]${selected ? ' font-bold' : ''}`}>
      {label}
    </CustomText>
  </TouchableOpacity>
);

export default ChoiceChip;
