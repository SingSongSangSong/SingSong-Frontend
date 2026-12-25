import React, {useEffect, useState} from 'react';
import {TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {SongRow} from './SongRow';
import {designatedColor} from '../../constants';
import {Song} from '../../types';
import CheckCircleIcon from '../../assets/svg/checkCircle.svg';
import PlusCircleIcon from '../../assets/svg/plusCircle.svg';
import {logTrack} from '../../utils';
import useKeepAdditionSongStore from '../../store/useKeepAdditionSongStore';

interface KeepAdditionSongItemProps {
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

const KeepAdditionSongItem = ({
  song,
  songId,
  songNumber,
  songName,
  singerName,
  album = '',
  melonLink,
  isMr = false,
  isLive = false,
}: KeepAdditionSongItemProps) => {
  const [isPressed, setIsPressed] = useState(false);
  const keepAdditionSong = useKeepAdditionSongStore(
    state => state.keepAdditionSong,
  );
  const addKeepAdditionSong = useKeepAdditionSongStore(
    state => state.addKeepAdditionSong,
  );
  const removeKeepAdditionSong = useKeepAdditionSongStore(
    state => state.removeKeepAdditionSong,
  );

  const _handleOnPressSearchSongAdd = () => {
    // console.log('SearchSongAdd');
    logTrack('keep_addition_song_search_add_button_click');
    addKeepAdditionSong(song);
    // console.log('addKeepAdditionSong:', song);
  };

  const _handleOnPressSearchSongRemove = () => {
    // console.log('SearchSongRemove');
    logTrack('post_song_search_remove_button_click');
    removeKeepAdditionSong(songId);
    // console.log('removeKeepAdditionSong:', songId);
  };

  const handleOnPressSearchSong = () => {
    if (isPressed) {
      setIsPressed(!isPressed);
      _handleOnPressSearchSongRemove();
    } else {
      // if (keepAdditionSong.length >= 10) {
      //   showToast('노래는 최대 10곡까지만 추가할 수 있어요.');
      //   return;
      // }
      setIsPressed(!isPressed);
      _handleOnPressSearchSongAdd();
    }
  };

  useEffect(() => {
    const isSongInPost = keepAdditionSong.some(song => song.songId === songId);
    setIsPressed(isSongInPost);
  }, [keepAdditionSong, songId]);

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

export {KeepAdditionSongItem};
