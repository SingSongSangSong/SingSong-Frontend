import React, {useEffect, useState} from 'react';
import {View} from 'react-native';
import tw from 'twrnc';
import {useQuery} from '@tanstack/react-query';
import {SectionHeader} from './SectionHeader';
import {Song} from '../../types';
import {RecentKeepSongCardList} from '..';
import {getRecentComment} from '../../api/comment-api';

interface RecentCommentSongModuleProps {
  onPressRecentCommentSong: (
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
  refreshing: boolean;
}

const RecentCommentSongModule = ({
  onPressRecentCommentSong,
  refreshing,
}: RecentCommentSongModuleProps) => {
  const [recentCommentSongsLst, setRecentCommentSongsLst] = useState<Song[]>();
  const {
    data: tempRecentCommentSongs,
    error: recentCommentSongsError,
    isFetching: isFetchingRecentCommentSongs,
    refetch,
  } = useQuery({
    queryKey: ['recentCommentSongs'],
    queryFn: () => getRecentComment(10),
    staleTime: 3600000,
    select: data => data.data,
  });

  useEffect(() => {
    if (refreshing) {
      refetch();
    }
  }, [refreshing, refetch]);

  useEffect(() => {
    if (tempRecentCommentSongs && !isFetchingRecentCommentSongs) {
      setRecentCommentSongsLst(tempRecentCommentSongs);
    }
  }, [tempRecentCommentSongs]);

  return (
    <View>
      {recentCommentSongsLst ? (
        <View style={tw`w-full mb-15 pb-2`}>
          <View key="newSong" style={tw`w-full`}>
            <View style={tw`pt-6`}>
              <SectionHeader title="최근 댓글이 달린 노래" />
            </View>
            <RecentKeepSongCardList
              data={recentCommentSongsLst}
              onSongPress={onPressRecentCommentSong}
            />
          </View>
        </View>
      ) : (
        <View />
      )}
    </View>
  );
};

export {RecentCommentSongModule};
