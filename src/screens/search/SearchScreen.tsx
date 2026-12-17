import React, {useCallback, useEffect} from 'react';
import {StackScreenProps} from '@react-navigation/stack';
import {useFocusEffect} from '@react-navigation/native';
import {useQuery} from '@tanstack/react-query';
import tw from 'twrnc';
import {ExploreSong, SearchStackParamList} from '../../types';
import {designatedColor, searchStackNavigations} from '../../constants';
import {SafeAreaView, ScrollView, TouchableOpacity, View} from 'react-native';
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
  const {data, refetch} = useQuery({
    queryKey: ['explore'],
    queryFn: getExplore,
  });

  useEffect(() => {
    logPageView(route.name);
  }, [route.name]);

  // 탭에 들어올 때마다 다시 불러온다 (첫 진입은 useQuery가 이미 불러옴).
  useFocusEffect(
    useCallback(() => {
      refetch();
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
        {data && <ExploreSections data={data} onPressSong={openSong} />}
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
