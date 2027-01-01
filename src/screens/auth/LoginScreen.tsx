import {
  ActivityIndicator,
  TouchableOpacity,
  View,
  Platform,
} from 'react-native';
import React, {useState} from 'react';
import {LargeButton} from '../../components';
import KaKaoIcon from '../../assets/svg/kakao.svg';
import LogoBlackIcon from '../../assets/svg/logoBlack.svg';
import LogoWhiteIcon from '../../assets/svg/whiteLogo.svg';
import Wordmark from '../../components/text/Wordmark';
import {LanguageSheet} from '../../components/message/LanguageSheet';
import {LANGS, t} from '../../i18n';
import {useLangStore} from '../../store/useLangStore';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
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
import type {LoginWhere} from '../../utils/requireLogin';
import AppleBlackIcon from '../../assets/svg/appleLogo.svg';
import GoogleLogo from '../../assets/svg/googleLogo.svg';

const GoogleIcon = () => <GoogleLogo width={20} height={20} />;
import CustomText from '../../components/text/CustomText';
import DeleteIcon from '../../assets/svg/delete.svg';
import {leaveLogin} from '../../navigations/leaveLogin';

type LoginScreenProps = StackScreenProps<
  AppStackParamList,
  typeof appStackNavigations.LOGIN
>;

// 담은 곡을 지키려고 로그인하는 곳. 나머지는 누른 일을 이어서 한다.
const KEEPING: (LoginWhere | undefined)[] = [
  'keep',
  'first_songs',
  'keep_list',
  'setting',
];

function LoginScreen({navigation, route}: LoginScreenProps) {
  const where = route.params?.where;
  const mode = useThemeStore(state => state.mode);
  const loginHandler = useLogin({navigation, where});
  const lang = useLangStore(state => state.lang);
  const korean = lang === 'ko';
  const [langOpen, setLangOpen] = useState(false);
  const insets = useSafeAreaInsets();

  // 카카오 계정은 한국 밖에서 거의 안 쓴다
  const kakao = (
    <LargeButton
      key="kakao"
      title={
        korean && Platform.OS == 'ios'
          ? 'Sign in with Kakao'
          : t('카카오로 로그인')
      }
      onPress={loginHandler.handleKakaoLogin}
      color={designatedColor.KAKAO_YELLOW}
      Icon={KaKaoIcon}
      titleStyle={tw`ml-4`}
    />
  );
  const email = (
    <LargeButton
      key="email"
      title={t('이메일로 로그인')}
      onPress={() =>
        navigation.replace(appStackNavigations.EMAIL_LOGIN, route.params)
      }
      color={designatedColor.FIXED_WHITE}
    />
  );

  return (
    <View
      style={[
        tw`flex-1 bg-[${designatedColor.BG}] items-center`,
        {paddingTop: insets.top + 56, paddingBottom: insets.bottom + 32},
      ]}>
      <TouchableOpacity
        onPress={() => setLangOpen(true)}
        accessibilityRole="button"
        activeOpacity={0.8}
        hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
        style={[
          tw`absolute left-4 px-3 py-2 rounded-full bg-[${designatedColor.SURFACE}]`,
          {top: insets.top + 12},
        ]}>
        <CustomText style={tw`text-[13px] text-[${designatedColor.TEXT}]`}>
          {LANGS.find(l => l.code === lang)?.label} ▾
        </CustomText>
      </TouchableOpacity>
      <LanguageSheet visible={langOpen} onClose={() => setLangOpen(false)} />
      <View style={tw`flex-1 items-center justify-center`}>
        <Wordmark width={184} height={90} />
        {/* whiteLogo.svg에는 그림자 여백이 있어 검정 로고보다 크게 그려야 같은 크기로 보인다 */}
        {mode === 'dark' ? (
          <LogoWhiteIcon width={300} height={157} style={tw`-my-6`} />
        ) : (
          <LogoBlackIcon width={132} height={69} style={tw`mt-4`} />
        )}
      </View>

      {where && (
        <CustomText
          style={tw`text-[${designatedColor.TEXT}] text-[15px] text-center px-6 mb-6`}>
          {KEEPING.includes(where)
            ? t('로그인하면 담은 곡을 계속 볼 수 있어요')
            : t('로그인하고 이어서 할 수 있어요')}
        </CustomText>
      )}
      <View style={tw`items-center gap-3`}>
        {Platform.OS == 'ios' && (
          <LargeButton
            title={korean ? 'Sign in with Apple' : t('Apple로 로그인')}
            onPress={loginHandler.handleAppleLogin}
            color={designatedColor.FIXED_WHITE}
            Icon={AppleBlackIcon}
            titleStyle={tw`pr-4`}
          />
        )}
        {GOOGLE_WEB_CLIENT_ID !== '' && (
          <LargeButton
            title={
              korean && Platform.OS == 'ios'
                ? 'Sign in with Google'
                : t('Google로 로그인')
            }
            onPress={loginHandler.handleGoogleLogin}
            color={designatedColor.FIXED_WHITE}
            Icon={GoogleIcon}
            titleStyle={tw`ml-3`}
          />
        )}
        {korean ? [kakao, email] : [email, kakao]}
      </View>
      {loginHandler.isLoggedProcess && (
        <View
          style={tw`absolute top-0 left-0 right-0 bottom-0 justify-center items-center`}>
          <ActivityIndicator size="large" color={designatedColor.ACCENT} />
        </View>
      )}
      {/* 로그인이 안 끝나도 닫을 수 있게 맨 위에 그린다 */}
      <TouchableOpacity
        onPress={() => leaveLogin(navigation, false)}
        accessibilityRole="button"
        accessibilityLabel={t('닫기')}
        style={[tw`absolute right-3 p-3`, {top: insets.top + 4}]}>
        <DeleteIcon color={designatedColor.TEXT} />
      </TouchableOpacity>
    </View>
  );
}

export default LoginScreen;
