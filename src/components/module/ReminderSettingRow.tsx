import React, {useEffect, useState} from 'react';
import {AppState, Switch, TouchableOpacity, View} from 'react-native';
import {openSettings} from 'react-native-permissions';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import useReminderStore from '../../store/useReminderStore';
import {
  isPhoneBlocked,
  loadConsent,
  openReminderSheet,
  showPhoneSettingsAlert,
  stopReminders,
} from '../../utils/reminder';
import CustomText from '../text/CustomText';
import {t} from '../../i18n';

const ReminderSettingRow = () => {
  const agreed = useReminderStore(state => state.agreed);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const read = () => {
      loadConsent();
      isPhoneBlocked().then(setBlocked);
    };
    read();
    // 휴대폰 설정에 다녀오면 다시 읽는다.
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        read();
      }
    });
    return () => subscription.remove();
  }, []);

  const toggle = (on: boolean) => {
    if (!on) {
      stopReminders('setting');
    } else if (blocked) {
      showPhoneSettingsAlert();
    } else {
      openReminderSheet();
    }
  };

  return (
    <View style={tw`w-full flex-row justify-between items-center py-3 px-2`}>
      <View>
        <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
          {t('노래 알림')}
        </CustomText>
        {/* 동의가 남아 있으면 스위치는 켜짐으로 둔다. 꺼짐으로 보이면 거부할 길이 없다. */}
        {agreed && blocked && (
          <TouchableOpacity
            testID="reminder-blocked"
            accessibilityRole="button"
            onPress={() => openSettings('notifications')}>
            <CustomText
              style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] mt-1`}>
              {t('휴대폰 설정에서 알림을 켜 주세요')}
            </CustomText>
          </TouchableOpacity>
        )}
      </View>
      <Switch
        testID="reminder-switch"
        accessibilityLabel={t('노래 알림')}
        value={agreed}
        onValueChange={toggle}
        trackColor={{
          false: designatedColor.LINE_STRONG,
          true: designatedColor.ACCENT,
        }}
      />
    </View>
  );
};

export default ReminderSettingRow;
