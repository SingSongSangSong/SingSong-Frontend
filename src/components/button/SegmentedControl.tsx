import React from 'react';
import {TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';

type Props<K extends string> = {
  options: readonly (readonly [K, string])[];
  value: K;
  onChange: (key: K) => void;
  testIDPrefix: string;
};

// 정렬처럼 하나만 고르는 2~3개 선택지: 한 줄을 나눠 갖는 알약 트랙
function SegmentedControl<K extends string>({
  options,
  value,
  onChange,
  testIDPrefix,
}: Props<K>) {
  return (
    <View
      style={tw`flex-row p-1 rounded-2xl bg-[${designatedColor.SURFACE}] border border-[${designatedColor.LINE}]`}>
      {options.map(([key, label]) => {
        const on = key === value;
        return (
          <TouchableOpacity
            key={key}
            testID={`${testIDPrefix}-${key}`}
            accessibilityRole="button"
            accessibilityState={{selected: on}}
            activeOpacity={0.8}
            onPress={() => onChange(key)}
            style={tw`flex-1 items-center py-2.5 rounded-xl ${
              on ? `bg-[${designatedColor.ACCENT}]` : ''
            }`}>
            <CustomText
              style={tw`text-[14px] ${on ? 'font-bold' : ''} text-[${
                on ? designatedColor.ON_ACCENT : designatedColor.TEXT_MUTED
              }]`}>
              {label}
            </CustomText>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default SegmentedControl;
