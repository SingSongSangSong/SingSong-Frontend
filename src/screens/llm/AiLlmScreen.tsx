import React, {useCallback, useEffect, useState} from 'react';
import {
  Image,
  InputAccessoryView,
  Keyboard,
  LayoutChangeEvent,
  Platform,
  ScrollView,
  TouchableOpacity,
  TouchableWithoutFeedback,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  designatedColor,
  homeStackNavigations,
  searchStackNavigations,
} from '../../constants';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {HomeStackParamList, SearchStackParamList} from '../../types';
import {StackNavigationProp, StackScreenProps} from '@react-navigation/stack';
// import SingsongsangsongIcon from '../../assets/svg/singsongsangsong.svg';
import {
  RcdKeywordModule,
  PreferenceSheet,
  RecentKeywordModule,
  SearchKeyboard,
} from '../../components';
import {SimilarSongsRow} from '../../components/module/SimilarSongsRow';
import useAiLlm from '../../hooks/useAiLlm';
import useKeyboardHeight from '../../hooks/useKeyboardHeight';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
// import {ScrollView} from 'react-native-gesture-handler';
// import InfoIcon from '../../assets/svg/Info.svg';
import {useFocusEffect} from '@react-navigation/native';
import AiSangsongIcon from '../../assets/svg/aiSangsong.svg';
import AiLimitSheet from '../../components/ads/AiLimitSheet';
import ArrowRightIcon from '../../assets/svg/arrowRightGray.svg';
import {getLang, t} from '../../i18n';

type AiLlmScreenProps =
  | StackScreenProps<HomeStackParamList, typeof homeStackNavigations.AI_LLM>
  | StackScreenProps<
      SearchStackParamList,
      typeof searchStackNavigations.SEARCH_AI_LLM
    >;

