import React from 'react';
import {SongRow} from './SongRow';

interface KeepSongV2ItemProps {
  songId: number;
  songNumber: number;
  songName: string;
  singerName: string;
  album: string;
  melonLink: string;
  isMr: boolean;
  isLive: boolean;
  onSongPress: () => void;
}

const KeepSongV2Item = ({
  songId,
  songNumber,
  songName,
  singerName,
  album,
  isMr,
  isLive,
  onSongPress,
}: KeepSongV2ItemProps) => (
  <SongRow
    songId={songId}
    songNumber={songNumber}
    songName={songName}
    singerName={singerName}
    album={album}
    isMr={isMr}
    isLive={isLive}
    numberFrom="keep"
    onPress={onSongPress}
  />
);

export {KeepSongV2Item};
