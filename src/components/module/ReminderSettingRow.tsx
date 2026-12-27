import React, {useEffect, useState} from 'react';
import {AppState, Switch, TouchableOpacity, View} from 'react-native';
import {openSettings} from 'react-native-permissions';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import useReminderStore, {type PushKinds} from '../../store/useReminderStore';
import {
  isPhoneBlocked,
  loadConsent,
  openReminderSheet,
  setReminderKind,
  showPhoneSettingsAlert,
  stopReminders,
} from '../../utils/reminder';
import CustomText from '../text/CustomText';
import {msg, t} from '../../i18n';

const KINDS: {kind: keyof PushKinds; label: string}[] = [
  {kind: 'newSong', label: msg('좋아하는 가수 신곡')},
  {kind: 'peerChart', label: msg('내 또래 차트 (목요일)')},
  {kind: 'weekend', label: msg('주말에 부를 노래 (금·토)')},
];

const trackColor = () => ({
  false: designatedColor.LINE_STRONG,
  true: designatedColor.ACCENT,
});

// isGuest를 읽기 전(undefined)에는 종류를 보이지 않는다.
const ReminderSettingRow = ({isGuest}: {isGuest?: boolean}) => {
  const agreed = useReminderStore(state => state.agreed);
  const kinds = useReminderStore(state => state.kinds);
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

  // 게스트는 서버 푸시(신곡·또래 차트)를 받을 수 없다.
  const shown =
    agreed && isGuest !== undefined
      ? KINDS.filter(({kind}) => !isGuest || kind === 'weekend')
      : [];

  return (
    <View style={tw`w-full`}>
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
          trackColor={trackColor()}
        />
      </View>
      {shown.map(({kind, label}) => (
        <View
          key={kind}
          style={tw`w-full flex-row justify-between items-center py-2 pl-6 pr-2`}>
          <CustomText
            style={tw`flex-1 mr-3 text-[${designatedColor.TEXT_MUTED}]`}>
            {t(label)}
          </CustomText>
          <Switch
            testID={`reminder-${kind}`}
            accessibilityLabel={t(label)}
            value={kinds[kind]}
            onValueChange={on => setReminderKind(kind, on, isGuest)}
            trackColor={trackColor()}
          />
        </View>
      ))}
    </View>
  );
};

export default ReminderSettingRow;
