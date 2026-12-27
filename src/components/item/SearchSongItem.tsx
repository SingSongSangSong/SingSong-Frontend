import React, {useState, useCallback} from 'react';
import {TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import KeepIcon from '../../assets/svg/keepIcon.svg';
import KeepFilledIcon from '../../assets/svg/keepFilledIcon.svg';
import {useFocusEffect} from '@react-navigation/native';
import {SongRow} from './SongRow';

interface SearchSongItemProps {
  songId: number;
  songNumber: number;
  songName: string;
  singerName: string;
  album: string | undefined;
  isKeep: boolean | undefined;
  isMr?: boolean;
  isLive?: boolean;
  isShowKeepIcon: boolean;
  melonLink?: string;
  onSongPress: () => void;
  onKeepAddPress?: () => void | undefined;
  onKeepRemovePress?: () => void | undefined;
}

const SearchSongItem = ({
  songId,
  songNumber,
  songName,
  singerName,
  album = '',
  isKeep = true,
  isShowKeepIcon,
  isMr = false,
  isLive = false,
  onSongPress,
  onKeepAddPress = () => {},
  onKeepRemovePress = () => {},
}: SearchSongItemProps) => {
  const [isKeepPressed, setIsKeepPressed] = useState(isKeep);
  const [isPressed, setIsPressed] = useState(false);

  // 포커스가 돌아올 때마다 isPressed 초기화
  useFocusEffect(
    useCallback(() => {
      setIsPressed(false);
    }, []),
  );

  const handleOnKeepPress = () => {
    if (isKeepPressed) {
      onKeepRemovePress();
      setIsKeepPressed(!isKeepPressed);
    } else {
      onKeepAddPress();
      setIsKeepPressed(!isKeepPressed);
    }
  };

  const handleOnPress = () => {
    if (!isPressed) {
      setIsPressed(true);
      onSongPress();
    }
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
      numberFrom="search"
      onPress={handleOnPress}
      trailing={
        isShowKeepIcon ? (
          <TouchableOpacity
            testID="keep-button"
            onPress={handleOnKeepPress}
            activeOpacity={0.8}
            style={tw`p-2`}>
            {isKeepPressed ? (
              <KeepFilledIcon
                color={designatedColor.ACCENT}
                width={16}
                height={16}
              />
            ) : (
              <KeepIcon width={16} height={16} />
            )}
          </TouchableOpacity>
        ) : undefined
      }
    />
  );
};

export {SearchSongItem};
