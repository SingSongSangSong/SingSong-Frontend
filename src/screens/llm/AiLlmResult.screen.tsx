import React, {useEffect} from 'react';
import {FlatList, TouchableOpacity, View} from 'react-native';
import {
  designatedColor,
  homeStackNavigations,
  mainTitleList,
  searchStackNavigations,
} from '../../constants';
import tw from 'twrnc';
import {HomeStackParamList, SearchStackParamList, Song} from '../../types';
import {StackScreenProps} from '@react-navigation/stack';
import useAiLlmResult from '../../hooks/useAiLlmResult';
import {OutlineButton, SongsList} from '../../components';
import CustomText from '../../components/text/CustomText';
import {logPageView} from '../../utils';
import ArrowRightIcon from '../../assets/svg/arrowRightGray.svg';
import {EmptyState} from '../../components/message/EmptyState';
import {AiResultHeader} from '../../components/module/ai/AiResultHeader';

type AiLlmResultScreenProps =
  | StackScreenProps<
      HomeStackParamList,
      typeof homeStackNavigations.AI_LLM_RESULT
    >
  | StackScreenProps<
      SearchStackParamList,
      typeof searchStackNavigations.SEARCH_AI_LLM_RESULT
    >;

function AiLlmResultScreen(props: AiLlmResultScreenProps) {
  const aiLlmResultHandler = useAiLlmResult({
    navigation: props.navigation,
    resultSong: props.route.params.resultSong,
    character: props.route.params.character,
    routeName: props.route.name,
  });
  useEffect(() => {
    logPageView(props.route.name);
  }, []);

  // searchResult는 params.resultSong을 첫 렌더 뒤에 복사한 것이라 params를 바로 쓴다(빈 화면 깜빡임 방지)
  const songs = props.route.params.resultSong;
  const handleOnPressSong = (song: Song) =>
    aiLlmResultHandler.handleOnSongPress(
      song.songId,
      song.songNumber,
      song.songName,
      song.singerName,
      song.album,
      song.melonLink || '',
      song.isMr,
      song.isLive || false,
      song.lyricsVideoId || '',
    );

  const renderHeader = (
    <AiResultHeader
      query={props.route.params.query}
      songs={songs}
      message={props.route.params.resultMessage}
      character={props.route.params.character}
      onPressSong={handleOnPressSong}
      onKeepAddPress={aiLlmResultHandler.handleOnKeepAddPress}
      onKeepRemovePress={aiLlmResultHandler.handleOnKeepRemovePress}
    />
  );

  const handleOnNavigateYes = () => {
    if ('navigate' in props.navigation) {
      if (props.route.name === searchStackNavigations.SEARCH_AI_LLM_RESULT) {
        (
          props.navigation as StackScreenProps<SearchStackParamList>['navigation']
        ).popTo(searchStackNavigations.SEARCH_AI_LLM);
      } else if (props.route.name === homeStackNavigations.AI_LLM_RESULT) {
        (
          props.navigation as StackScreenProps<HomeStackParamList>['navigation']
        ).popTo(homeStackNavigations.AI_LLM);
      }
    }
  };

  const handleOnNavigateNo = () => {
    if ('navigate' in props.navigation) {
      if (props.route.name === searchStackNavigations.SEARCH_AI_LLM_RESULT) {
        (
          props.navigation as StackScreenProps<SearchStackParamList>['navigation']
        ).popTo(searchStackNavigations.SEARCH);
      } else if (props.route.name === homeStackNavigations.AI_LLM_RESULT) {
        (
          props.navigation as StackScreenProps<HomeStackParamList>['navigation']
        ).popTo(homeStackNavigations.RCD_HOME);
      }
    }
  };

  // FlatList의 FooterComponent
  const renderFooter = () => (
    <View style={tw`py-8`}>
      <CustomText
        style={tw`text-[${designatedColor.TEXT}] text-base text-center font-bold`}>
        앗! 추천 노래는 여기까지에요
      </CustomText>
      <CustomText
        style={tw`text-[${designatedColor.TEXT}] text-base text-center py-2 font-bold`}>
        다시 추천을 받는 화면으로 이동할까요?
      </CustomText>
      <View style={tw`flex-row justify-center items-center py-4`}>
        <OutlineButton
          title="네, 다시 추천 받을래요"
          color={designatedColor.VIOLET2}
          onPress={handleOnNavigateYes}
        />
        <OutlineButton
          title="아니요, 홈으로 이동할래요"
          color={designatedColor.GRAY1}
          onPress={handleOnNavigateNo}
        />
      </View>
    </View>
  );

  const renderEmptyComponent = () => (
    <View style={tw`flex-1 justify-center py-8`}>
      <EmptyState message="추천 노래가 없어요" character="sangsong" />

      <View style={tw`w-full py-6 px-4`}>
        <CustomText
          style={tw`text-[${designatedColor.VIOLET2}] text-[16px] py-2`}>
          다음 키워드를 참고해보세요
        </CustomText>
        {mainTitleList.map((title, index) => (
          <CustomText
            key={index}
            style={tw`text-[${designatedColor.GRAY1}] py-1 px-2 text-[15px]`}>
            {index + 1}. {title}
          </CustomText>
        ))}
        <TouchableOpacity
          style={tw`w-full flex-row justify-between items-center mt-4 pt-2 border-t-[0.5px] border-[${designatedColor.GRAY5}]`}
          onPress={aiLlmResultHandler.handleOnPressInfo}
          activeOpacity={1.0}>
          <CustomText style={tw`text-[${designatedColor.GRAY2}]`}>
            더 정확한 추천을 받고 싶다면?
          </CustomText>
          <ArrowRightIcon color={designatedColor.TEXT} width={24} height={24} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View
      style={[
        tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}] items-center`,
      ]}>
      {/* <View style={tw`justify-center items-center py-12`}>
        <CustomText style={tw`text-lg text-[${designatedColor.TEXT}] font-bold`}>
          싱송이와 생송이가 추천하는 노래에요
        </CustomText>
        <Animated.View style={[{transform: [{translateY}]}, tw`pt-8`]}>
          <ArrowBottomIcon />
        </Animated.View>
      </View> */}
      {songs.length === 0 ? (
        <FlatList
          data={aiLlmResultHandler.searchResult}
          // renderItem={renderItem}
          // keyExtractor={item => item.id.toString()}
          ListHeaderComponent={renderHeader} // 기존 헤더
          ListFooterComponent={renderFooter} // 기존 푸터
          ListEmptyComponent={renderEmptyComponent} // 데이터가 없을 때 가운데에 표시
        />
      ) : (
        <SongsList
          songlistData={songs.slice(1)}
          isShowKeepIcon={true}
          onSongPress={aiLlmResultHandler.handleOnSongPress}
          onKeepAddPress={aiLlmResultHandler.handleOnKeepAddPress}
          onKeepRemovePress={aiLlmResultHandler.handleOnKeepRemovePress}
          listHeader={renderHeader}
          listFooter={renderFooter}
          isShowInfo={true}
          isShowReasons={true}
        />
      )}
    </View>
  );
}

export default AiLlmResultScreen;
