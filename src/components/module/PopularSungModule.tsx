import React, {useEffect} from 'react';
import {FlatList, View} from 'react-native';
import tw from 'twrnc';
import {useQuery} from '@tanstack/react-query';
import {SectionHeader} from './SectionHeader';
import {SingNowCard} from '../card/SingNowCard';
import {getPopularSung} from '../../api/song-api';
import {t} from '../../i18n';

interface PopularSungModuleProps {
  onPressSongButton: (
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

// 다른 회원들이 최근 부르고 담은 곡. 서버가 기준 미달이면 빈 목록을 주고, 그때는 아예 안 그린다.
const PopularSungModule = ({
  onPressSongButton,
  refreshing,
}: PopularSungModuleProps) => {
  const {data, refetch} = useQuery({
    queryKey: ['popularSung'],
    queryFn: getPopularSung,
    staleTime: 600000,
    retry: false, // an old server 404s: stay hidden instead of retrying
  });

  useEffect(() => {
    if (refreshing) {
      refetch();
    }
  }, [refreshing, refetch]);

  if (!data || data.length === 0) {
    return null;
  }

  return (
    <View style={tw`w-full pt-6 pb-2`}>
      <SectionHeader title={t('요즘 많이 부르고 담은 노래')} />
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={tw`px-4`}
        data={data}
        keyExtractor={item => String(item.songId)}
        renderItem={({item}) => (
          <SingNowCard
            item={{...item, kept: false}}
            onPress={() =>
              onPressSongButton(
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
          />
        )}
      />
    </View>
  );
};

export {PopularSungModule};
