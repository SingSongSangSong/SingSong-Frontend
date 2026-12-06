import React from 'react';
import {SongRow} from './SongRow';

type HotTrendingItemProps = {
  artistName: string;
  isMr: boolean;
  isNew: boolean;
  ranking: number;
  songName: string;
  songNumber: number;
  isLive: boolean;
  album: string;
  melonLink: string;
  disabled?: boolean;
  onPress?: () => void;
};

const HotTrendingItem = ({
  artistName,
  isMr,
  isNew,
  ranking,
  songName,
  songNumber,
  isLive,
  album,
  melonLink,
  disabled = true,
  onPress,
}: HotTrendingItemProps) => (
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
