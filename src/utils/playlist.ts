import {
  addKeepListSongs,
  createKeepList,
  deleteKeepList,
} from '../api/keepList-api';
import queryClient from '../api/queryClient';
import {onKeepChanged} from './reminder';

// 플리를 새 보관함 리스트로 담는다. 곡 담기가 실패하면 빈 리스트를 남기지 않게 지운다.
export async function importPlaylist(
  title: string,
  songIds: number[],
): Promise<'ok' | 'full'> {
  let id: number;
  try {
    id = (await createKeepList(title)).keepListId;
  } catch (e: any) {
    if (
      e?.response?.status === 400 &&
      /limit/.test(String(e?.response?.data?.message))
    ) {
      return 'full';
    }
    throw e;
  }
  try {
    await addKeepListSongs(id, songIds);
  } catch (e) {
    await deleteKeepList(id).catch(() => {});
    throw e;
  }
  onKeepChanged(true);
  queryClient.invalidateQueries({queryKey: ['keepLists']});
  queryClient.invalidateQueries({queryKey: ['explore']}); // keep hearts
  return 'ok';
}
