import React, {RefObject} from 'react';
import {View} from 'react-native';
import {SongRow} from './SongRow';

type HotTrendingItemProps = {
  artistName: string;
  isMr: boolean;
  isNew: boolean;
  ranking: number;
  rankingChange: number;
  songName: string;
  songNumber: number;
  isLive: boolean;
  album: string;
  melonLink: string;
  disabled?: boolean;
  onPress?: () => void;
  isScrollingHome: RefObject<React.ComponentRef<typeof View> | null>;
};

const HotTrendingItem = ({
  artistName,
  isMr,
  isNew,
  ranking,
  rankingChange,
  songName,
  songNumber,
  isLive,
  album,
  melonLink,
  disabled = true,
  onPress,
  isScrollingHome,
}: HotTrendingItemProps) => (
  // rankingChange·isScrollingHome은 호출부 정리 전까지 받기만 한다.
  <SongRow
    rank={ranking}
    isNew={isNew}
    isMr={isMr}
    isLive={isLive}
    songNumber={songNumber}
    songName={songName}
    singerName={artistName}
    album={album}
    onPress={disabled ? undefined : onPress}
  />
);

export {HotTrendingItem};
