import AsyncStorage from '@react-native-async-storage/async-storage';
import * as amplitude from '@amplitude/analytics-react-native';
import {
  floatKonoSong,
  getLocationConsent,
  putLocationConsent,
} from '../api/kono-api';
import queryClient from '../api/queryClient';
import GuestStore from '../store/GuestStore';
import useKonoSongStore, {KonoSongOffer} from '../store/useKonoSongStore';
import {KONO_SONG_M} from './konoGeo';
import {kstDay} from './konoPrompt';
import {findNearKono} from './nearKono';
import {showToast} from './toast';
import {t} from '../i18n';

const SNOOZE = 'konoSongSnooze'; // 묻지 않기로 한 날

let wanted: number | null = null; // 위치를 재는 동안 취소하거나 다른 곡을 불렀으면 묻지 않는다

// "불렀어요"가 저장된 뒤 부른다. 회원이 코노 50m 안에 있을 때만 묻는다. 실패는 조용히 넘긴다.
export const offerKonoSong = async (songId: number): Promise<void> => {
  wanted = songId;
  try {
    if (
      (await GuestStore().getGuestState()) ||
      (await AsyncStorage.getItem(SNOOZE)) === kstDay(new Date())
    ) {
      return;
    }
    const kono = await findNearKono(KONO_SONG_M);
    if (!kono) {
      return;
    }
    const agreed = await getLocationConsent();
    if (wanted !== songId) {
      return;
    }
    useKonoSongStore.setState({offer: {songId, kono, agreed}});
    amplitude.track('kono_song_ask', {first: !agreed});
  } catch {
    // 위치나 서버가 안 되면 안 묻고 만다: 불렀어요는 이미 저장됐다
  }
};

export const dropKonoSongOffer = (): void => {
  wanted = null;
  useKonoSongStore.setState({offer: null});
};

// "불렀어요"를 취소한 곡만 묻지 않는다. 방금 부른 다른 곡은 그대로 묻는다.
export const cancelKonoSong = (songId: number): void => {
  if (wanted === songId) {
    dropKonoSongOffer();
  }
};

export const snoozeKonoSong = async (): Promise<void> => {
  dropKonoSongOffer();
  amplitude.track('kono_song_snooze');
  await AsyncStorage.setItem(SNOOZE, kstDay(new Date()));
};

export const acceptKonoSong = async ({
  songId,
  kono,
  agreed,
}: KonoSongOffer): Promise<void> => {
  dropKonoSongOffer(); // 토스트가 창에 가리지 않게 먼저 닫는다
  try {
    if (!agreed) {
      await putLocationConsent(true);
    }
    await floatKonoSong(kono.konoId, songId, true);
    amplitude.track('kono_song_float', {first: !agreed});
    queryClient.invalidateQueries({queryKey: ['konoSongs']});
    queryClient.invalidateQueries({queryKey: ['locationConsent']});
    showToast(t('코노 지도에 띄웠어요. 7일 뒤에 사라져요'));
  } catch {
    showToast(t('잠시 후 다시 시도해 주세요'));
  }
};
