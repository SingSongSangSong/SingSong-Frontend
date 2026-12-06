import AsyncStorage from '@react-native-async-storage/async-storage';
import {NativeModules} from 'react-native';
import {create} from 'zustand';
import {applyThemeMode, ThemeMode} from '../constants';

export const THEME_MODE = 'THEME_MODE';

// 색 이름을 바꾸고, 안드로이드 내비게이션 바 버튼도 앱 모드를 따르게 한다(폰 다크 설정이 아니라)
function applyMode(mode: ThemeMode) {
  applyThemeMode(mode);
  NativeModules.SystemBars?.setNavigationBarLight(mode === 'light');
}

type ThemeState = {
  mode: ThemeMode;
  ready: boolean;
  init: () => Promise<void>;
  setMode: (mode: ThemeMode) => Promise<void>;
};

export const useThemeStore = create<ThemeState>(set => ({
  mode: 'dark',
  ready: false,
  init: async () => {
    let mode: ThemeMode = 'dark';
    try {
      if ((await AsyncStorage.getItem(THEME_MODE)) === 'light') {
        mode = 'light';
      }
    } catch (e) {
      console.warn('테마 읽기 실패:', e);
    }
    applyMode(mode);
    set({mode, ready: true});
  },
  setMode: async mode => {
    applyMode(mode);
    set({mode});
    try {
      await AsyncStorage.setItem(THEME_MODE, mode);
    } catch (e) {
      console.warn('테마 저장 실패:', e);
    }
  },
}));
