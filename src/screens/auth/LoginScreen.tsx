import {
  ActivityIndicator,
  Dimensions,
  TouchableOpacity,
  View,
  Platform,
} from 'react-native';
import React, {useEffect} from 'react';
import {LargeButton} from '../../components';
import KaKaoIcon from '../../assets/svg/kakao.svg';
import LogoBlackIcon from '../../assets/svg/logoBlack.svg';
import LogoWhiteIcon from '../../assets/svg/whiteLogo.svg';
import CharactersIcon from '../../assets/svg/singsongsangsong.svg';
import {useThemeStore} from '../../store/useThemeStore';
import tw from 'twrnc';
import {
  appStackNavigations,
  designatedColor,
  GOOGLE_WEB_CLIENT_ID,
} from '../../constants';
import {AppStackParamList} from '../../types';
import {StackScreenProps} from '@react-navigation/stack';
import useLogin from '../../hooks/useLogin';
import AppleBlackIcon from '../../assets/svg/appleLogo.svg';
import GoogleLogo from '../../assets/svg/googleLogo.svg';

const GoogleIcon = () => <GoogleLogo width={20} height={20} />;
import CustomText from '../../components/text/CustomText';
// import {AppleButton} from '@invertase/react-native-apple-authentication';
import ArrowRightIcon from '../../assets/svg/arrowRight.svg';

type LoginScreenProps = StackScreenProps<
  AppStackParamList,
  typeof appStackNavigations.LOGIN
>;

function LoginScreen({navigation}: LoginScreenProps) {
  const mode = useThemeStore(state => state.mode);
  const loginHandler = useLogin({navigation});

  const deviceHeight = Dimensions.get('window').height;

  useEffect(() => {
    // setTimeout(() => {
    //   PermissionsAndroid.request(
    //     PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    //   );
    // }, 100);
  }, []);

  return (
    <View
      style={[
        tw`w-full h-full bg-[${designatedColor.BG}] items-center justify-start`,
        {paddingTop: deviceHeight * 0.25},
      ]}>
      <View style={tw`items-center`}>
        <CharactersIcon width={184} height={90} />
        {/* whiteLogo.svg에는 그림자 여백이 있어 검정 로고보다 크게 그려야 같은 크기로 보인다 */}
        {mode === 'dark' ? (
          <LogoWhiteIcon width={300} height={157} style={tw`-my-6`} />
        ) : (
          <LogoBlackIcon width={132} height={69} style={tw`mt-4`} />
        )}
      </View>

      <View style={tw`absolute bottom-0 mb-20 w-full items-center`}>
        {Platform.OS == 'ios' && (
          <View style={tw`mb-4`}>
            <LargeButton
              title="Sign in with Apple"
              onPress={
                loginHandler.handleAppleLogin
                // loginHandler.prValue
                //   ? loginHandler.handleAppleLogin2
                //   : loginHandler.handleAppleLogin
              }
              color={designatedColor.FIXED_WHITE}
              Icon={AppleBlackIcon}
            />
          </View>
        )}
        {GOOGLE_WEB_CLIENT_ID !== '' && (
          <View style={tw`mb-4`}>
            <LargeButton
              title={
                Platform.OS == 'ios' ? 'Sign in with Google' : 'Google로 로그인'
              }
              onPress={loginHandler.handleGoogleLogin}
              color={designatedColor.FIXED_WHITE}
              Icon={GoogleIcon}
            />
          </View>
        )}
        <View style={tw`mb-4`}>
          <LargeButton
            title={
              Platform.OS == 'ios' ? 'Sign in with Kakao' : '카카오로 로그인'
            }
            onPress={
              loginHandler.handleKakaoLogin
              // loginHandler.prValue
              //   ? loginHandler.handleKakaoLogin2
              //   : loginHandler.handleKakaoLogin
            }
            color={designatedColor.KAKAO_YELLOW}
            Icon={KaKaoIcon}
          />
        </View>

        <TouchableOpacity
          onPress={loginHandler.handleGuestLogin}
          activeOpacity={0.8}
          style={tw`items-center justify-center`}>
          <View style={tw`flex-row items-center mt-2`}>
            <CustomText style={tw`text-[${designatedColor.TEXT}] text-lg mr-2`}>
              로그인 없이 시작하기
            </CustomText>
            <ArrowRightIcon
              color={designatedColor.TEXT}
              width={20}
              height={20}
            />
          </View>
        </TouchableOpacity>
      </View>
      {loginHandler.isLoggedProcess && (
        <View
          style={tw`absolute top-0 left-0 right-0 bottom-0 justify-center items-center`}>
          <ActivityIndicator size="large" color={designatedColor.ACCENT} />
        </View>
      )}
    </View>
  );
}

export default LoginScreen;
