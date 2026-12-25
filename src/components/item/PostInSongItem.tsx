import React, {useState} from 'react';
import {TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {SongRow} from './SongRow';
import {designatedColor} from '../../constants';
import CheckCircleIcon from '../../assets/svg/checkCircle.svg';
import usePostSongStore from '../../store/usePostSongStore';
import {Song} from '../../types';

interface PostInSongItemProps {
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

const PostInSongItem = ({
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
PostInSongItemProps) => {
  const removePostSong = usePostSongStore(state => state.removePostSong);

  const _handleOnPressKeepRemove = () => {
    // console.log('KeepRemove');
    removePostSong(songId);
  };

  const handleOnPressRemove = () => {
    _handleOnPressKeepRemove();
  };
  // console.log('song', song);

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
        <TouchableOpacity style={tw`p-2`} onPress={handleOnPressRemove}>
          <CheckCircleIcon
            color={designatedColor.ACCENT}
            width={30}
            height={30}
          />
        </TouchableOpacity>
      }
    />
  );
};

export {PostInSongItem};
