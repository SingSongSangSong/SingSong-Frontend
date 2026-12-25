import React from 'react';
import {Modal, Pressable, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {designatedColor} from '../../constants';
import useReminderStore from '../../store/useReminderStore';
import {
  agreeReminders,
  declineReminders,
  showPhoneSettingsAlert,
} from '../../utils/reminder';
import CustomText from '../text/CustomText';
import {t} from '../../i18n';

const close = () => useReminderStore.setState({sheetVisible: false});

const agree = async () => {
  close();
  if (!(await agreeReminders())) {
    showPhoneSettingsAlert();
  }
};

const decline = () => {
  close();
  declineReminders();
};

// 어디서 담아도 뜨도록 App에 하나만 둔다.
const ReminderConsentSheet = () => {
  const insets = useSafeAreaInsets();
  const visible = useReminderStore(state => state.sheetVisible);

  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={decline}>
      <View style={tw`flex-1 justify-end`}>
        <Pressable
          testID="reminder-backdrop"
          accessibilityRole="button"
          accessibilityLabel={t('받지 않고 닫기')}
          style={tw`absolute inset-0 bg-[${designatedColor.FIXED_BLACK}] bg-opacity-50`}
          onPress={decline}
        />
        <View
          style={[
            tw`bg-[${designatedColor.SURFACE}] px-6 pt-6`,
            {paddingBottom: 32 + insets.bottom},
          ]}>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[18px] mb-2`}>
            {t('좋아하는 가수 신곡, 알려드릴까요?')}
          </CustomText>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[15px] mb-5`}>
            {t(
              '좋아하는 가수 신곡, 내 또래 차트, 주말에 부를 노래를 앱 알림으로 보내요. 주 4개를 넘지 않아요.',
            )}
          </CustomText>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[13px] font-bold mb-1`}>
            {t('(선택) 광고성 정보 수신 동의')}
          </CustomText>
          <CustomText
            style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px]`}>
            {t('설정이나 알림에서 언제든 무료로 끌 수 있어요.')}
          </CustomText>
          <TouchableOpacity
            testID="reminder-agree"
            accessibilityRole="button"
            style={tw`bg-[${designatedColor.ACCENT}] py-3 mt-6`}
            onPress={agree}>
            <CustomText
              style={tw`text-[${designatedColor.ON_ACCENT}] text-center`}>
              {t('동의하고 받기')}
            </CustomText>
          </TouchableOpacity>
          <TouchableOpacity
            testID="reminder-decline"
            accessibilityRole="button"
            style={tw`py-3 mt-1`}
            onPress={decline}>
            <CustomText
              style={tw`text-[${designatedColor.TEXT_MUTED}] text-center`}>
              {t('받지 않기')}
            </CustomText>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export {ReminderConsentSheet};
