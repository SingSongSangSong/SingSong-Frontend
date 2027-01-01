import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import tw from 'twrnc';
import {
  emailErrorCode,
  isVerified,
  sendResetMail,
  sendVerifyMail,
  signInEmail,
  signUpEmail,
} from '../../api/email-auth';
import ArrowLeftIcon from '../../assets/svg/arrowLeft.svg';
import CustomText from '../../components/text/CustomText';
import {appStackNavigations, designatedColor} from '../../constants';
import useLogin from '../../hooks/useLogin';
import {msg, t} from '../../i18n';
import {useThemeStore} from '../../store/useThemeStore';
import {AppStackParamList} from '../../types';

type Props = StackScreenProps<
  AppStackParamList,
  typeof appStackNavigations.EMAIL_LOGIN
>;
type Step = 'login' | 'signup' | 'reset' | 'verify';

const MIN_PASSWORD = 8;
const RESEND_SEC = 60;
const TITLES: Record<Step, string> = {
  login: msg('이메일로 로그인'),
  signup: msg('이메일로 가입하기'),
  reset: msg('비밀번호 재설정'),
  verify: msg('메일을 확인해 주세요'),
};
const WRONG = [
  'INVALID_LOGIN_CREDENTIALS',
  'INVALID_PASSWORD',
  'EMAIL_NOT_FOUND',
  'INVALID_EMAIL',
  'USER_DISABLED',
];

// 가입된 이메일인지 알 수 있는 말은 하지 않는다.
const errorText = (e: unknown, step: Step) => {
  const code = emailErrorCode(e);
  if (step === 'signup' && code === 'EMAIL_EXISTS') {
    return t('이 이메일로 가입할 수 없어요. 로그인이나 비밀번호 재설정을 해 보세요');
  }
  if (code === 'INVALID_EMAIL' && step !== 'login') {
    return t('이메일 주소를 확인해 주세요');
  }
  return WRONG.includes(code)
    ? t('이메일이나 비밀번호가 맞지 않아요')
    : t('잠시 후 다시 시도해 주세요');
};

