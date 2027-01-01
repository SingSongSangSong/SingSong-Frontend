import React, {useCallback, useEffect, useState} from 'react';
import {StackNavigationProp, StackScreenProps} from '@react-navigation/stack';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  TouchableOpacity,
  View,
  LayoutChangeEvent,
  Platform,
  Dimensions,
  RefreshControl,
  Linking,
  PermissionsAndroid,
} from 'react-native';
import Config from 'react-native-config';
import tw from 'twrnc';
import {
  HotTrendingModule,
  IconButton,
  PopularSungModule,
  HomeSearchBar,
  LlmModule,
  NewSongModule,
  SingNowModule,
  TaglistModule,
} from '../../components';
import {AppStackParamList, HomeStackParamList} from '../../types';
import {
  AI_ENABLED,
  appStackNavigations,
  mainTabNavigations,
  searchStackNavigations,
  designatedColor,
  homeStackNavigations,
} from '../../constants';
import SettingsIcon from '../../assets/svg/settings.svg';
import {logButtonClick, logTrack} from '../../utils';
import type {SingNowSource} from '../../utils/singNow';
import * as amplitude from '@amplitude/analytics-react-native';
import useSongStore from '../../store/useSongStore';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import CustomText from '../../components/text/CustomText';
// import {AppEventsLogger} from 'react-native-fbsdk-next';
// import {getTrackingStatus} from 'react-native-tracking-transparency';
import {RESULTS} from 'react-native-permissions';
import TrackingStore from '../../store/TrackingStore';
import useKonoPrompt from '../../hooks/useKonoPrompt';
import KonoPromptCard from '../../components/kono/KonoPromptCard';
import {InlineBanner} from '../../components/ads/InlineBanner';
import {FirstSongsCard} from '../../components/module/FirstSongsCard';
import {SimilarSongsRow} from '../../components/module/SimilarSongsRow';
import {StarterModule} from '../../components/module/StarterModule';
import type {StarterSong} from '../../api/song-api';
import {getLang, t} from '../../i18n';
// import CuImageIcon from '../../assets/svg/cuImage.svg';
// import BannerIcon from '../../assets/svg/banner.svg';

type HomeScreenProps = StackScreenProps<
  HomeStackParamList,
  typeof homeStackNavigations.RCD_HOME
>;

