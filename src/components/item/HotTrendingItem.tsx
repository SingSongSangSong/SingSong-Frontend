import React from 'react';
import {SongRow} from './SongRow';

type HotTrendingItemProps = {
  songId: number;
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
  songId,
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
    songId={songId}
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
