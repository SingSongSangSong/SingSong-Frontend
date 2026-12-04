import {logButtonClick, logTrack} from '../utils';
import {PlaygroundStackParamList} from '../types';
import {StackNavigationProp} from '@react-navigation/stack';
import {playgroundStackNavigations} from '../constants';
import {Keyboard} from 'react-native';
import usePostSongStore from '../store/usePostSongStore';
import {useShallow} from 'zustand/react/shallow';

type UsePostSongAdditionProps = {
  navigation: StackNavigationProp<
    PlaygroundStackParamList,
    typeof playgroundStackNavigations.PLAYGROUND_POST_SONG_ADDITION
  >;
};

const usePostSongAddition = ({navigation}: UsePostSongAdditionProps) => {
  const setPostSong = usePostSongStore(state => state.setPostSong);
  const postSongIds = usePostSongStore(
    // zustand 5: 매번 새 배열을 돌려주는 selector는 무한 렌더가 된다.
    useShallow(state => state.postSong.map(song => song.songId)),
  );

  const handleOnPressComplete = () => {
    try {
      Keyboard.dismiss();
      logTrack('post_write_song_complete_button_click');
      navigation.goBack();
    } catch (error) {
      console.log('Error occurred:', error);
    }
  };

  const handleOnPressCancel = () => {
    logButtonClick('post_write_song_cancel_button_click');
    setPostSong([]); // reset하기
    navigation.goBack();
  };

  return {
    postSongIds,
    handleOnPressComplete,
    handleOnPressCancel,
  };
};

export default usePostSongAddition;
