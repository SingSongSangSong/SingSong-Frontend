import {useEffect, useRef, useState} from 'react';
import queryClient from '../api/queryClient';
import {deleteUnknown, postUnknown} from '../api/unknown-api';
import {showToast} from '../utils/toast';
import useGuestLogin from './useGuestLogin';
import {t} from '../i18n';

// 몰라요: useSing처럼 먼저 바꾸고 서버에 보낸다. 게스트는 로그인하고 이어서 한다.
const useUnknown = (songId: number, initial: boolean) => {
  const [unknown, setUnknown] = useState(initial);
  const busy = useRef(false);
  const {isGuest, goLogin} = useGuestLogin('unknown');
  useEffect(() => setUnknown(initial), [initial]);

  const toggle = async () => {
    if (isGuest && !(await goLogin())) {
      return;
    }
    if (busy.current) {
      return;
    }
    busy.current = true;
    const next = !unknown;
    setUnknown(next);
    try {
      await (next ? postUnknown(songId) : deleteUnknown(songId));
      ['explore', 'keepListRecommend', 'unknownSongs', 'pick', 'singNow'].forEach(
        k => queryClient.invalidateQueries({queryKey: [k]}),
      );
    } catch {
      setUnknown(!next);
      showToast(t('잠시 후 다시 시도해 주세요'));
    } finally {
      busy.current = false;
    }
  };

  return {unknown, toggle};
};

export default useUnknown;
