import {deleteKeep, getKeepV2, postKeep} from '../api/keep-api';
import {getKeepLists, getKeepListSongs} from '../api/keepList-api';
import queryClient from '../api/queryClient';
import useKeepListsStore from '../store/useKeepListsStore';
import useKeepPickerStore from '../store/useKeepPickerStore';
import useKeepV2Store from '../store/useKeepV2Store';
import {onKeepChanged, reminderSheetClosed} from './reminder';

// 고른 보관함(없으면 기본)의 1쪽으로 보관함 화면 store를 맞춘다.
export async function refreshKeepStore() {
  const {selectedId} = useKeepListsStore.getState();
  const {selectedFilter, setKeepList, setLastCursor, setIsEnded} =
    useKeepV2Store.getState();
  const res =
    selectedId === null
      ? await getKeepV2(selectedFilter, -1, 20)
      : await getKeepListSongs(selectedId, selectedFilter, -1, 20);
  if (useKeepListsStore.getState().selectedId !== selectedId) {
    return; // 그 사이 다른 보관함을 골랐다
  }
  setKeepList(res.data.songs);
  setLastCursor(res.data.lastCursor);
  setIsEnded(false);
}

// shortcut: 보관함 둘 이상 회원이 시트를 취소하면 자기 useState(isKeep)을 가진 아이템
// (SongItem·SearchSongItem·SearchSongV2Item) 하트가 화면을 다시 열 때까지 바뀐 채로 보임.
async function change(songId: number, mode: 'add' | 'remove') {
  try {
    useKeepListsStore.getState().setLists(await getKeepLists());
  } catch (e) {
    console.error('Error loading keep lists:', e); // 옛 store 값으로 계속
  }
  let result: boolean | null;
  if (useKeepListsStore.getState().lists.length <= 1) {
    await (mode === 'add' ? postKeep([songId]) : deleteKeep([songId]));
    result = mode === 'add';
  } else {
    await reminderSheetClosed();
    result = await useKeepPickerStore.getState().open({songId, mode});
  }
  if (result !== null) {
    onKeepChanged(result);
    await refreshKeepStore().catch(e =>
      console.error('Error updating keep list:', e),
    );
    queryClient.invalidateQueries({queryKey: ['explore']});
    queryClient.invalidateQueries({queryKey: ['keepLists']}); // 곡 수
  }
  return result;
}

// 첫 곡 담기: 여러 곡을 기본 보관함에 한 번에. 실패는 부른 쪽이 처리한다.
export async function addFirstSongs(songIds: number[]) {
  await postKeep(songIds);
  onKeepChanged(true, true);
  await refreshKeepStore().catch(e =>
    console.error('Error updating keep list:', e),
  );
  queryClient.invalidateQueries({queryKey: ['explore']});
  queryClient.invalidateQueries({queryKey: ['keepLists']});
}

export const addKeep = (songId: number) => change(songId, 'add');
export const removeKeep = (songId: number) => change(songId, 'remove');
