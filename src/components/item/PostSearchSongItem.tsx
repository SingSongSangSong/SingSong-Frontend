import React, {useEffect, useState} from 'react';
import {TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {SongRow} from './SongRow';
import {designatedColor} from '../../constants';
import {Song} from '../../types';
import CheckCircleIcon from '../../assets/svg/checkCircle.svg';
import PlusCircleIcon from '../../assets/svg/plusCircle.svg';
import usePostSongStore from '../../store/usePostSongStore';
import {logTrack, showToast} from '../../utils';
import {t} from '../../i18n';

interface PostSearchSongItemProps {
  song: Song;
  songId: number;
  songNumber: number;
  songName: string;
  singerName: string;
  album: string | undefined;
  isKeep: boolean | undefined;
  isMr: boolean;
  isLive: boolean;
  melonLink?: string;
}

const PostSearchSongItem = ({
  song,
  songId,
  songNumber,
  songName,
  singerName,
  album = '',
  melonLink,
  isMr = false,
  isLive = false,
}: PostSearchSongItemProps) => {
  const [isPressed, setIsPressed] = useState(false);
  const postSong = usePostSongStore(state => state.postSong);
  const addPostSong = usePostSongStore(state => state.addPostSong);
  const removePostSong = usePostSongStore(state => state.removePostSong);

  const _handleOnPressSearchSongAdd = () => {
    // console.log('SearchSongAdd');
    logTrack('post_song_search_add_button_click');
    addPostSong(song);
  };

  const _handleOnPressSearchSongRemove = () => {
    // console.log('SearchSongRemove');
    logTrack('post_song_search_remove_button_click');
    removePostSong(songId);
  };

  const handleOnPressSearchSong = () => {
    if (isPressed) {
      setIsPressed(!isPressed);
      _handleOnPressSearchSongRemove();
    } else {
      if (postSong.length >= 10) {
        showToast(t('노래는 최대 10곡까지만 추가할 수 있어요.'));
        return;
      }
      setIsPressed(!isPressed);
      _handleOnPressSearchSongAdd();
    }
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
        <TouchableOpacity style={tw`p-2`} onPress={handleOnPressSearchSong}>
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

export {PostSearchSongItem};
