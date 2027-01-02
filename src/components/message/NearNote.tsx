import React from 'react';
import tw from 'twrnc';
import CustomText from '../text/CustomText';
import {designatedColor} from '../../constants';
import {t} from '../../i18n';

// 찾는 이름이 없어 서버가 비슷한 이름의 곡을 보냈을 때만 보인다
export const NearNote = ({near}: {near?: boolean}) =>
  near ? (
    <CustomText
      style={tw`px-4 py-2 text-[13px] text-[${designatedColor.TEXT_MUTED}]`}>
      {t('똑같은 이름이 없어 비슷한 이름으로 찾았어요. 혹시 이 노래인가요?')}
    </CustomText>
  ) : null;
