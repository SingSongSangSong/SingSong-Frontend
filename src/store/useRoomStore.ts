import {create} from 'zustand';
import {createJSONStorage, persist} from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

// 마지막에 들어간 방. 끝난 방의 곡 목록은 서버에 7일 남는다.
const KEEP_MS = 7 * 24 * 60 * 60 * 1000;

interface RoomState {
  last: {code: string; savedAt: number} | null;
  remember: (code: string) => void;
}

const useRoomStore = create<RoomState>()(
  persist(
    set => ({
      last: null,
      remember: code => set({last: {code, savedAt: Date.now()}}),
    }),
    {
      name: 'last-room',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: s => ({last: s.last} as RoomState),
    },
  ),
);

export const lastRoomCode = ({last}: RoomState) =>
  last && Date.now() - last.savedAt < KEEP_MS ? last.code : null;

export default useRoomStore;
