import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  TouchableOpacity,
  View,
} from 'react-native';
import {StackNavigationProp, StackScreenProps} from '@react-navigation/stack';
import {useQuery} from '@tanstack/react-query';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import * as amplitude from '@amplitude/analytics-react-native';
import tw from 'twrnc';
import {getSimilarSongs, getV2Chart} from '../../api/song-api';
import {ExploreSongRow} from '../../components/item/ExploreSongRow';
import {keptSongs, SongPicker} from '../../components/module/keep/SongPicker';
import CustomText from '../../components/text/CustomText';
import {
  designatedColor,
  homeStackNavigations,
  searchStackNavigations,
} from '../../constants';
import {SongName} from '../../hooks/useSongName';
import {
  ChartV2Response,
  ExploreSong,
  HomeStackParamList,
  SearchStackParamList,
  Song,
} from '../../types';
import {t} from '../../i18n';

type Props =
  | StackScreenProps<
      HomeStackParamList,
      typeof homeStackNavigations.SIMILAR_SONGS
    >
  | StackScreenProps<
      SearchStackParamList,
      typeof searchStackNavigations.SEARCH_SIMILAR_SONGS
    >;

const MAX = 3; // 서버 similarSeedMax와 같다

// 보관함 곡, 비었으면 인기차트: 처음 온 사람도 검색 없이 고른다.
const firstSongs = async (): Promise<Song[]> => {
  const kept = await keptSongs();
  if (kept.length) {
    return kept;
  }
  const chart: ChartV2Response = await getV2Chart();
  const all = chart.data.charts.find(c => c.chartKey === 'MIXED_ALL');
  return (all?.songs ?? [])
    .filter(s => s.songId !== 0)
    .map(s => ({...s, singerName: s.artistName}));
};

const SimilarResult = ({
  seeds,
  onPressSong,
  onPickAgain,
}: {
  seeds: Song[];
  onPressSong: (song: ExploreSong) => void;
  onPickAgain: () => void;
}) => {
  const insets = useSafeAreaInsets();
  const [otherArtists, setOtherArtists] = useState(false);
  const ids = seeds.map(s => s.songId);
  const {data, isError, refetch} = useQuery({
    queryKey: ['similarSongs', ids, otherArtists],
    queryFn: () => getSimilarSongs(ids, otherArtists),
  });
  const count = data?.length;
  useEffect(() => {
    if (count !== undefined) {
      amplitude.track('similar_result', {
        seeds: seeds.length,
        count,
        otherArtists,
      });
    }
  }, [count, otherArtists, seeds.length]);

  const button = (label: string, onPress: () => void, on?: boolean) => (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={on === undefined ? undefined : {selected: on}}
      activeOpacity={0.8}
      style={tw`mr-2 mb-2 px-3.5 min-h-[40px] justify-center rounded-full border ${
        on
          ? `bg-[${designatedColor.ACCENT}] border-[${designatedColor.ACCENT}]`
          : `border-[${designatedColor.LINE_STRONG}]`
      }`}>
      <CustomText
        style={tw`text-[14px] text-[${
          on ? designatedColor.ON_ACCENT : designatedColor.TEXT
        }]`}>
        {label}
      </CustomText>
    </TouchableOpacity>
  );

  return (
    <FlatList
      style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`}
      contentContainerStyle={{paddingBottom: 24 + insets.bottom}}
      data={data ?? []}
      keyExtractor={s => String(s.songId)}
      ListHeaderComponent={
        <View style={tw`px-4 pt-2 pb-1`}>
          <CustomText
            style={tw`text-[13px] text-[${designatedColor.TEXT_MUTED}]`}>
            {t('고른 노래')}
          </CustomText>
          {seeds.map(s => (
            <SongName key={s.songId} song={s}>
              {({title, sub}) => (
                <CustomText
                  numberOfLines={1}
                  style={tw`mt-1 text-[16px] font-bold text-[${designatedColor.TEXT}]`}>
                  {`${title} · ${sub}`}
                </CustomText>
              )}
            </SongName>
          ))}
          <View style={tw`mt-3 flex-row flex-wrap`}>
            {button(
              t('같은 가수 빼기'),
              () => setOtherArtists(!otherArtists),
              otherArtists,
            )}
            {button(t('다시 고르기'), onPickAgain)}
          </View>
        </View>
      }
      ListEmptyComponent={
        isError || data ? (
          <CustomText
            onPress={isError ? () => refetch() : undefined}
            style={tw`mt-16 px-8 text-center text-[${designatedColor.TEXT_MUTED}]`}>
            {isError
              ? t('곡을 불러오지 못했어요. 눌러서 다시 시도해 주세요')
              : t('비슷한 노래를 찾지 못했어요')}
          </CustomText>
        ) : (
          <ActivityIndicator style={tw`mt-16`} color={designatedColor.ACCENT} />
        )
      }
      renderItem={({item}) => (
        <ExploreSongRow song={item} onPressSong={onPressSong} />
      )}
    />
  );
};

// seeds가 없으면 고르기, 있으면 결과. 결과를 위에 쌓아 뒤로 가면 고른 채로 돌아온다.
function SimilarSongsScreen(props: Props) {
  const navigation =
    props.navigation as StackNavigationProp<HomeStackParamList>;
  const inSearch =
    props.route.name === searchStackNavigations.SEARCH_SIMILAR_SONGS;
  const seeds = props.route.params?.seeds;
  useEffect(() => {
    if (!seeds) {
      amplitude.track('similar_open', {where: inSearch ? 'search' : 'home'});
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 열 때 한 번만

  if (!seeds) {
    return (
      <SongPicker
        name="similarFirst"
        first={firstSongs}
        firstLabel={t('이 중에서 고르거나 위에서 검색해 보세요')}
        emptyText={t('위에서 좋아하는 노래를 검색해 보세요')}
        max={MAX}
        maxText={t('한 번에 {n}곡까지 고를 수 있어요', {n: MAX})}
        submitLabel={n => t('{n}곡과 비슷한 노래 보기', {n})}
        onSubmit={picked =>
          navigation.push(
            props.route.name as typeof homeStackNavigations.SIMILAR_SONGS,
            {seeds: picked},
          )
        }
        onBack={navigation.goBack}
      />
    );
  }
  return (
    <SimilarResult
      seeds={seeds}
      onPickAgain={navigation.goBack}
      onPressSong={s =>
        navigation.push(
          (inSearch
            ? searchStackNavigations.SEARCH_SONG_DETAIL
            : homeStackNavigations.SONG_DETAIL) as typeof homeStackNavigations.SONG_DETAIL,
          {
            songId: s.songId,
            songNumber: s.songNumber,
            songName: s.songName,
            singerName: s.singerName,
            album: s.album || '',
            melonLink: s.melonLink || '',
            isMr: s.isMr,
            isLive: s.isLive || false,
            lyricsVideoId: s.lyricsVideoId || '',
          },
        )
      }
    />
  );
}

export default SimilarSongsScreen;
