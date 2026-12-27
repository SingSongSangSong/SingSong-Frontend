import {create} from 'zustand';
import type {KonoPin} from '../types';

export type KonoSongOffer = {
  songId: number;
  kono: Pick<KonoPin, 'konoId' | 'name'>;
  agreed: boolean; // 위치정보 이용에 이미 동의했는지
};

// 코노에서 "불렀어요"를 누른 뒤 지도에 띄울지 묻는 창. null이면 닫힘
const useKonoSongStore = create<{offer: KonoSongOffer | null}>(() => ({
  offer: null,
}));

export default useKonoSongStore;
