import {create} from 'zustand';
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

const useKeepListsStore = create<KeepListsState>(set => ({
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
}));

export default useKeepListsStore;
