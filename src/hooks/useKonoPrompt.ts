import {useEffect, useRef, useState} from 'react';
import {AppState} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {getMyKonoRating} from '../api/kono-api';
import GuestStore from '../store/GuestStore';
import {KonoPin} from '../types';
import {KONO_PROMPT_M} from '../utils/konoGeo';
import {promptKey} from '../utils/konoPrompt';
import {findNearKono} from '../utils/nearKono';

// 앱이 앞으로 올 때마다: 회원이고 위치 권한이 이미 있을 때만 위치를 한 번 재고,
// 50m 안 코노를 그날 처음이고 내가 평가한 적 없으면 돌려준다. 권한은 여기서 묻지 않는다.
const useKonoPrompt = () => {
  const [kono, setKono] = useState<KonoPin | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    const run = async () => {
      if (busy.current) {
        return;
      }
      busy.current = true;
      try {
        if (await GuestStore().getGuestState()) {
          return;
        }
        const near = await findNearKono(KONO_PROMPT_M);
        if (!near) {
          return;
        }
        const key = promptKey(near.konoId, new Date());
        if (await AsyncStorage.getItem(key)) {
          return;
        }
        if (await getMyKonoRating(near.konoId)) {
          return; // 이미 평가한 곳은 다시 묻지 않는다(사용자 결정)
        }
        await AsyncStorage.setItem(key, '1'); // 답하든 X든 그날은 다시 안 묻는다
        setKono(near);
      } catch {
        // 위치·목록 실패는 조용히 넘긴다: 다음 복귀 때 다시 본다
      } finally {
        busy.current = false;
      }
    };
    run();
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') {
        run();
      }
    });
    return () => sub.remove();
  }, []);

  return {
    kono,
    dismiss: () => setKono(null),
  };
};

export default useKonoPrompt;
