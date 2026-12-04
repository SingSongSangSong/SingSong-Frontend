import AsyncStorage from '@react-native-async-storage/async-storage';
import {create} from 'zustand';
import {applyThemeMode, ThemeMode} from '../constants';

export const THEME_MODE = 'THEME_MODE';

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
    applyThemeMode(mode);
    set({mode, ready: true});
  },
  setMode: async mode => {
    applyThemeMode(mode);
    set({mode});
    try {
      await AsyncStorage.setItem(THEME_MODE, mode);
    } catch (e) {
      console.warn('테마 저장 실패:', e);
    }
  },
}));
