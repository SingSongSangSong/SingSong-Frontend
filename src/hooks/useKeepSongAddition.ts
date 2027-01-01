import {logButtonClick, logTrack} from '../utils';
import {KeepStackParamList} from '../types';
import {StackNavigationProp} from '@react-navigation/stack';
import {keepStackNavigations} from '../constants';
import {Keyboard} from 'react-native';
import useKeepAdditionSongStore from '../store/useKeepAdditionSongStore';
import {useMutation} from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import useKeepListsStore from '../store/useKeepListsStore';
import {addKeepListSongs} from '../api/keepList-api';
import queryClient from '../api/queryClient';
import GuestStore from '../store/GuestStore';
import {addFirstSongs, refreshKeepStore} from '../utils/keepActions';
import {onKeepChanged} from '../utils/reminder';
import {useShallow} from 'zustand/react/shallow';
import {t} from '../i18n';

type UseKeepSongAdditionProps = {
  navigation: StackNavigationProp<
    KeepStackParamList,
    typeof keepStackNavigations.KEEP_SONG_ADDITION
  >;
};

const useKeepSongAddition = ({navigation}: UseKeepSongAdditionProps) => {
  const setKeepAdditionSong = useKeepAdditionSongStore(
    state => state.setKeepAdditionSong,
  );
  const keepAdditionSongIds = useKeepAdditionSongStore(
    // zustand 5: 매번 새 배열을 돌려주는 selector는 무한 렌더가 된다.
    useShallow(state => state.keepAdditionSong.map(song => song.songId)),
  );

  const {mutateAsync: mutatePostKeep} = useMutation({
    // 로그인 창을 닫으면 false
    mutationFn: async (songIds: number[]) => {
      if (await GuestStore().getGuestState()) {
        // 로그인하면 고른 보관함은 내 것이 아니다: 회원의 기본 보관함에 담는다
        return addFirstSongs(songIds);
      }
      const selectedId = useKeepListsStore.getState().selectedId;
      if (selectedId === null) {
        throw new Error('no keep list selected');
      }
      await addKeepListSongs(selectedId, songIds);
      return true;
    },

    onError: () => {
      Toast.show({
        type: 'selectedToast',
        text1: t('에러가 발생하였습니다. 잠시 후 다시 시도해주세요.'),
        position: 'bottom',
        visibilityTime: 2000,
      });
    },
    onSuccess: added => {
      if (!added) {
        return;
      }
      onKeepChanged(true);
      refreshKeepStore().catch(error => {
        console.error('Error updating keep list:', error);
      });
      queryClient.invalidateQueries({queryKey: ['keepLists']}); // 곡 수
      queryClient.invalidateQueries({
        queryKey: ['keepListRecommend'],
      });
      Toast.show({
        type: 'selectedToast',
        text1: t('보관함에 추가되었습니다.'),
        position: 'bottom',
        visibilityTime: 2000,
      });
      setKeepAdditionSong([]);
      navigation.goBack();
    },
  });

  const handleOnPressComplete = () => {
    try {
      Keyboard.dismiss();
      logTrack('keep_addition_song_complete_button_click');
      mutatePostKeep(keepAdditionSongIds);
    } catch (error) {
      console.log('Error occurred:', error);
    }
  };

  const handleOnPressCancel = () => {
    logButtonClick('keep_addition_song_cancel_button_click');
    setKeepAdditionSong([]); // reset하기
    navigation.goBack();
  };

  return {
    keepAdditionSongIds,
    handleOnPressComplete,
    handleOnPressCancel,
  };
};

export default useKeepSongAddition;
