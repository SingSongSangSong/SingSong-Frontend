import React, {useEffect, useRef, useState} from 'react';
import {StackScreenProps} from '@react-navigation/stack';
import tw from 'twrnc';
import {
  GetSearchSong,
  GetSearchSongResponse,
  SearchStackParamList,
} from '../../types';
import {designatedColor, searchStackNavigations} from '../../constants';
import {
  ActivityIndicator,
  Keyboard,
  SafeAreaView,
  ScrollView,
  View,
} from 'react-native';
import type {TextInputInstance} from 'react-native';
import {SearchInput, SearchRecent, SearchResult} from '../../components';

import useSearchRecentStore from '../../store/useSearchRecentStore';
import {logButtonClick, logTrack} from '../../utils';
import * as amplitude from '@amplitude/analytics-react-native';
import Toast from 'react-native-toast-message';
import {getSearch} from '../../api/search-api';
import {addKeep, removeKeep} from '../../utils/keepActions';
import {EmptyState} from '../../components/message/EmptyState';
import {NearNote} from '../../components/message/NearNote';
import {StarterSongs} from '../../components/module/StarterSongs';
import CustomText from '../../components/text/CustomText';
import type {StarterSong} from '../../api/song-api';
import useStarterSongs from '../../hooks/useStarterSongs';
import {getLang, t} from '../../i18n';
// import {useFocusEffect} from '@react-navigation/native';

type SearchFocusScreenProps = StackScreenProps<
  SearchStackParamList,
  typeof searchStackNavigations.SEARCH_FOCUSED
>;

