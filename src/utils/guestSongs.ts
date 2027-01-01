import AsyncStorage from '@react-native-async-storage/async-storage';
import {jwtDecode} from 'jwt-decode';
import {getKeepV2, postKeep} from '../api/keep-api';
import {
  addKeepListSongs,
  createKeepList,
  deleteKeepList,
  getKeepLists,
} from '../api/keepList-api';
import {ACCESS_TOKEN} from '../constants';
import {t} from '../i18n';

const KEY = 'GUEST_SONGS';
const MAX = 1000;

// from: 담은 게스트, to: 옮겨 받을 회원(로그인한 뒤에만)
type Box = {from: number; songs: number[]; to?: number};

export const memberIdOf = (token: string) =>
  jwtDecode<{memberId: number}>(token).memberId;
const myId = async () =>
  memberIdOf((await AsyncStorage.getItem(ACCESS_TOKEN)) ?? '');

const read = async (): Promise<Box | null> =>
  JSON.parse((await AsyncStorage.getItem(KEY)) || 'null');
const write = (box: Box) => AsyncStorage.setItem(KEY, JSON.stringify(box));

// 게스트가 담아 둔 곡을 폰에 적는다: 토큰이 만료돼도 로그인하면 옮길 수 있게.
export const saveGuestSongs = async (): Promise<number[]> => {
  const me = await myId();
  const box = await read();
  if (box && box.from !== me) {
    return box.songs; // 만료된 게스트의 곡. 새 방문자는 로그인 없이 못 담으니 더할 것이 없다
  }
  try {
    const res = await getKeepV2('recent', -1, MAX);
    const songs = res.data.songs.map((s: {songId: number}) => s.songId);
    await write({from: me, songs});
    return songs;
  } catch (e) {
    if (box) {
      return box.songs;
    }
    throw e; // 모르고 로그인하면 담은 곡을 잃는다
  }
};

// 회원 토큰으로 바꾼 뒤 부른다.
export const claimGuestSongs = async () => {
  const box = await read();
  if (box?.songs.length) {
    await write({...box, to: await myId()});
  } else {
    await AsyncStorage.removeItem(KEY);
  }
};

// 로그아웃한 회원이 못 옮긴 곡이 다음 사람에게 가지 않게 한다.
export const dropClaimedSongs = async () => {
  if ((await read())?.to) {
    await AsyncStorage.removeItem(KEY);
  }
};

// 게스트 보관함은 비공개였으므로 비공개 보관함에만 넣는다. 실패하면 다음에 앱을 켤 때 다시 한다.
export const sendGuestSongs = async (): Promise<void> => {
  try {
    const box = await read();
    if (!box?.to || box.to !== (await myId())) {
      return;
    }
    const main = (await getKeepLists()).find(l => l.isDefault);
    if (main?.isPublic) {
      const {keepListId} = await createKeepList(t('전에 담은 노래'), false);
      try {
        await addKeepListSongs(keepListId, box.songs);
      } catch (e) {
        await deleteKeepList(keepListId).catch(() => {});
        throw e;
      }
    } else {
      await postKeep(box.songs); // 이미 있는 곡은 서버가 건너뛴다
    }
    await AsyncStorage.removeItem(KEY);
  } catch (e) {
    console.warn('전에 담은 곡 옮기기 실패:', e);
  }
};