function AiLlmScreen(props: AiLlmScreenProps) {
  const aiLlmHandler = useAiLlm({
    navigation: props.navigation,
    routeName: props.route.name,
  });
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();

  useEffect(() => {
    const randomIndex = Math.floor(Math.random() * 2); // 0 또는 1
    // console.log('randomIndex:', randomIndex);
    aiLlmHandler.setSelectedGif(randomIndex);
  }, []);

  // 여기는 키보드를 dismiss할 수 있는 특정 영역 (상단 배경)
  const dismissKeyboardHandler = () => {
    Keyboard.dismiss();
  };

  const {width, height} = useWindowDimensions();
  const [bottomHeight, setBottomHeight] = useState<number>(0); // 하단 컴포넌트 높이 상태 저장

  // 하단 영역의 높이를 계산하여 상태에 저장
  const handleLayoutBottom = (event: LayoutChangeEvent) => {
    const {height} = event.nativeEvent.layout;
    setBottomHeight(height); // 동적으로 계산한 높이 저장
  };

  const [key, setKey] = useState(0); // 컴포넌트를 리렌더링하기 위한 key

  useFocusEffect(
    useCallback(() => {
      // 화면이 포커스될 때마다 key 값을 증가시켜 컴포넌트 리렌더링 유도
      setKey(prevKey => prevKey + 1);
      aiLlmHandler.setSampleText(''); // 샘플 텍스트 초기화
    }, []),
  );

  return (
    <View
      style={[
        tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}] items-center`,
        // iOS 키보드가 아래 입력창을 덮지 않게 그 높이만큼 띄운다.
        Platform.OS === 'ios' && {
          paddingBottom: keyboardHeight || insets.bottom,
        },
      ]}>
      {/* 터치 시 키보드가 닫히는 상단 영역 */}
      <View style={[tw`flex-1 justify-start`]}>
        <TouchableWithoutFeedback onPress={dismissKeyboardHandler}>
          <ScrollView
            contentContainerStyle={[
              tw`flex-grow justify-start pb-4`,
              {
                paddingTop: height * 0.1,
                // paddingBottom: bottomHeight,
              },
            ]}>
            <View style={tw`w-full pl-2 pt-4 pb-10`}>
              <AiSangsongIcon />
              <CustomText
                style={tw`text-[${designatedColor.TEXT}] text-[15px] mt-2`}>
                {t('안녕하세요! 저에게 부르고 싶은 노래를 물어보세요!')}
              </CustomText>
            </View>
            <SimilarSongsRow
              onPress={() =>
                props.route.name === homeStackNavigations.AI_LLM
                  ? (
                      props.navigation as StackNavigationProp<HomeStackParamList>
                    ).navigate(homeStackNavigations.SIMILAR_SONGS)
                  : (
                      props.navigation as StackNavigationProp<SearchStackParamList>
                    ).navigate(searchStackNavigations.SEARCH_SIMILAR_SONGS)
              }
            />
            <RcdKeywordModule
              onPressRcdKeyword={aiLlmHandler.handleOnPressRcdKeyword}
            />
            {/* 다른 사람의 질문이라 거의 한국어다 */}
            {getLang() === 'ko' && (
              <RecentKeywordModule
                onPressRecentKeyword={aiLlmHandler.handleOnPressRecentKeyword}
              />
            )}
          </ScrollView>
        </TouchableWithoutFeedback>
      </View>

      {/* 이 아래는 키보드를 dismiss하지 않음 */}
      <View
        key={key}
        style={tw`w-full bg-[${designatedColor.BACKGROUND_BLACK}]`}
        onLayout={handleLayoutBottom}>
        {!aiLlmHandler.isLoading && (
          // <InputAccessoryView
          //   // nativeID="uniqueInputAccessoryViewID"
          //   backgroundColor={designatedColor.BACKGROUND_BLACK}
          //   style={tw`py-2 bg-[${designatedColor.BACKGROUND_BLACK}]`}>
          <>
            <TouchableOpacity
              style={tw`flex-row justify-between items-center px-6 pt-2 border-t-[0.5px] border-[${designatedColor.GRAY5}]`}
              onPress={aiLlmHandler.handleOnPressInfo}
              activeOpacity={1.0}>
              <CustomText style={tw`text-[${designatedColor.GRAY2}]`}>
                {t('더 정확한 추천을 받고 싶다면?')}
              </CustomText>
              <ArrowRightIcon
                color={designatedColor.TEXT}
                width={24}
                height={24}
              />
            </TouchableOpacity>

            {aiLlmHandler.remaining !== undefined && (
              <CustomText
                style={tw`text-[${designatedColor.GRAY2}] text-[12px] px-6 pt-2`}>
                {t('오늘 {n}번 남음', {n: aiLlmHandler.remaining})}
              </CustomText>
            )}
            <SearchKeyboard
              text={t('문장으로 검색하고, 맞춤 노래를 추천 받으세요.')}
              onSearchPress={aiLlmHandler.handleOnPressSearch}
              sampleText={aiLlmHandler.sampleText} // 선택한 텍스트 전달
              inputRef={aiLlmHandler.inputRef}
            />
          </>
          // </InputAccessoryView>
        )}
      </View>

      <PreferenceSheet
        visible={aiLlmHandler.sheetVisible}
        initial={aiLlmHandler.preference}
        initialTags={aiLlmHandler.preference?.tags}
        showTags
        onSave={aiLlmHandler.handleSheetSave}
        onSkip={aiLlmHandler.handleSheetSkip}
        onClose={aiLlmHandler.handleSheetClose}
      />

      <AiLimitSheet
        visible={!!aiLlmHandler.limitSheet}
        canWatchAd={!!aiLlmHandler.limitSheet?.canWatchAd}
        message={aiLlmHandler.limitSheet?.message}
        onWatch={aiLlmHandler.handleLimitWatch}
        onClose={aiLlmHandler.handleLimitClose}
      />

      {aiLlmHandler.isLoading && (
        <View
          style={[
            tw`absolute top-0 left-0 w-full h-full bg-[${designatedColor.BLACK}] justify-center items-center bg-opacity-70`,
            // {zIndex: 9999},
          ]}>
          <View style={tw`flex-1 justify-center items-center`}>
            {aiLlmHandler.selectedGif === 0 ? ( //싱송
              <Image
                source={require('../../assets/gif/animation1.gif')}
                style={{width: 134, height: 148}}
              />
            ) : (
              //생송
              <Image
                source={require('../../assets/gif/animation2.gif')}
                style={{width: 100, height: 148}}
              />
            )}
            <CustomText
              style={tw`text-[${designatedColor.VIOLET}] text-lg mt-4 pb-10`}>
              {t('검색 중입니다...')}
            </CustomText>
          </View>
        </View>
      )}
    </View>
  );
}

export default AiLlmScreen;
