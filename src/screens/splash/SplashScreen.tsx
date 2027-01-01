import React, {useEffect, useRef, useState} from 'react';
import {StackScreenProps} from '@react-navigation/stack';
import {
  View,
  Animated,
  Dimensions,
  Platform,
  TouchableOpacity,
} from 'react-native';
import Wordmark from '../../components/text/Wordmark';
import tw from 'twrnc';
import {appStackNavigations, designatedColor} from '../../constants';
import {CustomModal, InfoModal} from '../../components';
import useInit from '../../hooks/useInit';
import {AppStackParamList} from '../../types';
import CustomText from '../../components/text/CustomText';
import {t} from '../../i18n';
import {checkEntry, enterApp, Entry} from '../../utils/enterApp';

type SplashScreenProps = StackScreenProps<
  AppStackParamList,
  typeof appStackNavigations.SPLASH
>;

export default function SplashScreen({navigation}: SplashScreenProps) {
  const initHandler = useInit();
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const entry = useRef<Entry>('visitor');
  const [failed, setFailed] = useState(false);

  const enter = async () => {
    try {
      await enterApp(navigation, entry.current);
    } catch (e) {
      console.warn('시작하지 못함:', e);
      setFailed(true);
    }
  };

  const start = async () => {
    setFailed(false);
    try {
      // 처음 켠 사람을 오래 세워 두지 않게 로고·토큰·버전 확인을 한꺼번에 한다
      const [found, upToDate] = await Promise.all([
        checkEntry(initHandler.getIsValidToken),
        initHandler.versionCheck(),
        new Promise<void>(resolve =>
          Animated.timing(logoOpacity, {
            toValue: 1,
            duration: 700,
            useNativeDriver: true,
          }).start(() => resolve()),
        ),
      ]);
      entry.current = found;
      if (!upToDate) {
        initHandler.setIsModalVisible(true); // 업데이트 창에서 이어 간다
        return;
      }
    } catch (e) {
      console.warn('시작 확인 실패:', e);
      setFailed(true);
      return;
    }
    await enter();
  };

  useEffect(() => {
    start();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 켤 때 한 번만

  const deviceHeight = Dimensions.get('window').height;

  return (
    <View
      style={[
        tw`w-full h-full bg-[${designatedColor.BG}] items-center justify-start`,
        {paddingTop: deviceHeight * 0.25},
      ]}>
      <View style={tw`flex-1 items-center`}>
        <CustomModal
          visible={initHandler.isModalVisible}
          onClose={() => {}}
          message={
            initHandler.isForced
              ? initHandler.forceUpdateMessage.message
              : initHandler.optionalUpdateMessage.message
          }
          onConfirm={initHandler.handleOnConfirmButton}
          onCancel={() => {
            initHandler.handleOnCancelButton();
            if (!initHandler.isForced) {
              enter();
            }
          }}
          confirmText={
            initHandler.isForced
              ? initHandler.forceUpdateMessage.buttonPositive
              : initHandler.optionalUpdateMessage.buttonPositive
          }
          cancelText={
            initHandler.isForced
              ? initHandler.forceUpdateMessage.buttonNegative
              : initHandler.optionalUpdateMessage.buttonNegative
          }
        />
        <InfoModal
          visible={initHandler.isCheckModalVisible}
          message={initHandler.stopDuration}
          isIos={Platform.OS === 'ios'}
          onClose={() => {
            initHandler.handleOnCancelButton();
          }}
        />
        <Animated.View
          style={{
            opacity: logoOpacity,
            position: 'absolute',
          }}>
          <Wordmark width={184} height={90} />
        </Animated.View>
        {failed && (
          <View style={tw`mt-40 items-center`}>
            <CustomText style={tw`text-[15px] text-[${designatedColor.TEXT}]`}>
              {t('연결하지 못했어요')}
            </CustomText>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t('다시 시도')}
              onPress={start}
              style={tw`mt-4 h-[48px] px-6 rounded-[12px] items-center justify-center bg-[${designatedColor.ACCENT}]`}>
              <CustomText
                style={tw`text-[15px] font-bold text-[${designatedColor.ON_ACCENT}]`}>
                {t('다시 시도')}
              </CustomText>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}
