import React, {useState} from 'react';
import {Modal, Pressable, TouchableOpacity, View} from 'react-native';
import * as amplitude from '@amplitude/analytics-react-native';
import tw from 'twrnc';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {designatedColor} from '../../constants';
import {t} from '../../i18n';
import {useSongKinds, useSongKindsStore} from '../../store/useSongKindsStore';
import KindChips from '../module/KindChips';
import CustomText from '../text/CustomText';

// 열 때만 붙인다: 고르던 것은 저장해야 남는다
const KindSheet = ({onClose}: {onClose: () => void}) => {
  const insets = useSafeAreaInsets();
  const [kinds, setKinds] = useState(useSongKinds());
  const empty = kinds.length === 0;
  const save = () => {
    amplitude.track('song_kinds_change', {kinds});
    useSongKindsStore.getState().setKinds(kinds);
    onClose();
  };
  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose}>
      <View style={tw`flex-1 justify-end`}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('닫기')}
          style={tw`absolute inset-0 bg-[${designatedColor.FIXED_BLACK}] bg-opacity-50`}
          onPress={onClose}
        />
        <View
          style={[
            tw`bg-[${designatedColor.SURFACE}] px-6 pt-6`,
            {paddingBottom: 32 + insets.bottom},
          ]}>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[18px] mb-4`}>
            {t('어떤 노래 자주 불러요?')}
          </CustomText>
          <KindChips selected={kinds} onChange={setKinds} />
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{disabled: empty}}
            disabled={empty}
            style={tw`bg-[${designatedColor.ACCENT}] py-3 mt-6 ${
              empty ? 'opacity-40' : ''
            }`}
            onPress={save}>
            <CustomText
              style={tw`text-[${designatedColor.ON_ACCENT}] text-center`}>
              {t('저장')}
            </CustomText>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export {KindSheet};
