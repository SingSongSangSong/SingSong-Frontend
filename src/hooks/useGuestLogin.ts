import {useEffect, useState} from 'react';
import GuestStore from '../store/GuestStore';
import useSessionStore from '../store/useSessionStore';
import {LoginWhere, requireLogin} from '../utils/requireLogin';

// 게스트 여부(읽기 전 null)와, 로그인 창을 여는 동작(로그인하면 true).
const useGuestLogin = (where: LoginWhere) => {
  const [isGuest, setIsGuest] = useState<boolean | null>(null);
  const {getGuestState} = GuestStore();

  useEffect(() => {
    getGuestState().then(v => setIsGuest(Boolean(v)));
    return useSessionStore.subscribe(s => setIsGuest(s.isGuest));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 처음 한 번 읽고 그 뒤는 구독

  return {isGuest, goLogin: () => requireLogin(where)};
};

export default useGuestLogin;
