import React, {useEffect, useState} from 'react';
import {View} from 'react-native';
import tw from 'twrnc';
import {CircleButton} from '..';
import {SongRow} from './SongRow';

interface SonglistEditItemProps {
  songId: number;
  songNumber: number;
  songName: string;
  singerName: string;
  album: string | undefined;
  melonLink?: string;
  onPressIn: (songNumber: number) => void;
  onPressOut: (songNumber: number) => void;
  isAllSelected: boolean;
  isAllDeleted: boolean;
  isMr?: boolean;
  isLive?: boolean;
}

const SonglistEditItem = ({
  songId,
  songNumber,
  songName,
  singerName,
  album = '',
  onPressIn,
  onPressOut,
  isAllSelected,
  isAllDeleted,
  melonLink,
  isMr = false,
  isLive = false,
}: SonglistEditItemProps) => {
  const [isSelected, setIsSelected] = useState(false);

  useEffect(() => {
    if (isAllSelected) {
      setIsSelected(true);
    }
    if (isAllDeleted) {
      setIsSelected(false);
    }
  }, [isAllSelected, isAllDeleted]);

  const handleOnPress = () => {
    if (!isSelected) {
      setIsSelected(true);
      onPressIn(songId);
    } else {
      setIsSelected(false);
      onPressOut(songId);
    }
  };

  const handleOnPressIn = () => {
    setIsSelected(true);
    onPressIn(songId);
  };

  const handleOnPressOut = () => {
    setIsSelected(false);
    onPressOut(songId);
  };

  return (
    <SongRow
      songId={songId}
      songNumber={songNumber}
      songName={songName}
      singerName={singerName}
      album={album}
      isMr={isMr}
      isLive={isLive}
      onPress={() => handleOnPress()}
      trailing={
        <View style={tw`ml-3 justify-center items-center`}>
          <CircleButton
            onPressIn={() => handleOnPressIn()}
            onPressOut={() => handleOnPressOut()}
            isSelected={isSelected}
            isDeleted={!isSelected}
          />
        </View>
      }
    />
  );
};

export {SonglistEditItem};
