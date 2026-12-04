// CustomText.tsx
import React from 'react';
import {Text as RNText, TextProps} from 'react-native';
import {designatedColor} from '../../constants';

// 색을 안 정한 글자는 모드에 맞는 기본 글자색을 쓴다.
const CustomText = (props: TextProps) => {
  return (
    <RNText
      {...props}
      style={[{color: designatedColor.TEXT}, props.style]}
      allowFontScaling={false}
    />
  );
};

export default CustomText;
