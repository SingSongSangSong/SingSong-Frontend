import React, {useEffect, useRef, useState} from 'react';
import {StackScreenProps} from '@react-navigation/stack';
import {View, Animated, Dimensions, Platform} from 'react-native';
import CharactersIcon from '../../assets/svg/singsongsangsong.svg';
import tw from 'twrnc';
import {appStackNavigations, designatedColor} from '../../constants';
import {CustomModal, InfoModal} from '../../components';
import useInit from '../../hooks/useInit';
import {AppStackParamList} from '../../types';

type SplashScreenProps = StackScreenProps<
  AppStackParamList,
  typeof appStackNavigations.SPLASH
>;

export default function SplashScreen({navigation}: SplashScreenProps) {
  const initHandler = useInit();
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const [isValidToken, setIsValidToken] = useState(false);

  useEffect(() => {
    // 처음 켠 사람을 오래 세워 두지 않게 로고·토큰·버전 확인을 한꺼번에 한다
    const start = async () => {
      try {
        const [valid, upToDate] = await Promise.all([
          initHandler.getIsValidToken(),
          initHandler.versionCheck(),
          new Promise<void>(resolve =>
            Animated.timing(logoOpacity, {
              toValue: 1,
              duration: 700,
              useNativeDriver: true,
            }).start(() => resolve()),
          ),
        ]);
        setIsValidToken(valid);
        if (!upToDate) {
          initHandler.setIsModalVisible(true); // 업데이트 창에서 이어 간다
          return;
        }
        navigation.replace(
          valid ? appStackNavigations.MAIN : appStackNavigations.LOGIN,
        );
      } catch {
        navigation.replace(appStackNavigations.LOGIN);
      }
    };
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
              if (isValidToken) {
                navigation.replace(appStackNavigations.MAIN);
              } else {
                navigation.replace(appStackNavigations.LOGIN);
              }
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
          <CharactersIcon width={184} height={90} />
        </Animated.View>
      </View>
    </View>
  );
}
