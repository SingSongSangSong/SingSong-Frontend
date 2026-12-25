import React, {useCallback, useState} from 'react';
import {TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import KeepFilledIcon from '../../assets/svg/keepFilledIcon.svg';
import KeepIcon from '../../assets/svg/keepIcon.svg';
import {SongRow} from './SongRow';
import {useFocusEffect} from '@react-navigation/native';
import {t} from '../../i18n';

interface SongItemProps {
  songId: number;
  songNumber: number;
  songName: string;
  singerName: string;
  album: string | undefined;
  isKeep: boolean | undefined;
  isShowKeepIcon: boolean;
  isMr?: boolean;
  isLive?: boolean;
  keepCount?: number;
  commentCount?: number;
  isShowInfo?: boolean;
  onSongPress: () => void;
  onKeepAddPress?: () => void | undefined;
  onKeepRemovePress?: () => void | undefined;
  melonLink?: string;
  isRecentlyUpdated?: boolean;
  reasons?: string[];
}

const SongItem = ({
  songId,
  songNumber,
  songName,
  singerName,
  album = '',
  isKeep = true,
  isShowKeepIcon,
  isMr = false,
  isLive = false,
  keepCount = 0,
  commentCount = 0,
  isShowInfo = true,
  onSongPress,
  onKeepAddPress = () => {},
  onKeepRemovePress = () => {},
  isRecentlyUpdated = false,
  reasons,
}: SongItemProps) => {
  const [isKeepPressed, setIsKeepPressed] = useState(isKeep);
  const [isPressed, setIsPressed] = useState(false);
  const [keepCounts, setKeepCounts] = useState<number>(keepCount);

  useFocusEffect(
    useCallback(() => {
      setIsPressed(false);
    }, []),
  );

  const handleOnKeepPress = () => {
    if (isKeepPressed) {
      onKeepRemovePress();
      setIsKeepPressed(!isKeepPressed);
      setKeepCounts(keepCounts - 1);
    } else {
      onKeepAddPress();
      setIsKeepPressed(!isKeepPressed);
      setKeepCounts(keepCounts + 1);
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
      isNew={isRecentlyUpdated}
      info={
        isShowInfo
          ? t('★ {kept} · 댓글 {n}', {kept: keepCounts, n: commentCount})
          : undefined
      }
      reasons={reasons}
      onPress={handleOnPress}
      trailing={
        isShowKeepIcon ? (
          <TouchableOpacity
            testID="keep-button"
            onPress={handleOnKeepPress}
            activeOpacity={0.8}
            style={tw`pl-2`}>
            {isKeepPressed ? (
              <KeepFilledIcon
                color={designatedColor.ACCENT}
                width={20}
                height={20}
              />
            ) : (
              <KeepIcon width={20} height={20} />
            )}
          </TouchableOpacity>
        ) : undefined
      }
    />
  );
};

export {SongItem};
