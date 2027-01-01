import axios from 'axios';
import {getApp} from '@react-native-firebase/app';
import {jwtDecode} from 'jwt-decode';
import {getLang} from '../i18n';

// Firebase Auth를 REST로 부른다: 이메일 로그인 하나 때문에 네이티브 모듈을 더하지 않는다.
// 비밀번호는 Firebase로만 가고 우리 서버에는 ID 토큰만 간다.
const call = async (name: string, body: object): Promise<{idToken: string}> => {
  const res = await axios.post(
    `https://identitytoolkit.googleapis.com/v1/accounts:${name}`,
    body,
    {
      timeout: 10000,
      headers: {
        'X-Goog-Api-Key': getApp().options.apiKey,
        'X-Firebase-Locale': getLang(), // 메일 언어
      },
    },
  );
  return res.data;
};

export const emailErrorCode = (e: any): string =>
  String(e?.response?.data?.error?.message ?? '').split(' ')[0];

export const signUpEmail = async (email: string, password: string) =>
  (await call('signUp', {email, password, returnSecureToken: true})).idToken;

export const signInEmail = async (email: string, password: string) =>
  (
    await call('signInWithPassword', {email, password, returnSecureToken: true})
  ).idToken;

export const sendVerifyMail = (idToken: string) =>
  call('sendOobCode', {requestType: 'VERIFY_EMAIL', idToken});

export const sendResetMail = (email: string) =>
  call('sendOobCode', {requestType: 'PASSWORD_RESET', email});

// 화면을 고르는 데만 쓴다. 인증 여부는 서버가 다시 확인한다.
export const isVerified = (idToken: string) =>
  jwtDecode<{email_verified?: boolean}>(idToken).email_verified === true;