function SearchFocusScreen(props: SearchFocusScreenProps) {
  const [inputText, setInputText] = useState<string>('');
  const [searchData, setSearchData] = useState<GetSearchSongResponse['data']>();
  const [showSearchResult, setShowSearchResult] = useState<boolean>(true); // 상태 추가
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const addSearchRecent = useSearchRecentStore(state => state.addSearchRecent);
  const starter = useStarterSongs(true); // 한국어이면 받지 않고 늘 비어 있다

  useEffect(() => {
    if (props.route.params.keyword != '') {
      setInputText(props.route.params.keyword);
    }

    const timer = setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }, 100); // 100ms 딜레이 추가

    return () => clearTimeout(timer); // 컴포넌트가 언마운트될 때 타이머 정리
  }, []);

  //   useFocusEffect(

  //   );

  // useFocusEffect(
  //   useCallback(() => {
  //     // 특정 화면에서 포커스될 때 탭 바를 강제로 보이도록 설정
  //     props.navigation
  //       .getParent()
  //       ?.setOptions({tabBarStyle: {display: 'flex'}});
  //   }, [props.navigation]),
  // );

  // useFocusEffect(
  //   useCallback(() => {
  //     props.navigation.getParent()?.setOptions({tabBarVisible: true});
  //   }, []),
  // );

  // useFocusEffect(
  //   useCallback(() => {
  //     // 화면이 포커스될 때 tabBarHideOnKeyboard를 false로 설정
  //     Keyboard.dismiss();

  //     // 화면이 벗어날 때는 기본값으로 복원
  //   }, []),
  // );

  const inputRef = useRef<TextInputInstance>(null);

  const handleOnGoBack = () => {
    Keyboard.dismiss();
    props.navigation.goBack();
  };

  const handleOnPressRecent = (searchText: string) => {
    amplitude.track('recent_search_button_click');
    logButtonClick('recent_search_button_click');
    setInputText(searchText);
    inputRef.current?.focus();
  };

  const handleOnSubmit = async () => {
    if (inputText.trim() == '') {
      Toast.show({
        type: 'selectedToast',
        text1: t('검색어를 입력해주세요.'),
        position: 'bottom',
        visibilityTime: 2000,
      });
      return;
    }
    setIsLoading(true);
    const currentDate = new Date().toISOString();
    addSearchRecent({recentText: inputText, date: currentDate});
    try {
      const tempSearchData = await getSearch(inputText);
      setSearchData(tempSearchData.data);
      logTrack('search_submit_button_click');
      if (tempSearchData.data.near) {
        amplitude.track('search_near');
      }
      if (getLang() !== 'ko' && isAllKeysEmpty(tempSearchData.data)) {
        amplitude.track('search_empty');
      }
      setShowSearchResult(true); // 검색을 실행하면 검색 결과를 표시
    } catch (err) {
      console.error('Search Failed', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputFocus = () => {
    setShowSearchResult(false); // 입력창에 포커스가 맞춰지면 검색 결과 숨기기
  };

  const isAllKeysEmpty = (searchData: GetSearchSong) => {
    return Object.values(searchData).every(list => list.length === 0);
  };

  const handleOnStarterSongPress = (song: StarterSong) =>
    props.navigation.push(searchStackNavigations.SEARCH_SONG_DETAIL, {
      songId: song.songId,
      songNumber: song.songNumber,
      songName: song.songName,
      singerName: song.singerName,
      album: song.album || '',
      melonLink: song.melonLink || '',
      isMr: song.isMr,
      isLive: song.isLive || false,
      lyricsVideoId: song.lyricsVideoId || '',
    });

  const handleOnKeepAddPress = async (songId: number) => {
    amplitude.track('search_result_keep_button_click');
    logButtonClick('search_result_keep_button_click');
    // const tempKeepList = await postKeep([songId]);
    // setKeepList(tempKeepList.data);

    return addKeep(songId)
      .then(result => {
        if (result !== null) {
          Toast.show({
            type: 'selectedToast',
            text1: t('보관함에 추가되었습니다.'),
            position: 'bottom', // 토스트 메시지가 화면 아래에 뜨도록 설정
            visibilityTime: 2000, // 토스트가 표시될 시간 (밀리초 단위, 2초로 설정)
          });
        }
        return result;
      })
      .catch(error => {
        console.error('Error updating keep list:', error);
        return null;
      });
  };

  const handleOnKeepRemovePress = async (songId: number) => {
    // await deleteKeep([songId]);
    // const tempKeepList = await deleteKeep([songId]);
    // setKeepList(tempKeepList.data);
    return removeKeep(songId)
      .then(result => {
        if (result !== null) {
          Toast.show({
            type: 'selectedToast',
            text1: t('보관함에서 삭제되었습니다.'),
            position: 'bottom', // 토스트 메시지가 화면 아래에 뜨도록 설정
            visibilityTime: 2000, // 토스트가 표시될 시간 (밀리초 단위, 2초로 설정)
          });
        }
        return result;
      })
      .catch(error => {
        console.error('Error updating keep list:', error);
        return null;
      });
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`}>
      <SearchInput
        inputText={inputText}
        setInputText={setInputText}
        handleOnPressBack={handleOnGoBack}
        handleOnSubmit={handleOnSubmit}
        handleInputFocus={handleInputFocus} // 입력창에 포커스가 맞춰지면 호출
        inputRef={inputRef}
      />
      {inputText === '' ? (
        <View style={tw`flex-1`}>
          <SearchRecent
            onPressRecent={handleOnPressRecent}
            footer={
              starter.loading || starter.songs.length > 0 ? (
                <StarterSongs
                  from="search"
                  onPressSong={handleOnStarterSongPress}
                />
              ) : undefined
            }
          />
        </View>
      ) : (
        <>
          {isLoading ? (
            <View style={tw`flex-1 justify-center items-center`}>
              <ActivityIndicator size="large" color={designatedColor.VIOLET} />
            </View>
          ) : (
            <View />
          )}
        </>
      )}
      {inputText != '' &&
        searchData &&
        showSearchResult && // 검색 결과를 조건부로 렌더링
        (isAllKeysEmpty(searchData) && getLang() !== 'ko' ? (
          <ScrollView keyboardShouldPersistTaps="handled">
            <View style={tw`items-center px-6 pt-8 pb-2`}>
              <EmptyState message={t('검색 결과가 없습니다.')} />
              <CustomText
                style={tw`mt-2 text-[13px] text-center text-[${designatedColor.TEXT_MUTED}]`}>
                {t(
                  '다른 글자로 찾아보세요. 가수 이름을 영어나 원래 글자로 쳐도 돼요',
                )}
              </CustomText>
            </View>
            <StarterSongs from="empty" onPressSong={handleOnStarterSongPress} />
          </ScrollView>
        ) : isAllKeysEmpty(searchData) ? ( // isEmptyObject 대신 isAllKeysEmpty 사용
          <View style={tw`flex-1 justify-center items-center`}>
            <View style={tw`justify-center items-center pb-20`}>
              <EmptyState message={t('검색 결과가 없습니다.')} />
              {/* <Text style={tw`text-[${designatedColor.GRAY2}] mt-2 mb-6`}>
                원하는 노래가 없으신가요?
              </Text>
              <OutlineButton
                title="새로운 노래 신청"
                onPress={() => {}}
                color={designatedColor.PINK2}
              /> */}
            </View>
          </View>
        ) : (
          <>
            <NearNote near={searchData.near} />
            <SearchResult
              inputText={inputText}
              searchData={searchData}
              navigation={props.navigation}
              handleOnKeepAddPress={handleOnKeepAddPress}
              handleOnKeepRemovePress={handleOnKeepRemovePress}
            />
          </>
        ))}
    </SafeAreaView>
  );
}

export default SearchFocusScreen;
