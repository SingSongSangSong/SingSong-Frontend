import React from 'react';
import {TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import CustomText from '../text/CustomText';
import {designatedColor} from '../../constants';
import {t} from '../../i18n';

// 놀이터 게임 화면 공통 버튼. primary = ACCENT 하나, 나머지는 SURFACE.
export const PartyButton = ({
  label,
  onPress,
  primary,
  disabled,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
}) => (
  <TouchableOpacity
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={disabled ? {disabled} : undefined}
    onPress={onPress}
    disabled={disabled}
    activeOpacity={0.85}
    style={tw`min-h-[52px] items-center justify-center rounded-[16px] px-4 mt-3 bg-[${
      primary ? designatedColor.ACCENT : designatedColor.SURFACE
    }] ${disabled ? 'opacity-50' : ''}`}>
    <CustomText
      style={tw`text-[16px] font-bold text-[${
        primary ? designatedColor.ON_ACCENT : designatedColor.TEXT
      }]`}>
      {label}
    </CustomText>
  </TouchableOpacity>
);

// 멤버가 모자랄 때 안내 + 멤버 넣기
export const NeedMembers = ({onAdd}: {onAdd: () => void}) => (
  <>
    <CustomText
      style={tw`text-[${designatedColor.TEXT_MUTED}] text-center mt-10 text-[15px]`}>
      {t('멤버를 2명 이상 넣어 주세요')}
    </CustomText>
    <PartyButton label={t('멤버 넣기')} onPress={onAdd} primary />
  </>
);
