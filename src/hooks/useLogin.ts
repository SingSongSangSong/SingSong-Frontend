import {useState} from 'react';
import * as amplitude from '@amplitude/analytics-react-native';
import {appleAuth} from '@invertase/react-native-apple-authentication';
import {login} from '@react-native-kakao/user';
import {GoogleSignin} from '@react-native-google-signin/google-signin';
import {StackNavigationProp} from '@react-navigation/stack';
import {
  appStackNavigations,
  GOOGLE_IOS_CLIENT_ID,
  GOOGLE_WEB_CLIENT_ID,
} from '../constants';
import {t} from '../i18n';
import {leaveLogin} from '../navigations/leaveLogin';
import {AppStackParamList} from '../types';
import {logTrack} from '../utils/amplitude';
import {beginMemberLogin, finishMemberLogin} from '../utils/login';
import type {LoginWhere} from '../utils/requireLogin';
import {showToast} from '../utils/toast';

type UseLoginProps = {
  navigation: StackNavigationProp<AppStackParamList>;
  where?: LoginWhere;
};

// 카카오(앱·웹)와 애플의 취소 코드. 구글은 오류가 아니라 결과로 알려 준다.
const isCancelled = (e: any) =>
  /^(cancelled|accessdenied|1001)$/i.test(String(e?.code));

const useLogin = ({navigation, where}: UseLoginProps) => {
  const [isLoggedProcess, setIsLoggedProcess] = useState<boolean>(false);

  // getIdToken이 null이면 사용자가 취소한 것
  const run = async (
    provider: string,
    clickEvent: string,
    failText: string,
    getIdToken: () => Promise<string | null>,
  ) => {
    amplitude.track('login_attempt', {provider});
    setIsLoggedProcess(true);
    try {
      const idToken = await getIdToken();
      if (idToken === null) {
        return;
      }
      const {terms, publicKeep} = await beginMemberLogin(
        provider,
        idToken,
        where ?? 'expired',
      );
      if (!navigation.isFocused()) {
        return; // 기다리는 사이 창을 닫았다
      }
      logTrack(clickEvent);
      if (terms) {
        navigation.replace(appStackNavigations.TERMS, {publicKeep});
        return;
      }
      await finishMemberLogin();
      if (navigation.isFocused()) {
        leaveLogin(navigation, true);
      }
    } catch (err: any) {
      if (isCancelled(err)) {
        return;
      }
      console.error('Login Failed', err);
      amplitude.track('login_fail', {
        provider,
        code: String(err?.response?.status ?? err?.code ?? 'unknown'),
      });
      showToast(failText);
    } finally {
      setIsLoggedProcess(false);
    }
  };

  const handleKakaoLogin = () =>
    run(
      'KAKAO_KEY',
      'kakao_login_button_click',
      t(
        '카카오톡이 계정에 연결되어 있지 않습니다. \n연결 후 다시 시도해주세요.',
      ),
      async () => (await login()).idToken || '',
    );

  const handleAppleLogin = () =>
    run(
      'APPLE_KEY',
      'apple_login_button_click',
      t('Apple이 계정에 연결되어 있지 않습니다. \n연결 후 다시 시도해주세요.'),
      async () =>
        (
          await appleAuth.performRequest({
            requestedOperation: appleAuth.Operation.LOGIN,
            requestedScopes: [appleAuth.Scope.EMAIL, appleAuth.Scope.FULL_NAME],
          })
        ).identityToken || '',
    );

  const handleGoogleLogin = () =>
    run(
      'GOOGLE_KEY',
      'google_login_button_click',
      t('Google 로그인에 실패했습니다. \n잠시 후 다시 시도해주세요.'),
      async () => {
        GoogleSignin.configure({
          webClientId: GOOGLE_WEB_CLIENT_ID,
          iosClientId: GOOGLE_IOS_CLIENT_ID || undefined,
        });
        await GoogleSignin.hasPlayServices();
        await GoogleSignin.signOut(); // 매번 계정 고르기 창을 띄운다
        const result = await GoogleSignin.signIn();
        return result.type === 'success' ? result.data.idToken || '' : null;
      },
    );

  const handleEmailLogin = (idToken: string) =>
    run(
      'EMAIL_KEY',
      'email_login_button_click',
      t('로그인에 실패했습니다. 잠시 후 다시 시도해 주세요.'),
      async () => idToken,
    );

  return {
    isLoggedProcess,
    handleKakaoLogin,
    handleAppleLogin,
    handleGoogleLogin,
    handleEmailLogin,
  };
};

export default useLogin;
