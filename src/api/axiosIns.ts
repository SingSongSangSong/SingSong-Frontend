import axios from 'axios';
import Config from 'react-native-config';
import DeviceInfo from 'react-native-device-info';
import {Platform} from 'react-native';
import {getCurrentVersion} from '../utils';
import {ACCESS_TOKEN, REFRESH_TOKEN} from '../constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {API_KEEP, API_MEMBER, API_SEARCH, API_SONG} from '../constants/api';
import {postMemberReissue} from './member-api';
import {endSession, isRejected} from '../utils/session';

const deviceModel = DeviceInfo.getModel();
const systemVersion = DeviceInfo.getSystemVersion();
const platform = Platform.OS;
const currentVersion = getCurrentVersion();

const axiosInstance = axios.create({
  baseURL: Config.HOST,
  withCredentials: true,
  timeout: 10000,
  headers: {
    'User-Agent': `Singsongsangsong/${currentVersion} (${
      platform === 'ios' ? 'iOS' : 'Android'
    }; ${
      platform === 'ios' ? 'iOS' : 'Android'
    } ${systemVersion}; ${deviceModel})`,
  },
});

const noAuthRequiredEndpoints: string[] = [
  API_MEMBER.LOGIN,
  API_MEMBER.REISSUE,
  API_KEEP.KEEP_RECENT,
  API_SEARCH.SEARCH_RECENT,
  API_SONG.SONG_RECOMMEND_HOME,
  API_SONG.SONG_REVIEW_OPTIONS,
  API_SONG.SONG_TAG,
];

axiosInstance.interceptors.request.use(
  async config => {
    const token = await AsyncStorage.getItem(ACCESS_TOKEN);
    if (
      token &&
      !config.headers.Authorization && // 로그인 중인 회원의 토큰을 직접 넘긴 요청
      !noAuthRequiredEndpoints.includes(config.url as string)
    ) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  error => {
    return Promise.reject(error);
  },
);

axiosInstance.interceptors.response.use(
  response => {
    return response;
  },
  async error => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      // 토큰이 하나도 없으면 방금 로그아웃·탈퇴한 것: 남은 요청의 401에 '만료' 안내를 띄우지 않는다.
      const [access, refresh] = await Promise.all([
        AsyncStorage.getItem(ACCESS_TOKEN),
        AsyncStorage.getItem(REFRESH_TOKEN),
      ]);
      if (!access && !refresh) {
        return Promise.reject(error);
      }
      try {
        const reissueData = await postMemberReissue();
        if (reissueData.data.accessToken) {
          await AsyncStorage.setItem(
            ACCESS_TOKEN,
            reissueData.data.accessToken,
          );
          await AsyncStorage.setItem(
            REFRESH_TOKEN,
            reissueData.data.refreshToken,
          );
          originalRequest.headers.Authorization = `Bearer ${reissueData.data.accessToken}`;
          return axios(originalRequest);
        }
      } catch (reissueError: any) {
        if (!isRejected(reissueError)) {
          return Promise.reject(reissueError);
        }
        await endSession();
      }
    }
    return Promise.reject(error);
  },
);

export default axiosInstance;
