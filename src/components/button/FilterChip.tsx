import React from 'react';
import {TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';

type Props = {label: string; on: boolean; onPress: () => void; testID: string};

// 켜고 끄는 필터: 꺼지면 테두리만, 켜지면 강조색 테두리 + 옅은 강조 배경
const FilterChip = ({label, on, onPress, testID}: Props) => (
  <TouchableOpacity
    testID={testID}
    accessibilityRole="button"
    accessibilityState={{selected: on}}
    activeOpacity={0.8}
    onPress={onPress}
    style={tw`mr-2 px-3.5 py-2 rounded-full border bg-[${
      on ? designatedColor.ACCENT_SOFT : 'transparent'
    }] border-[${on ? designatedColor.ACCENT : designatedColor.LINE_STRONG}]`}>
    <CustomText
      style={tw`text-[13px] ${on ? 'font-bold' : ''} text-[${
        on ? designatedColor.ACCENT : designatedColor.TEXT_MUTED
      }]`}>
      {label}
    </CustomText>
  </TouchableOpacity>
);

export default FilterChip;
