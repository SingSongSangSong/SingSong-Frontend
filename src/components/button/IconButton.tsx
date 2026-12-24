import React from 'react';
import {TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';

interface IconButtonProps {
  Icon: any;
  onPress: () => void;
  size: number;
  label?: string;
}

const IconButton = ({Icon, onPress, size, label}: IconButtonProps) => {
  return (
    <View>
      {/* <View style={tw`h-1`} />  */}
      <TouchableOpacity
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={tw`px-2 py-2 flex-row justify-center items-center`}
        activeOpacity={0.8}>
        <Icon width={size} height={size} color={designatedColor.TEXT} />
      </TouchableOpacity>
    </View>
  );
};

export {IconButton};
