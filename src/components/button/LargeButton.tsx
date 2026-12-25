import React from 'react';
import {Pressable, StyleProp, TextStyle, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';

interface LargeButtonProps {
  title: string;
  onPress: () => void;
  color: string;
  Icon?: any;
  titleStyle?: StyleProp<TextStyle>;
}

const LargeButton: React.FC<LargeButtonProps> = ({
  title,
  onPress,
  color,
  Icon,
  titleStyle,
}) => {
  return (
    <Pressable
      onPress={onPress}
      style={tw`bg-[${color}] rounded-[14px] justify-center items-center flex-row h-[56px] w-[280px]`}>
      <View style={tw`flex-row items-center justify-center`}>
        {Icon && <Icon height="60px" />}
        <CustomText
          style={[
            tw`text-[16px] text-[${designatedColor.FIXED_BLACK}]`,
            titleStyle,
          ]}>
          {title}
        </CustomText>
      </View>
    </Pressable>
  );
};

export {LargeButton};
