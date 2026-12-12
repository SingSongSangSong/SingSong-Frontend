import React from 'react';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';

// AI 추천 결과 위의 한 줄 안내. 비어 있으면 아무것도 그리지 않는다.
const ResultMessage = ({message}: {message?: string}) =>
  message?.trim() ? (
    <CustomText
      style={tw`mt-3 px-4 text-center text-[13px] text-[${designatedColor.TEXT_MUTED}]`}>
      {message.trim()}
    </CustomText>
  ) : null;

export {ResultMessage};
