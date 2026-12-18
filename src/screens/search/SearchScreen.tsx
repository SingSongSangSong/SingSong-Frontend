import React, {useCallback, useEffect, useRef} from 'react';
import {StackScreenProps} from '@react-navigation/stack';
import {useFocusEffect} from '@react-navigation/native';
import {useQuery} from '@tanstack/react-query';
import tw from 'twrnc';
import {ExploreSong, SearchStackParamList} from '../../types';
import {designatedColor, searchStackNavigations} from '../../constants';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';
import {logPageView} from '../../utils';
import CustomText from '../../components/text/CustomText';
import SearchIcon from '../../assets/svg/search.svg';
import {ExploreTagList} from '../../components/list/TagExploreList';
import {getExplore} from '../../api/explore-api';
import ExploreSections from './ExploreSections';

type SearchScreenProps = StackScreenProps<
  SearchStackParamList,
  typeof searchStackNavigations.SEARCH
>;

function SearchScreen({navigation, route}: SearchScreenProps) {
  const {data, isPending, refetch} = useQuery({
    queryKey: ['explore'],
    queryFn: getExplore,
  });

  useEffect(() => {
    logPageView(route.name);
  }, [route.name]);

  // 탭에 다시 들어올 때마다 다시 불러온다. 첫 포커스는 건너뛴다: useQuery가
  // 마운트에서 이미 불러오고 있고, 여기서 refetch하면 그 요청을 취소하고 한 번 더 보낸다.
  const focusedOnce = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (focusedOnce.current) {
        refetch();
      }
      focusedOnce.current = true;
    }, [refetch]),
  );

  const openSong = (s: ExploreSong) =>
    navigation.push(searchStackNavigations.SEARCH_SONG_DETAIL, {
      songId: s.songId,
      songNumber: s.songNumber,
      songName: s.songName,
      singerName: s.singerName,
      album: s.album,
      melonLink: s.melonLink ?? '',
      isMr: s.isMr,
      isLive: s.isLive ?? false,
      lyricsVideoId: s.lyricsVideoId ?? '',
    });

  return (
    <SafeAreaView style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`}>
      <ScrollView contentContainerStyle={tw`pb-4`}>
        <View style={tw`flex-row items-center justify-between px-4 py-3`}>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] font-bold text-[22px]`}>
            탐색
          </CustomText>
          <TouchableOpacity
            onPress={() =>
              navigation.navigate(searchStackNavigations.SEARCH_FOCUSED, {
                keyword: '',
              })
            }
            hitSlop={12}>
            <SearchIcon color={designatedColor.TEXT} width={24} height={24} />
          </TouchableOpacity>
        </View>
        {data ? (
          <ExploreSections data={data} onPressSong={openSong} />
        ) : isPending ? (
          // 첫 응답 전에는 추천 줄 자리를 비워 두지 않는다
          <View style={tw`h-48 justify-center items-center`}>
            <ActivityIndicator size="small" color={designatedColor.VIOLET} />
          </View>
        ) : null}
        <ExploreTagList
          handleOnTagButton={tag =>
            navigation.navigate(searchStackNavigations.SEARCH_RCD_DETAIL, {
              tag,
            })
          }
        />
        <View style={{height: 100}} />
      </ScrollView>
    </SafeAreaView>
  );
}

export default SearchScreen;