function EmailLoginScreen({navigation, route}: Props) {
  const insets = useSafeAreaInsets();
  const mode = useThemeStore(state => state.mode);
  const {handleEmailLogin, isLoggedProcess} = useLogin({
    navigation,
    where: route.params?.where,
  });
  const [step, setStep] = useState<Step>('login');
  const [emailText, setEmailText] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [working, setWorking] = useState(false);
  const [wait, setWait] = useState(0); // 인증 메일을 다시 보낼 때까지 남은 초
  const email = emailText.trim();
  const busy = working || isLoggedProcess;

  useEffect(() => {
    if (wait > 0) {
      const timer = setTimeout(() => setWait(wait - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [wait]);

  const go = (next: Step) => {
    setNotice('');
    setStep(next);
  };

  const run = async (work: () => Promise<void>) => {
    setNotice('');
    setWorking(true);
    try {
      await work();
    } catch (e) {
      setNotice(errorText(e, step));
    } finally {
      setWorking(false);
    }
  };

  const sendMail = async (idToken: string) => {
    await sendVerifyMail(idToken);
    setWait(RESEND_SEC);
  };

  const signIn = () =>
    run(async () => {
      const idToken = await signInEmail(email, password);
      if (isVerified(idToken)) {
        await handleEmailLogin(idToken);
      } else if (step === 'verify') {
        setNotice(t('아직 인증되지 않았어요. 메일의 링크를 눌러 주세요'));
      } else {
        go('verify');
      }
    });

  const signUp = () =>
    run(async () => {
      const idToken = await signUpEmail(email, password);
      go('verify'); // 계정은 만들어졌다: 메일이 실패해도 여기서 다시 보낸다
      await sendMail(idToken);
    });

  const resend = () =>
    run(async () => sendMail(await signInEmail(email, password)));

  const reset = () =>
    run(async () => {
      try {
        await sendResetMail(email);
      } catch (e) {
        if (emailErrorCode(e) !== 'EMAIL_NOT_FOUND') {
          throw e;
        }
      }
      setNotice(t('가입한 이메일이면 메일이 도착해요. 스팸함도 확인해 주세요'));
    });

  const primary = {
    login: {label: t('로그인'), onPress: signIn},
    signup: {label: t('가입하기'), onPress: signUp},
    reset: {label: t('재설정 메일 보내기'), onPress: reset},
    verify: {label: t('메일에서 인증을 마쳤어요'), onPress: signIn},
  }[step];
  const filled =
    step === 'verify' ||
    (email.includes('@') &&
      (step === 'reset' ||
        password.length >= (step === 'signup' ? MIN_PASSWORD : 1)));
  const disabled = busy || !filled;

  const link = (label: string, onPress: () => void, off = false) => (
    <TouchableOpacity
      key={label}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{disabled: busy || off}}
      disabled={busy || off}
      onPress={onPress}
      style={tw`py-3 items-center`}>
      <CustomText
        style={tw`text-[14px] text-[${
          off ? designatedColor.LINE_STRONG : designatedColor.TEXT_MUTED
        }]`}>
        {label}
      </CustomText>
    </TouchableOpacity>
  );
  const inputStyle = tw`h-[52px] px-4 mt-3 rounded-[12px] bg-[${designatedColor.SURFACE}] text-[${designatedColor.TEXT}] text-[16px]`;
  const inputColors = {
    placeholderTextColor: designatedColor.TEXT_MUTED,
    cursorColor: designatedColor.ACCENT,
    selectionColor: designatedColor.ACCENT,
    keyboardAppearance: mode,
    autoCapitalize: 'none' as const,
    autoCorrect: false,
  };

  return (
    <KeyboardAvoidingView
      // 안드로이드는 App.tsx가 이미 키보드만큼 올려 준다.
      behavior="padding"
      enabled={Platform.OS === 'ios'}
      style={[tw`flex-1 bg-[${designatedColor.BG}]`, {paddingTop: insets.top}]}>
      <View style={tw`h-[52px] px-3 flex-row items-center`}>
        <TouchableOpacity
          style={tw`p-2`}
          accessibilityRole="button"
          accessibilityLabel={t('뒤로')}
          disabled={busy}
          onPress={() =>
            step === 'login'
              ? navigation.replace(appStackNavigations.LOGIN, route.params)
              : go('login')
          }>
          <ArrowLeftIcon color={designatedColor.TEXT} />
        </TouchableOpacity>
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={tw`px-6 pt-6 pb-6`}>
        <CustomText
          accessibilityRole="header"
          style={tw`text-[${designatedColor.TEXT}] text-[22px] font-bold mb-3`}>
          {t(TITLES[step])}
        </CustomText>
        {step === 'verify' ? (
          <CustomText
            style={tw`text-[${designatedColor.TEXT_MUTED}] text-[15px] leading-6 mb-3`}>
            {t(
              '{email}로 보낸 인증 메일의 링크를 누르고 돌아와 주세요. 메일이 안 보이면 스팸함도 확인해 주세요.',
              {email},
            )}
          </CustomText>
        ) : (
          <TextInput
            {...inputColors}
            style={inputStyle}
            accessibilityLabel={t('이메일')}
            placeholder={t('이메일')}
            keyboardType="email-address"
            textContentType="username"
            autoComplete="email"
            value={emailText}
            onChangeText={setEmailText}
          />
        )}
        {(step === 'login' || step === 'signup') && (
          <TextInput
            {...inputColors}
            style={inputStyle}
            accessibilityLabel={t('비밀번호')}
            placeholder={
              step === 'signup' ? t('비밀번호 (8자 이상)') : t('비밀번호')
            }
            secureTextEntry
            textContentType={step === 'signup' ? 'newPassword' : 'password'}
            autoComplete={
              step === 'signup' ? 'new-password' : 'current-password'
            }
            value={password}
            onChangeText={setPassword}
          />
        )}
        {notice !== '' && (
          <CustomText
            accessibilityLiveRegion="polite"
            style={tw`text-[${designatedColor.TEXT}] text-[14px] mt-4`}>
            {notice}
          </CustomText>
        )}
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={primary.label}
          accessibilityState={{disabled}}
          disabled={disabled}
          onPress={primary.onPress}
          style={tw`h-[52px] mt-6 mb-2 rounded-[12px] items-center justify-center bg-[${
            disabled ? designatedColor.SURFACE : designatedColor.ACCENT
          }]`}>
          {busy ? (
            <ActivityIndicator color={designatedColor.ACCENT} />
          ) : (
            <CustomText
              style={tw`text-[16px] font-bold text-[${
                disabled ? designatedColor.TEXT_MUTED : designatedColor.ON_ACCENT
              }]`}>
              {primary.label}
            </CustomText>
          )}
        </TouchableOpacity>
        {step === 'login' && [
          link(t('이메일로 가입하기'), () => go('signup')),
          link(t('비밀번호를 잊었어요'), () => go('reset')),
        ]}
        {step === 'verify' && (
          <>
            {link(t('인증 메일 다시 보내기'), resend, wait > 0)}
            {wait > 0 && (
              <CustomText
                style={tw`text-[13px] text-center text-[${designatedColor.TEXT_MUTED}]`}>
                {t('{n}초 뒤에 다시 보낼 수 있어요', {n: wait})}
              </CustomText>
            )}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export default EmailLoginScreen;
