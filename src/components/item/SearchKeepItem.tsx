import React, {useEffect, useState} from 'react';
import {TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {SongRow} from './SongRow';
import {designatedColor} from '../../constants';
import CheckCircleIcon from '../../assets/svg/checkCircle.svg';
import PlusCircleIcon from '../../assets/svg/plusCircle.svg';
import usePostSongStore from '../../store/usePostSongStore';
import {Song} from '../../types';
import {logTrack, showToast} from '../../utils';
import {t} from '../../i18n';

interface SearchKeepItemProps {
  song: Song;
  songId: number;
  songNumber: number;
  songName: string;
  singerName: string;
  album: string;
  melonLink: string;
  isMr: boolean;
  isLive: boolean;
  // onSongAddPress: () => void;
}

const SearchKeepItem = ({
  song,
  songId,
  songNumber,
  songName,
  singerName,
  album = '',
  melonLink,
  isMr = false,
  isLive = false,
}: // onSongAddPress,
SearchKeepItemProps) => {
  const [isPressed, setIsPressed] = useState(false);
  const postSong = usePostSongStore(state => state.postSong);
  const addPostSong = usePostSongStore(state => state.addPostSong);
  const removePostSong = usePostSongStore(state => state.removePostSong);

  const _handleOnPressKeepAdd = () => {
    // console.log('KeepAdd');
    logTrack('post_song_keep_add_button_click');
    addPostSong(song);
  };

  const _handleOnPressKeepRemove = () => {
    // console.log('KeepRemove');
    logTrack('post_song_keep_remove_button_click');
    removePostSong(songId);
  };

  const handleOnPressKeep = () => {
    if (isPressed) {
      setIsPressed(!isPressed);
      _handleOnPressKeepRemove();
    } else {
      if (postSong.length >= 10) {
        showToast(t('곡은 최대 10곡까지 추가할 수 있어요.'));
        return;
      }
      setIsPressed(!isPressed);
      _handleOnPressKeepAdd();
    }

    // onSongAddPress();
  };
  useEffect(() => {
    const isSongInPost = postSong.some(song => song.songId === songId);
    setIsPressed(isSongInPost);
  }, [postSong, songId]);

  return (
    <SongRow
      songId={songId}
      songNumber={songNumber}
      songName={songName}
      singerName={singerName}
      album={album}
      isMr={isMr}
      isLive={isLive}
      trailing={
        <TouchableOpacity style={tw`p-2`} onPress={handleOnPressKeep}>
          {isPressed ? (
            <CheckCircleIcon
              color={designatedColor.ACCENT}
              width={30}
              height={30}
            />
          ) : (
            <PlusCircleIcon
              color={designatedColor.TEXT_MUTED}
              width={30}
              height={30}
            />
          )}
        </TouchableOpacity>
      }
    />
  );
};

export {SearchKeepItem};
