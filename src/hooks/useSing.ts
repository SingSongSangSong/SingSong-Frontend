import {useEffect, useRef, useState} from 'react';
import queryClient from '../api/queryClient';
import {deleteSing, postSing} from '../api/explore-api';
import {cancelKonoSong, offerKonoSong} from '../utils/konoSong';
import {showToast} from '../utils/toast';
import {requireLogin} from '../utils/requireLogin';
import {t} from '../i18n';

// 불렀어요: 먼저 바꾸고 서버에 보낸다. 실패하면 되돌린다.
const useSing = (songId: number, initial: boolean) => {
  const [sung, setSung] = useState(initial);
  const busy = useRef(false); // 보내는 중 탭은 무시: POST와 DELETE가 동시에 가지 않게
  useEffect(() => setSung(initial), [initial]); // 곡 정보가 늦게 도착해도 맞춘다

  const toggle = async () => {
    if (busy.current) {
      return;
    }
    busy.current = true;
    const next = !sung;
    try {
      if (next && !(await requireLogin('sing'))) {
        return;
      }
      setSung(next);
      await (next ? postSing(songId) : deleteSing(songId));
      if (next) {
        offerKonoSong(songId); // 위치를 재느라 걸리니 기다리지 않는다
      } else {
        cancelKonoSong(songId);
      }
      // 취소하면 서버가 지도에 띄운 것도 내린다
      ['explore', 'sungSongs', 'konoSongs'].forEach(k =>
        queryClient.invalidateQueries({queryKey: [k]}),
      );
    } catch {
      setSung(!next);
      showToast(t('잠시 후 다시 시도해 주세요'));
    } finally {
      busy.current = false;
    }
  };

  return {sung, toggle};
};

export default useSing;
