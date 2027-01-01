import {useEffect} from 'react';

import useMemberStore from '../store/useMemberStore';
import {useQueryClient} from '@tanstack/react-query';
import {ACCESS_TOKEN, REFRESH_TOKEN} from '../constants';
import TokenStore from '../store/TokenStore';
// import {useQuery} from '@tanstack/react-query';
import {isEmptyObject, showToast} from '../utils';
import {clearReminders, flushConsent} from '../utils/reminder';
import useKeepV2Store from '../store/useKeepV2Store';
import useKeepListsStore from '../store/useKeepListsStore';
import useRoomStore from '../store/useRoomStore';
import {
  getMember,
  postMemberLogout,
  postMemberWithdraw,
} from '../api/member-api';
import {t} from '../i18n';
// import messaging from '@react-native-firebase/messaging';
// import NotificationStore from '../store/NotificationStore';

const useSetting = () => {
  const queryClient = useQueryClient();
  const {removeSecureValue} = TokenStore();
  const memberInfo = useMemberStore(state => state.memberInfo);
  const setMemberInfo = useMemberStore(state => state.setMemberInfo);
  const provider = useMemberStore(state => state.provider);
  const clearMemberInfo = useMemberStore(state => state.clearMemberInfo);
  const clearProvider = useMemberStore(state => state.clearProvider);
  const resetKeepList = useKeepV2Store(state => state.resetKeepList);
  const setIsInitalized = useKeepV2Store(state => state.setIsInitialized);
  // const getNotificationStatus = NotificationStore().getNotificationStatus;

  // const {
  //   data: tempMemberInfo,
  //   error: memberInfoError,
  //   isFetching: isFetchingMemberInfo,
  // } = useQuery({
  //   queryKey: ['member'],
  //   queryFn: getMember,
  //   staleTime: 3600000,
  //   select: data => data.data,
  // });

  useEffect(() => {
    if (isEmptyObject(memberInfo)) {
      initMemberInfo();
    }
  }, []);

  const initMemberInfo = async () => {
    try {
      const result = await getMember();
      setMemberInfo(result.data);
    } catch (err) {
      console.error('Get Member Failed', err);
    }
  };

  const clearLocalSession = () => {
    clearMemberInfo();
    clearProvider();
    resetKeepList();
    useKeepListsStore.getState().reset();
    useRoomStore.setState({last: null});
    queryClient.clear();
    clearReminders().catch(e => console.warn('알림 동의 지우기 실패:', e));
  };

  // Always ends logged out locally: a server failure must not trap the user in.
  const handleKakaoLogout = async () => {
    await flushConsent(); // 토큰이 있을 때 보낸다
    try {
      await postMemberLogout();
    } catch (err) {
      console.error('Logout Failed', err);
      await removeSecureValue(ACCESS_TOKEN);
      await removeSecureValue(REFRESH_TOKEN);
    }
    clearLocalSession();
    showToast(t('로그아웃 되었습니다.'));
  };

  // Returns false (and changes nothing) when the server request fails.
  const handleWithdraw = async (): Promise<boolean> => {
    try {
      await postMemberWithdraw();
    } catch (err) {
      console.error('Withdraw Failed', err);
      showToast(t('탈퇴에 실패했습니다. 잠시 후 다시 시도해 주세요.'));
      return false;
    }
    clearLocalSession();
    showToast(t('탈퇴했어요. 그동안 고마웠어요!'));
    return true;
  };

  return {
    memberInfo,
    provider,
    handleKakaoLogout,
    handleWithdraw,
    clearMemberInfo,
    clearProvider,
    resetKeepList,
    setIsInitalized,
  };
};

export default useSetting;
