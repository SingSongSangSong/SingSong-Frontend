import React from 'react';
import {FlatList, View} from 'react-native';
import {SongItem} from '..';
import type {KeepResult} from '../../hooks/useKeepHeart';
import {Song} from '../../types';

interface SongsListProps {
  songlistData: Song[];
  isShowKeepIcon: boolean;
  onSongPress: (
    songId: number,
    songNumber: number,
    songName: string,
    singerName: string,
    album: string,
    melonLink: string,
    isMr: boolean,
    isLive: boolean,
    lyricsVideoId: string,
  ) => void;
  onKeepAddPress?: (songId: number) => KeepResult;
  onKeepRemovePress?: (songId: number) => KeepResult;
  listHeader?: React.ComponentType<any> | React.ReactElement;
  listFooter?: React.ComponentType<any> | React.ReactElement;
  isShowInfo?: boolean;
  isShowReasons?: boolean;
}

const SongsList = ({
  songlistData,
  isShowKeepIcon = false,
  onSongPress,
  onKeepAddPress,
  onKeepRemovePress,
  listHeader,
  listFooter,
  isShowInfo = true,
  isShowReasons = false,
}: SongsListProps) => {
  // console.log('SongsList:', songlistData);
  const renderItem = ({item}: {item: Song}) => (
    <View>
      <SongItem
        songId={item.songId}
        songNumber={item.songNumber}
        songName={item.songName}
        singerName={item.singerName}
        album={item.album}
        isKeep={item.isKeep}
        isShowKeepIcon={isShowKeepIcon}
        isMr={item.isMr}
        isLive={item.isLive}
        keepCount={item.keepCount}
        commentCount={item.commentCount}
        onSongPress={() =>
          onSongPress(
            item.songId,
            item.songNumber,
            item.songName,
            item.singerName,
            item.album,
            item.melonLink || '',
            item.isMr,
            item.isLive || false,
            item.lyricsVideoId || '',
          )
        }
        onKeepAddPress={
          onKeepAddPress && (() => onKeepAddPress(item.songId))
        }
        onKeepRemovePress={
          onKeepRemovePress && (() => onKeepRemovePress(item.songId))
        }
        isShowInfo={isShowInfo}
        reasons={isShowReasons ? item.reasons : undefined}
      />
    </View>
  );

  return (
    <FlatList
      data={songlistData}
      renderItem={renderItem}
      ListHeaderComponent={listHeader}
      ListFooterComponent={listFooter}
    />
  );
};

export {SongsList};
