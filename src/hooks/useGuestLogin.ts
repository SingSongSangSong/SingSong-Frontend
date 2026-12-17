import {useEffect, useState} from 'react';
import {ACCESS_TOKEN, REFRESH_TOKEN} from '../constants';
import {navigateToLogin} from '../navigations/rootNavigation';
import GuestStore from '../store/GuestStore';
import TokenStore from '../store/TokenStore';
import useKeepV2Store from '../store/useKeepV2Store';
import useKeepListsStore from '../store/useKeepListsStore';
import useMemberStore from '../store/useMemberStore';

// 게스트 여부(읽기 전 null)와, 게스트를 로그인 화면으로 보내는 동작.
const useGuestLogin = () => {
  const [isGuest, setIsGuest] = useState<boolean | null>(null);
  const {getGuestState, setGuestState} = GuestStore();
  const {removeSecureValue} = TokenStore();
  const clearMemberInfo = useMemberStore(state => state.clearMemberInfo);
  const clearProvider = useMemberStore(state => state.clearProvider);
  const resetKeepList = useKeepV2Store(state => state.resetKeepList);

  useEffect(() => {
    getGuestState().then(v => setIsGuest(Boolean(v)));
  }, []);

  const goLogin = async () => {
    removeSecureValue(ACCESS_TOKEN);
    removeSecureValue(REFRESH_TOKEN);
    clearMemberInfo();
    clearProvider();
    resetKeepList();
    useKeepListsStore.getState().reset();
    await setGuestState(false);
    navigateToLogin();
  };

  return {isGuest, goLogin};
};

export default useGuestLogin;
