import React from 'react';
import {Pressable, Text, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';

interface LargeButtonProps {
  title: string;
  onPress: () => void;
  color: string;
  Icon?: any;
}

const LargeButton: React.FC<LargeButtonProps> = ({
  title,
  onPress,
  color,
  Icon,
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
            title == 'Sign in with Kakao' && tw`ml-4`,
            title == '카카오로 로그인' && tw`ml-4`,
            title == 'Sign in with Apple' && tw`pr-4`,
            (title == 'Sign in with Google' || title == 'Google로 로그인') &&
              tw`ml-3`,
          ]}>
          {title}
        </CustomText>
      </View>
    </Pressable>
  );
};

export {LargeButton};
