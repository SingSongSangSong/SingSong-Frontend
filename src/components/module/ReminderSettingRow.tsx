import React, {useEffect, useState} from 'react';
import {AppState, Switch, View} from 'react-native';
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
      <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
        노래 알림
      </CustomText>
      <Switch
        testID="reminder-switch"
        accessibilityLabel="노래 알림"
        value={agreed && !blocked}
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
