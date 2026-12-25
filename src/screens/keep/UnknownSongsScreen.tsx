import React from 'react';
import {FlatList, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {useQuery, useQueryClient} from '@tanstack/react-query';
import {StackScreenProps} from '@react-navigation/stack';
import {designatedColor, keepStackNavigations} from '../../constants';
import {ExploreSong, KeepStackParamList} from '../../types';
import {deleteUnknown, getUnknownSongs} from '../../api/unknown-api';
import queryClient from '../../api/queryClient';
import {showToast} from '../../utils/toast';
import CustomText from '../../components/text/CustomText';
import {t} from '../../i18n';
import {SongName} from '../../hooks/useSongName';

type Props = StackScreenProps<
  KeepStackParamList,
  typeof keepStackNavigations.KEEP_UNKNOWN
>;

const UnknownSongsScreen = ({navigation}: Props) => {
  const qc = useQueryClient();
  const {data} = useQuery({
    queryKey: ['unknownSongs'],
    queryFn: getUnknownSongs,
  });

  const know = async (songId: number) => {
    try {
      await deleteUnknown(songId);
    } catch {
      showToast(t('잠시 후 다시 시도해 주세요'));
      return;
    }
    qc.setQueryData<ExploreSong[]>(['unknownSongs'], old =>
      old?.filter(s => s.songId !== songId),
    );
    ['explore', 'keepListRecommend', 'pick', 'singNow'].forEach(k =>
      queryClient.invalidateQueries({queryKey: [k]}),
    );
  };

  const open = (s: ExploreSong) =>
    navigation.push(keepStackNavigations.KEEP_SONG_DETAIL, {
      songId: s.songId,
      songNumber: s.songNumber,
      songName: s.songName,
      singerName: s.singerName,
      album: s.album || '',
      melonLink: s.melonLink || '',
      isMr: s.isMr,
      isLive: s.isLive || false,
      lyricsVideoId: s.lyricsVideoId || '',
    });

  return (
    <View style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`}>
      <FlatList
        data={data ?? []}
        keyExtractor={s => String(s.songId)}
        ListEmptyComponent={
          <CustomText
            style={tw`text-center mt-10 text-[${designatedColor.TEXT_MUTED}]`}>
            {data ? t('몰라요로 표시한 곡이 없어요') : ''}
          </CustomText>
        }
        renderItem={({item}) => (
          <SongName song={item}>
            {({title, sub, lines}) => (
              <View style={tw`flex-row items-center px-4 py-3`}>
                <TouchableOpacity
                  onPress={() => open(item)}
                  accessibilityRole="button"
                  accessibilityLabel={t('{songName} 상세 보기', {
                    songName: title,
                  })}
                  activeOpacity={0.8}
                  style={tw`flex-1 flex-row items-center`}>
                  <CustomText
                    style={tw`w-16 text-[${designatedColor.ACCENT}] font-bold text-[14px]`}>
                    {item.songNumber}
                  </CustomText>
                  <View style={tw`flex-1`}>
                    <CustomText
                      numberOfLines={1}
                      style={tw`text-[${designatedColor.TEXT}] font-bold text-[14px]`}>
                      {title}
                    </CustomText>
                    <CustomText
                      numberOfLines={lines}
                      style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px]`}>
                      {sub}
                    </CustomText>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => know(item.songId)}
                  accessibilityRole="button"
                  accessibilityLabel={t('{songName} 알아요', {
                    songName: title,
                  })}
                  hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
                  activeOpacity={0.8}
                  style={tw`ml-2 px-3 py-1.5 rounded-full bg-[${designatedColor.SURFACE}]`}>
                  <CustomText
                    style={tw`text-[12px] text-[${designatedColor.TEXT}]`}>
                    {t('알아요')}
                  </CustomText>
                </TouchableOpacity>
              </View>
            )}
          </SongName>
        )}
      />
    </View>
  );
};

export default UnknownSongsScreen;
