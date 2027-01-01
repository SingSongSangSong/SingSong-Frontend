import {SafeAreaView, ScrollView, View} from 'react-native';
import React, {useEffect} from 'react';
import {StackScreenProps} from '@react-navigation/stack';
import tw from 'twrnc';
import {HomeStackParamList, SearchStackParamList} from '../../types';
import useSong from '../../hooks/useSong';
import {
  designatedColor,
  homeStackNavigations,
  searchStackNavigations,
} from '../../constants';
import {RefreshSongsList} from '../../components';
import {GenrePick} from '../../components/module/GenrePick';
import {logButtonClick} from '../../utils';
import * as amplitude from '@amplitude/analytics-react-native';
import {EmptyState} from '../../components/message/EmptyState';
import SegmentedControl from '../../components/button/SegmentedControl';
import FilterChip from '../../components/button/FilterChip';
import type {TagFilter, TagSort} from '../../api/song-api';
import {msg, t} from '../../i18n';

const SORTS = [
  ['recommend', msg('추천순')],
  ['popular', msg('인기순')],
] as const satisfies readonly (readonly [TagSort, string])[];
const GENDERS = [
  ['male', msg('남자')],
  ['female', msg('여자')],
  ['mixed', msg('혼성')],
] as const;
const DECADES = [1990, 2000, 2010, 2020] as const;

type RcdHomeScreenProps =
  | StackScreenProps<HomeStackParamList, typeof homeStackNavigations.RCD_DETAIL>
  | StackScreenProps<
      SearchStackParamList,
      typeof searchStackNavigations.SEARCH_RCD_DETAIL
    >;

function RcdHomeScreen(props: RcdHomeScreenProps) {
  const initTag = props.route.params.tag; //초기 카테고리
  const songHandler = useSong({initTag});
  const f = songHandler.filter;
  // 고른 칩만 바꾸고 해제된 값(undefined)은 요청에서 뺀다
  const setF = (patch: TagFilter) =>
    songHandler.setFilter(
      Object.fromEntries(
        Object.entries({...f, ...patch}).filter(([, v]) => v !== undefined),
      ) as TagFilter,
    );

  useEffect(() => {
    if (!songHandler.songLst) {
      songHandler.setInitSongs(); //처음에 불러온 노래 세팅
    }
  }, []);

  const _onSongPress = (
    songId: number,
    songNumber: number,
    songName: string,
    singerName: string,
    album: string,
    melonLink: string,
    isMr: boolean,
    isLive: boolean,
    lyricsVideoId: string,
  ) => {
    logButtonClick('recommendation_song_button_click');
    amplitude.track('recommendation_song_button_click');

    if ('navigate' in props.navigation) {
      if (props.route.name === searchStackNavigations.SEARCH_RCD_DETAIL) {
        (
          props.navigation as StackScreenProps<SearchStackParamList>['navigation']
        ).push(searchStackNavigations.SEARCH_SONG_DETAIL, {
          songId: songId,
          songNumber: songNumber,
          songName: songName,
          singerName: singerName,
          album: album || '',
          melonLink: melonLink,
          isMr: isMr,
          isLive: isLive,
          lyricsVideoId: lyricsVideoId || '',
        });
      } else if (props.route.name === homeStackNavigations.RCD_DETAIL) {
        (
          props.navigation as StackScreenProps<HomeStackParamList>['navigation']
        ).push(homeStackNavigations.SONG_DETAIL, {
          songId: songId,
          songNumber: songNumber,
          songName: songName,
          singerName: singerName,
          album: album || '',
          melonLink: melonLink,
          isMr: isMr,
          isLive: isLive,
          lyricsVideoId: lyricsVideoId || '',
        });
      }
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`}>
      <View style={tw`flex-1`}>
        <View style={tw`px-4 pt-2`}>
          <SegmentedControl
            options={SORTS.map(([key, label]) => [key, t(label)] as const)}
            value={songHandler.sort}
            onChange={songHandler.setSort}
            testIDPrefix="tag-sort"
          />
        </View>
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={tw`px-4 py-3`}>
            <FilterChip
              testID="tag-filter-nomr"
              label={t('MR 빼기')}
              on={!!f.noMr}
              onPress={() => setF({noMr: f.noMr ? undefined : true})}
            />
            {GENDERS.map(([key, label]) => (
              <FilterChip
                key={key}
                testID={`tag-filter-gender-${key}`}
                label={t(label)}
                on={f.gender === key}
                onPress={() =>
                  setF({gender: f.gender === key ? undefined : key})
                }
              />
            ))}
            {DECADES.map(d => (
              <FilterChip
                key={d}
                testID={`tag-filter-decade-${d}`}
                label={d === 1990 ? t('90년대') : t('{d}년대', {d})}
                on={f.decade === d}
                onPress={() => setF({decade: f.decade === d ? undefined : d})}
              />
            ))}
          </ScrollView>
        </View>
        {songHandler.songLst && (
          <GenrePick
            key={JSON.stringify([songHandler.sort, f])} // 정렬·필터를 바꾸면 새로 뽑는다
            songs={songHandler.songLst}
            onMore={songHandler.handleRefreshSongs}
            onPressSong={s =>
              _onSongPress(
                s.songId,
                s.songNumber,
                s.songName,
                s.singerName,
                s.album,
                s.melonLink || '',
                s.isMr,
                s.isLive || false,
                s.lyricsVideoId || '',
              )
            }
          />
        )}
        <View style={tw`flex-1 h-[50%]`}>
          {songHandler.songLst && songHandler.songLst.length === 0 && (
            <View style={tw`flex-1 justify-center items-center`}>
              <EmptyState
                message={
                  Object.keys(f).length > 0
                    ? t('조건에 맞는 곡이 없어요')
                    : t('아직 이 장르에 등록된 곡이 없어요')
                }
              />
            </View>
          )}
          {songHandler.songLst && songHandler.songLst.length > 0 && (
            <RefreshSongsList
              key={JSON.stringify([songHandler.sort, f])} // 정렬·필터를 바꾸면 맨 위부터
              songlistData={songHandler.songLst}
              isShowKeepIcon={true}
              onSongPress={_onSongPress} //노래 눌렀을 경우 song_detail로 이동
              onKeepAddPress={songHandler._onKeepAddPress} //keep에 추가하는 함수
              onKeepRemovePress={songHandler._onKeepRemovePress} //keep에서 삭제하는 함수
              handleRefreshSongs={songHandler.handleRefreshSongs}
              onRefresh={songHandler.onRefresh}
              isLoading={songHandler.isLoading}
              refreshing={songHandler.refreshing}
            />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

export default RcdHomeScreen;
