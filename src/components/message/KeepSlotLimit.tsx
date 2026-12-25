import React from 'react';
import {TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import {KeepListSlots} from '../../types';
import {slotLimitMessage} from '../../utils/keepSlots';
import {navigateToKonoMap} from '../../navigations/rootNavigation';
import {t} from '../../i18n';

type Props = {
  slots: KeepListSlots;
  // 지도로 가기 전에 지금 시트를 닫는다
  onLeave: () => void;
};

// 보관함 한도에 닿았을 때 이름 입력 대신 보여준다
const KeepSlotLimit = ({slots, onLeave}: Props) => (
  <>
    <CustomText style={tw`text-[${designatedColor.TEXT}] text-[18px] mb-2`}>
      {t('보관함을 더 만들려면')}
    </CustomText>
    <CustomText
      testID="keep-slot-limit"
      style={tw`text-[${designatedColor.TEXT_MUTED}] text-[14px]`}>
      {slotLimitMessage(slots)}
    </CustomText>
    <TouchableOpacity
      testID="keep-slot-map"
      accessibilityRole="button"
      style={tw`bg-[${designatedColor.ACCENT}] py-3 mt-4`}
      onPress={() => {
        onLeave();
        navigateToKonoMap();
      }}>
      <CustomText style={tw`text-[${designatedColor.ON_ACCENT}] text-center`}>
        {t('코노 지도 보기')}
      </CustomText>
    </TouchableOpacity>
  </>
);

export default KeepSlotLimit;
