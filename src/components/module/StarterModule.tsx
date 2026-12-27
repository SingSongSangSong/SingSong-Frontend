import React, {useEffect, useState} from 'react';
import {FlatList, View} from 'react-native';
import * as amplitude from '@amplitude/analytics-react-native';
import tw from 'twrnc';
import type {StarterSong} from '../../api/song-api';
import {designatedColor} from '../../constants';
import useStarterSongs from '../../hooks/useStarterSongs';
import {t} from '../../i18n';
import {openBigNumber} from '../../store/useBigNumberStore';
import {useSongKinds} from '../../store/useSongKindsStore';
import {SingNowCard} from '../card/SingNowCard';
import {KindSheet} from '../message/KindSheet';
import {SectionHeader} from './SectionHeader';

const MAX = 20;

type Props = {
  onPressSong: (song: StarterSong) => void;
  refreshing: boolean;
};

// 외국어 홈의 "아는 노래 찾기": 고른 종류의 대표곡
const StarterModule = ({onPressSong, refreshing}: Props) => {
  const [open, setOpen] = useState(false);
  const kinds = useSongKinds();
  const {songs, loading, refetch} = useStarterSongs(true);

  useEffect(() => {
    if (refreshing) {
      refetch(); // 홈은 계속 붙어 있어, 한번 못 받으면 저절로 다시 받지 않는다
    }
  }, [refreshing, refetch]);

  if (!loading && songs.length === 0) {
    return null;
  }

  return (
    <View style={tw`w-full pt-6 pb-2`}>
      <SectionHeader
        title={t('아는 노래 찾기')}
        actionLabel={t('종류 바꾸기')}
        onPressAction={() => setOpen(true)}
      />
      {loading ? (
        <View style={tw`flex-row px-4`}>
          {[0, 1, 2].map(i => (
            <View
              key={i}
              style={tw`w-36 h-32 mr-2 rounded-xl bg-[${designatedColor.LINE}]`}
            />
          ))}
        </View>
      ) : (
        <FlatList
          key={kinds.join()} // 종류를 바꾸면 맨 앞부터 보인다
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={tw`px-4`}
          data={songs.slice(0, MAX)}
          keyExtractor={song => String(song.songId)}
          renderItem={({item}) => (
            <SingNowCard
              item={{...item, kept: false}}
              onPress={() => {
                amplitude.track('starter_song_click', {
                  from: 'home',
                  kind: item.kind,
                });
                onPressSong(item);
              }}
              onPressNumber={() => openBigNumber(item, 'starter')}
            />
          )}
        />
      )}
      {open && <KindSheet onClose={() => setOpen(false)} />}
    </View>
  );
};

export {StarterModule};
