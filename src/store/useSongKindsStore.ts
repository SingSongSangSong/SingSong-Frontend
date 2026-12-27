import {useMemo} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {create} from 'zustand';
import {defaultKinds, SONG_KINDS, SongKind} from '../constants/songKinds';
import {useLangStore} from './useLangStore';

export const SONG_KINDS_KEY = 'SONG_KINDS';

const isKinds = (v: unknown): v is SongKind[] =>
  Array.isArray(v) &&
  v.length > 0 &&
  v.every(kind => SONG_KINDS.some(k => k.key === kind));

type SongKindsState = {
  chosen: SongKind[] | null; // 고른 순서대로. null이면 고른 적이 없다
  init: () => Promise<void>;
  setKinds: (kinds: SongKind[]) => Promise<void>;
};

export const useSongKindsStore = create<SongKindsState>(set => ({
  chosen: null,
  init: async () => {
    try {
      const saved = JSON.parse(
        (await AsyncStorage.getItem(SONG_KINDS_KEY)) ?? 'null',
      );
      set({chosen: isKinds(saved) ? saved : null});
    } catch (e) {
      console.warn('노래 종류 읽기 실패:', e);
    }
  },
  setKinds: async kinds => {
    set({chosen: kinds});
    try {
      await AsyncStorage.setItem(SONG_KINDS_KEY, JSON.stringify(kinds));
    } catch (e) {
      console.warn('노래 종류 저장 실패:', e);
    }
  },
}));

export const useSongKinds = (): SongKind[] => {
  const chosen = useSongKindsStore(state => state.chosen);
  const lang = useLangStore(state => state.lang);
  return useMemo(() => chosen ?? defaultKinds(lang), [chosen, lang]);
};
