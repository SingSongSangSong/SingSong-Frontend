import {create} from 'zustand';
import {createJSONStorage, persist} from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {KeepListItem} from '../types';

interface KeepListsState {
  lists: KeepListItem[];
  selectedId: number | null;
  lastPicked: number[];
  setLists: (lists: KeepListItem[]) => void;
  select: (id: number) => void;
  setLastPicked: (ids: number[]) => void;
  reset: () => void;
}

const useKeepListsStore = create<KeepListsState>()(
  persist(
    set => ({
      lists: [],
      selectedId: null,
      lastPicked: [],
      setLists: lists =>
        set(s => ({
          lists,
          selectedId: lists.some(l => l.keepListId === s.selectedId)
            ? s.selectedId
            : lists.find(l => l.isDefault)?.keepListId ?? null,
          // 지운 보관함이 남아 있으면 시트 저장이 404로 계속 실패한다
          lastPicked: s.lastPicked.filter(id =>
            lists.some(l => l.keepListId === id),
          ),
        })),
      select: id => set({selectedId: id}),
      setLastPicked: ids => set({lastPicked: ids}),
      reset: () => set({lists: [], selectedId: null, lastPicked: []}),
    }),
    {
      // 마지막에 고른 보관함만 남긴다: 목록·선택은 서버에서 다시 받는다
      name: 'keep-lists',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: s => ({lastPicked: s.lastPicked} as KeepListsState),
    },
  ),
);

export default useKeepListsStore;