const HomeScreen = (props: HomeScreenProps) => {
  const [headerHeight, setHeaderHeight] = useState(0);
  // const [guestHeight, setGuestHeight] = useState(0);
  const loadingVisible = useSongStore(state => state.loadingVisible);
  // const isGuest = GuestStore(state => state.isGuest);
  // const isGuest = getGuestState();
  const screen = Dimensions.get('window');
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const konoPrompt = useKonoPrompt();

  // useEffect(() => {
  //   const requestPermissions = async () => {
  //     if (Platform.OS === 'android') {
  //       try {
  //         const grants = await PermissionsAndroid.requestMultiple([
  //           PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
  //           PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
  //           PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
  //         ]);

  //         console.log('write external storage', grants);

  //         if (
  //           grants['android.permission.WRITE_EXTERNAL_STORAGE'] ===
  //             PermissionsAndroid.RESULTS.GRANTED &&
  //           grants['android.permission.READ_EXTERNAL_STORAGE'] ===
  //             PermissionsAndroid.RESULTS.GRANTED &&
  //           grants['android.permission.RECORD_AUDIO'] ===
  //             PermissionsAndroid.RESULTS.GRANTED
  //         ) {
  //           console.log('Permissions granted');
  //         } else {
  //           console.log('All required permissions not granted');
  //         }
  //       } catch (err) {
  //         console.warn(err);
  //       }
  //     }
  //   };

  //   requestPermissions(); // 권한 요청 함수 실행
  // }, []); // 컴포넌트가 처음 마운트될 때만 실행됨

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // 새로고침 로직
    // 예: API 호출, 상태 리셋 등
    setTimeout(() => {
      setRefreshing(false);
      // 홈 컴포넌트 전체 리렌더링을 위한 로직
      // 필요한 경우 상태 업데이트 등
    }, 500); // 새로고침 지연 시간
  }, []);

  useEffect(() => {
    setFbLogEvent();
  }, []);

  const setFbLogEvent = async () => {
    // const trackingStatus = await getTrackingStatus();
    // const trackingStatus = await request(
    //   PERMISSIONS.IOS.APP_TRACKING_TRANSPARENCY,
    // );
    // if (trackingStatus === 'authorized' || trackingStatus === 'unavailable') {
    //   AppEventsLogger.logEvent('page_view', {
    //     screen: 'Home',
    //   });
    // }
    // 'RESULTS' 상수를 사용하여 비교
    const trackingStatus = await TrackingStore().getTrackingStatus();
    if (
      trackingStatus &&
      (trackingStatus === RESULTS.GRANTED ||
        trackingStatus === RESULTS.UNAVAILABLE)
    ) {
      // AppEventsLogger.logEvent('page_view', {
      //   screen: 'Home',
      // });
    }
    // else {
    //   console.warn('Tracking not authorized or unavailable');
    // }
  };

  const handleOnLayout = (event: LayoutChangeEvent) => {
    const {height} = event.nativeEvent.layout;
    setHeaderHeight(height);
  };

  // const handleOnGuestLayout = (event: LayoutChangeEvent) => {
  //   const {height} = event.nativeEvent.layout;
  //   setGuestHeight(height);
  // };

  const handleOnTagPress = useCallback(
    (tag: string) => {
      // amplitude.track('tag_button_click');
      amplitude.track('tag_button_click', {
        tag_name: tag,
      });
      logButtonClick('tag_button_click');
      props.navigation.navigate(homeStackNavigations.RCD_DETAIL, {tag});
    },
    [props.navigation],
  );

  // const handleOnPreviewTagPress = (tag: string) => {
  //   amplitude.track('preview_tag_button_click');
  //   logButtonClick('preview_tag_button_click');
  //   props.navigation.navigate(homeStackNavigations.RCD_DETAIL, {tag});
  // };

  const handleOnSongPress = (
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
    amplitude.track('preview_song_button_click');
    logButtonClick('preview_song_button_click');
    props.navigation.navigate({
      name: homeStackNavigations.SONG_DETAIL,
      params: {
        songId: songId,
        songNumber: songNumber,
        songName: songName,
        singerName: singerName,
        album: album || '',
        melonLink: melonLink,
        isMr: isMr,
        isLive: isLive,
        lyricsVideoId: lyricsVideoId,
      },
    });
  };

  const handleOnPopularSungSongPress = (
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
    amplitude.track('popular_sung_song_button_click');
    logButtonClick('popular_sung_song_button_click');
    props.navigation.navigate({
      name: homeStackNavigations.SONG_DETAIL,
      params: {
        songId: songId,
        songNumber: songNumber,
        songName: songName,
        singerName: singerName,
        album: album || '',
        melonLink: melonLink,
        isMr: isMr,
        isLive: isLive,
        lyricsVideoId: lyricsVideoId,
      },
    });
  };

  const handleOnPressNewSongTotalButton = () => {
    logTrack('new_song_total_button_click');
    props.navigation.navigate(homeStackNavigations.NEW_SONG);
  };

  const handleOnHotTrendingSongPress = (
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
    amplitude.track('hot_trending_song_button_click');
    logButtonClick('hot_trending_song_button_click');
    props.navigation.navigate({
      name: homeStackNavigations.SONG_DETAIL,
      params: {
        songId: songId,
        songNumber: songNumber,
        songName: songName,
        singerName: singerName,
        album: album || '',
        melonLink: melonLink,
        isMr: isMr,
        isLive: isLive,
        lyricsVideoId: lyricsVideoId,
      },
    });
  };

  const handleOnSingNowSongPress = (
    songId: number,
    songNumber: number,
    songName: string,
    singerName: string,
    album: string,
    melonLink: string,
    isMr: boolean,
    isLive: boolean,
    lyricsVideoId: string,
    source?: SingNowSource,
  ) => {
    amplitude.track('sing_now_song_button_click', {source});
    logButtonClick('sing_now_song_button_click');
    props.navigation.navigate({
      name: homeStackNavigations.SONG_DETAIL,
      params: {
        songId: songId,
        songNumber: songNumber,
        songName: songName,
        singerName: singerName,
        album: album || '',
        melonLink: melonLink,
        isMr: isMr,
        isLive: isLive,
        lyricsVideoId: lyricsVideoId,
      },
    });
  };

  const handleOnStarterSongPress = (song: StarterSong) =>
    props.navigation.navigate({
      name: homeStackNavigations.SONG_DETAIL,
      params: {
        songId: song.songId,
        songNumber: song.songNumber,
        songName: song.songName,
        singerName: song.singerName,
        album: song.album || '',
        melonLink: song.melonLink || '',
        isMr: song.isMr,
        isLive: song.isLive || false,
        lyricsVideoId: song.lyricsVideoId || '',
      },
    });

  const handleOnPressSearch = () => {
    props.navigation.getParent()?.navigate(mainTabNavigations.SEARCH, {
      screen: searchStackNavigations.SEARCH_FOCUSED,
      initial: false, // 스택을 [SEARCH, SEARCH_FOCUSED]로 만들어 뒤로가기가 검색 탭으로 돌아오게 한다
      params: {keyword: ''},
    });
  };

  const handleOnPressFirstSongs = () => {
    logTrack('first_songs_card_click');
    props.navigation
      .getParent<StackNavigationProp<AppStackParamList>>()
      ?.navigate(appStackNavigations.ONBOARDING, {from: 'home'});
  };

  const handleOnPressSetting = () => {
    props.navigation.navigate(homeStackNavigations.SETTING);
  };

  // const handleOnPressSearch = () => {
  //   logButtonClick('search_button_click');
  //   props.navigation.navigate(homeStackNavigations.SEARCH);
  // };

  const handleOnPressLlm = () => {
    logButtonClick('llm_button_click');
    props.navigation.navigate(homeStackNavigations.AI_LLM);
  };

  // const handleOnPressTotalButton = useCallback(() => {
  //   navigation.navigate(homeStackNavigations.TAG_DETAIL);
  // }, [navigation]);

  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`,
        {height: screen.height},
        Platform.OS === 'ios' && {
          paddingTop: insets.top,
          // paddingBottom: 80,
          // paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}>
      <View onLayout={handleOnLayout}>
        <View style={tw`justify-between flex-row p-3 pl-0 items-center`}>
          <View style={tw`flex-row ml-4`}>
            <CustomText
              style={tw`text-[${designatedColor.ACCENT}] font-bold text-[20px]`}>
              {getLang() === 'ko' ? '싱송' : 'SingSong'}
            </CustomText>
            {getLang() === 'ko' && (
              <CustomText
                style={tw`text-[${designatedColor.SECONDARY}] font-bold text-[20px]`}>
                생송
              </CustomText>
            )}
          </View>
          <View style={tw`flex-row`}>
            {/* <View style={tw`mr-2`}>
              <IconButton
                Icon={SearchIcon}
                onPress={handleOnPressSearch}
                size={28}
              />
            </View> */}

            <IconButton
              Icon={SettingsIcon}
              onPress={handleOnPressSetting}
              size={28}
            />
          </View>
        </View>
      </View>
      <View style={tw`flex-1`}>
        <ScrollView
          contentContainerStyle={tw`w-full flex-grow`}
          scrollEventThrottle={16}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={designatedColor.VIOLET} // iOS 로딩 아이콘 색상
              colors={[designatedColor.VIOLET]} // Android 로딩 아이콘 색상 배열
            />
          }>
          {konoPrompt.kono && (
            <KonoPromptCard
              kono={konoPrompt.kono}
              onClose={konoPrompt.dismiss}
            />
          )}
          <FirstSongsCard onPress={handleOnPressFirstSongs} />
          <HomeSearchBar onPress={handleOnPressSearch} />
          <SimilarSongsRow
            onPress={() =>
              props.navigation.navigate(homeStackNavigations.SIMILAR_SONGS)
            }
          />
          {getLang() !== 'ko' && (
            <TouchableOpacity
              testID="how-to"
              accessibilityRole="link"
              onPress={() => {
                logTrack('how_to_karaoke_click');
                Linking.openURL(`${Config.HOST}/sing?lang=${getLang()}`);
              }}
              style={tw`mx-4 mt-3 min-h-[44px] flex-row items-center justify-between`}>
              <CustomText style={tw`flex-1 text-[${designatedColor.TEXT}]`}>
                {t('코노가 처음이세요? 이용법 보기')}
              </CustomText>
              <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}]`}>
                ›
              </CustomText>
            </TouchableOpacity>
          )}
          {getLang() !== 'ko' && (
            <StarterModule
              onPressSong={handleOnStarterSongPress}
              refreshing={refreshing}
            />
          )}
          <TaglistModule
            onPressTagButton={handleOnTagPress}
            // onPressTotalButton={handleOnPressTotalButton}
          />
          <SingNowModule
            onPressSongButton={handleOnSingNowSongPress}
            refreshing={refreshing}
          />
          <HotTrendingModule
            onPressSongButton={handleOnHotTrendingSongPress}
            refreshing={refreshing}
          />
          {AI_ENABLED && (
            <LlmModule
              onPressSearch={handleOnPressLlm}
              refreshing={refreshing}
            />
          )}
          <PopularSungModule
            onPressSongButton={handleOnPopularSungSongPress}
            refreshing={refreshing}
          />
          {/* <TouchableOpacity
            style={tw`flex-row items-center justify-between bg-[${designatedColor.YELLOW}] mt-6`}
            onPress={() => {
              Linking.openURL('https://forms.gle/TXytjUW6Rfiqu7vw6');
            }}
            activeOpacity={1.0}>
            <View style={tw`pl-3`}>
              <BannerIcon width={screen.width * 0.7} height={100} />
            </View>
            <CuImageIcon width={screen.width * 0.25} height={100} />
          </TouchableOpacity> */}

          {/* <AiSongCardModule
            onPressTotalButton={handleOnPressAiTotalButton}
            onPressSongButton={handleOnSongPress}
            refreshing={refreshing}
          /> */}
          <InlineBanner />
          <NewSongModule
            onPressTotalButton={handleOnPressNewSongTotalButton}
            onPressSongButton={handleOnSongPress}
            refreshing={refreshing}
          />

          {/* )} */}

          {/* <SongCardModule
            onPressSongButton={handleOnSongPress}
            onPressTotalButton={handleOnPreviewTagPress}
          /> */}
        </ScrollView>
        {loadingVisible && (
          <Modal
            transparent={true}
            visible={loadingVisible}
            animationType="fade">
            <View
              // bg-opacity-20
              style={[
                tw`absolute top-0 left-0 w-full h-full bg-[${designatedColor.BACKGROUND_BLACK}] inset-x-0 bottom-0 justify-center items-center bg-opacity-70`,
                // {marginTop: headerHeight},
              ]}>
              <View style={tw`flex-row`}>
                <ActivityIndicator
                  size="small"
                  color={designatedColor.VIOLET}
                />
                <CustomText
                  style={tw`text-[${designatedColor.TEXT}] font-bold ml-2`}>
                  {t('잠시만 기다려주세요')}
                </CustomText>
              </View>
            </View>
          </Modal>
        )}
      </View>
    </View>
  );
};

export default React.memo(HomeScreen);
